import { Injectable, NotFoundException } from '@nestjs/common';
import { CatalogService } from '../catalog/catalog.service.js';
import type {
  OrderableItem,
  RestaurantForOrdering,
} from '../catalog/catalog.snapshot.js';
import { Clock } from '../common/clock.js';
import {
  estimatedRoadKm,
  estimatedRoadMinutes,
} from '../common/delivery-time.js';
import { GeoPoint } from '../common/geo-point.js';
import { Money } from '../common/money.js';
import { LoyaltyService } from '../loyalty/loyalty.service.js';
import type { LoyaltyStatus } from '../loyalty/loyalty.status.js';
import { NO_LOYALTY } from '../loyalty/loyalty.status.js';
import {
  maxPointsFor,
  POINT_VALUE,
  REGULAR_DISCOUNT_PERCENT,
} from '../loyalty/loyalty.rules.js';
import { DeliveryAddress } from './domain/delivery-address.js';
import { DELIVERY_TYPES, type DeliveryType } from './domain/delivery-type.js';
import { deliveryOption } from './domain/delivery-option.js';
import { Order } from './domain/order.js';
import { OrderLine } from './domain/order-line.js';
import { OrderValidationError } from './domain/ordering-errors.js';
import { OrderValidator } from './domain/order-validator.js';
import type { PaymentMethod } from './domain/payment-method.js';
import {
  FreeStandardDelivery,
  PointsPayment,
  RegularCustomerDiscount,
} from './domain/loyalty-pricing.js';
import {
  BasePriceCalculator,
  type PriceCalculator,
  type PricingContext,
} from './domain/price-calculator.js';
import type {
  Adjustment,
  PriceBreakdown,
} from './domain/price-breakdown.js';
import { OrderEvents } from './order-events.js';
import { OrderRepository, type PaymentRecord } from './order.repository.js';
import { PaymentOutcome, PaymentStrategies } from './payment-strategies.js';

export interface CartItem {
  componentId: string;
  quantity: number;
  note?: string;
}

export interface AddressInput {
  text: string;
  lat: number;
  lng: number;
}

export interface QuoteRequest {
  restaurantId: string;
  items: CartItem[];
  address?: AddressInput;
  usePoints?: number;
}

export interface CheckoutRequest extends QuoteRequest {
  deliveryType: DeliveryType;
  paymentMethod: PaymentMethod;
  comment?: string;
}

export interface OptionQuote {
  type: DeliveryType;
  available: boolean;
  unavailableReason: string | null;
  deliveryFee: Money;
  serviceFee: Money;
  adjustments: readonly Adjustment[];
  total: Money;
  etaMinutes: number;
  pointsUsed: number;
}

export interface CartQuote {
  loyalty: LoyaltyStatus;
  restaurantId: string;
  restaurantName: string;
  isOpen: boolean;
  minOrder: Money;
  foodSubtotal: Money;
  belowMinimum: boolean;
  unavailableItems: string[];
  options: OptionQuote[];
}

export interface PlacedOrder {
  order: Order;
  outcome: PaymentOutcome;
}

@Injectable()
export class CheckoutFacade {
  private readonly pricing: PriceCalculator = new BasePriceCalculator();

  constructor(
    private readonly catalog: CatalogService,
    private readonly validator: OrderValidator,
    private readonly payments: PaymentStrategies,
    private readonly orders: OrderRepository,
    private readonly publisher: OrderEvents,
    private readonly loyalty: LoyaltyService,
    private readonly clock: Clock,
  ) {}

  async quote(request: QuoteRequest, customerId?: string): Promise<CartQuote> {
    const status =
      customerId === undefined
        ? NO_LOYALTY
        : await this.loyalty.statusFor(customerId);
    const restaurant = await this.restaurant(request.restaurantId);
    const lines = this.toLines(restaurant, request.items);
    const foodSubtotal = subtotal(lines);
    const address = toAddress(request.address);
    const roadKm =
      address === null
        ? 0
        : estimatedRoadKm(restaurant.location, address.point);
    const roadMinutes =
      address === null
        ? 0
        : estimatedRoadMinutes(restaurant.location, address.point);
    const inZone =
      address !== null &&
      restaurant.location.distanceKm(address.point) <=
        restaurant.deliveryRadiusKm;

    const options = DELIVERY_TYPES.map((type) =>
      this.quoteOption(
        type,
        restaurant,
        foodSubtotal,
        roadKm,
        roadMinutes,
        address,
        inZone,
        status,
        request.usePoints ?? 0,
      ),
    );

    return {
      loyalty: status,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      isOpen: restaurant.isOpen,
      minOrder: restaurant.minOrder,
      foodSubtotal,
      belowMinimum: foodSubtotal.kop < restaurant.minOrder.kop,
      unavailableItems: this.unavailable(restaurant, request.items),
      options,
    };
  }

  async placeOrder(
    customerId: string,
    request: CheckoutRequest,
  ): Promise<PlacedOrder> {
    const restaurant = await this.restaurant(request.restaurantId);
    const lines = this.toLines(restaurant, request.items);
    const address = toAddress(request.address);
    const option = deliveryOption(request.deliveryType);
    const foodSubtotal = subtotal(lines);
    this.validator.beforePricing(
      restaurant,
      this.orderedItems(restaurant, request.items),
      foodSubtotal,
      request.deliveryType,
      address,
    );

    const roadKm =
      address === null
        ? 0
        : estimatedRoadKm(restaurant.location, address.point);
    const roadMinutes =
      address === null
        ? 0
        : estimatedRoadMinutes(restaurant.location, address.point);
    const status = await this.loyalty.statusFor(customerId);
    const { price, pointsUsed } = this.price(
      { foodSubtotal, roadKm, option },
      status,
      request.usePoints ?? 0,
    );
    this.validator.afterPricing(request.paymentMethod, price);

    const order = Order.builder()
      .id(this.orders.nextId())
      .customer(customerId)
      .restaurant(restaurant.id)
      .deliveryType(request.deliveryType)
      .paymentMethod(request.paymentMethod)
      .comment(request.comment ?? '')
      .quote(price, option.etaMinutes(restaurant.avgPrepMinutes, roadMinutes))
      .createdAt(this.clock.now());
    for (const line of lines) {
      order.addLine(line);
    }
    if (address !== null) {
      order.deliverTo(address);
    }
    const built = order.build();

    if (request.paymentMethod === 'CASH') {
      const outcome = await this.payments
        .forMethod('CASH')
        .pay(built, true, this.clock.now());
      await this.orders.create(built, cashPayment(built));
      await this.loyalty.spend(customerId, built.id, pointsUsed);
      await this.publisher.statusChanged(built, restaurant.name, null);
      return { order: built, outcome };
    }
    await this.orders.create(built, null);
    await this.loyalty.spend(customerId, built.id, pointsUsed);
    await this.publisher.statusChanged(built, restaurant.name, null);
    return {
      order: built,
      outcome: new PaymentOutcome(true, 'Confirm the payment in the test bank'),
    };
  }

  private async restaurant(id: string): Promise<RestaurantForOrdering> {
    const restaurant = await this.catalog.findForOrdering(id);
    if (restaurant === null) {
      throw new NotFoundException(`Restaurant ${id} not found`);
    }
    return restaurant;
  }

  private toLines(
    restaurant: RestaurantForOrdering,
    items: readonly CartItem[],
  ): OrderLine[] {
    return items.map((item) => {
      const component = find(restaurant, item.componentId);
      return new OrderLine(
        component.id,
        component.name,
        component.price,
        item.quantity,
        item.note ?? '',
      );
    });
  }

  private orderedItems(
    restaurant: RestaurantForOrdering,
    items: readonly CartItem[],
  ): OrderableItem[] {
    return items.map((item) => find(restaurant, item.componentId));
  }

  private unavailable(
    restaurant: RestaurantForOrdering,
    items: readonly CartItem[],
  ): string[] {
    return this.orderedItems(restaurant, items)
      .filter((item) => !item.available)
      .map((item) => item.name);
  }

  private quoteOption(
    type: DeliveryType,
    restaurant: RestaurantForOrdering,
    foodSubtotal: Money,
    roadKm: number,
    roadMinutes: number,
    address: DeliveryAddress | null,
    inZone: boolean,
    status: LoyaltyStatus,
    wantedPoints: number,
  ): OptionQuote {
    const option = deliveryOption(type);
    const { price, pointsUsed } = this.price(
      { foodSubtotal, roadKm, option },
      status,
      wantedPoints,
    );
    return {
      type,
      available: option.needsAddress() ? address !== null && inZone : true,
      unavailableReason: unavailableReason(
        option.needsAddress(),
        address,
        inZone,
      ),
      deliveryFee: price.deliveryFee,
      serviceFee: price.serviceFee,
      adjustments: price.adjustments,
      total: price.total(),
      etaMinutes: option.etaMinutes(restaurant.avgPrepMinutes, roadMinutes),
      pointsUsed,
    };
  }

  private price(
    context: PricingContext,
    status: LoyaltyStatus,
    wantedPoints: number,
  ): { price: PriceBreakdown; pointsUsed: number } {
    let calculator: PriceCalculator = this.pricing;
    if (status.regular) {
      calculator = new RegularCustomerDiscount(
        calculator,
        REGULAR_DISCOUNT_PERCENT,
      );
    }
    if (status.plus) {
      calculator = new FreeStandardDelivery(calculator);
    }
    const beforePoints = calculator.calculate(context);
    const pointsUsed = maxPointsFor(
      beforePoints.total(),
      Math.min(status.points, Math.max(0, Math.trunc(wantedPoints))),
    );
    if (pointsUsed === 0) {
      return { price: beforePoints, pointsUsed: 0 };
    }
    return {
      price: new PointsPayment(calculator, pointsUsed, POINT_VALUE).calculate(
        context,
      ),
      pointsUsed,
    };
  }
}

function unavailableReason(
  needsAddress: boolean,
  address: DeliveryAddress | null,
  inZone: boolean,
): string | null {
  if (!needsAddress) {
    return null;
  }
  if (address === null) {
    return 'Choose a delivery address first';
  }
  return inZone ? null : 'This address is outside the delivery zone';
}

function find(
  restaurant: RestaurantForOrdering,
  componentId: string,
): OrderableItem {
  const component = restaurant.items.find((item) => item.id === componentId);
  if (component === undefined) {
    throw new OrderValidationError(
      'ITEM_UNAVAILABLE',
      `This dish is no longer on the menu of ${restaurant.name}`,
    );
  }
  return component;
}

function subtotal(lines: readonly OrderLine[]): Money {
  return lines.reduce((sum, line) => sum.plus(line.total()), Money.ZERO);
}

function toAddress(input: AddressInput | undefined): DeliveryAddress | null {
  return input === undefined
    ? null
    : new DeliveryAddress(input.text, new GeoPoint(input.lat, input.lng));
}

function cashPayment(order: Order): PaymentRecord {
  return {
    provider: 'cash',
    providerRef: `CASH-${order.id}`,
    amount: order.price.total(),
    status: 'CASH',
  };
}
