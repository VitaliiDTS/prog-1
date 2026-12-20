import type { Role } from '../../common/auth.js';
import { Money } from '../../common/money.js';
import type { DeliveryAddress } from './delivery-address.js';
import { type DeliveryType, needsCourier } from './delivery-type.js';
import { IllegalOrderTransitionError } from './ordering-errors.js';
import type { OrderLine } from './order-line.js';
import type { OrderStatus } from './order-status.js';
import type { PaymentMethod } from './payment-method.js';
import type { PriceBreakdown } from './price-breakdown.js';

let transitionTo: (order: Order, next: OrderStatus, at: Date) => void;
let setPaymentRef: (order: Order, paymentRef: string) => void;
let setCourierId: (order: Order, courierId: string) => void;
let setPrepMinutes: (order: Order, minutes: number) => void;
let setCloseReason: (order: Order, reason: string | null) => void;
let createOrder: (data: OrderData) => Order;
let newBuilder: () => OrderBuilder;

interface OrderData {
  readonly id: string;
  readonly customerId: string;
  readonly restaurantId: string;
  readonly lines: readonly OrderLine[];
  readonly deliveryType: DeliveryType;
  readonly address: DeliveryAddress | null;
  readonly paymentMethod: PaymentMethod;
  readonly comment: string;
  readonly price: PriceBreakdown;
  readonly etaMinutes: number;
  readonly createdAt: Date;
}

export interface StatusChange {
  readonly status: OrderStatus;
  readonly at: Date;
}

export interface OrderSnapshot extends OrderData {
  readonly status: OrderStatus;
  readonly statusChangedAt: Date;
  readonly paymentRef: string | null;
  readonly courierId: string | null;
  readonly prepMinutes: number | null;
  readonly closeReason: string | null;
}

abstract class OrderState {
  abstract readonly status: OrderStatus;

  cancellableBy(): ReadonlySet<Role> {
    return new Set<Role>();
  }

  confirmPayment(_order: Order, _paymentRef: string, _at: Date): void {
    throw this.denied('confirm a payment for');
  }

  failPayment(_order: Order, _reason: string, _at: Date): void {
    throw this.denied('decline a payment for');
  }

  confirmCash(_order: Order, _at: Date): void {
    throw this.denied('place with cash on delivery');
  }

  accept(_order: Order, _prepMinutes: number, _at: Date): void {
    throw this.denied('accept');
  }

  reject(_order: Order, _reason: string, _at: Date): void {
    throw this.denied('reject');
  }

  startCooking(_order: Order, _at: Date): void {
    throw this.denied('start cooking');
  }

  markReady(_order: Order, _at: Date): void {
    throw this.denied('mark ready');
  }

  assignCourier(_order: Order, _courierId: string): void {
    throw this.denied('assign a courier to');
  }

  pickUp(_order: Order, _at: Date): void {
    throw this.denied('pick up');
  }

  deliver(_order: Order, _at: Date): void {
    throw this.denied('deliver');
  }

  cancel(order: Order, by: Role, reason: string | null, at: Date): void {
    if (!this.cancellableBy().has(by)) {
      throw this.denied(`cancel as ${by}`);
    }
    setCloseReason(order, reason);
    transitionTo(order, 'CANCELLED', at);
  }

  protected denied(action: string): IllegalOrderTransitionError {
    return new IllegalOrderTransitionError(
      `Cannot ${action} an order that is ${this.status}`,
    );
  }
}

function assign(state: OrderState, order: Order, courierId: string): void {
  if (!needsCourier(order.deliveryType)) {
    throw new IllegalOrderTransitionError(
      'Cannot assign a courier to a pickup order',
    );
  }
  if (order.courierId !== null) {
    throw new IllegalOrderTransitionError('This order already has a courier');
  }
  setCourierId(order, courierId);
}

class PendingPayment extends OrderState {
  readonly status = 'PENDING_PAYMENT';

  override cancellableBy(): ReadonlySet<Role> {
    return new Set<Role>(['customer', 'admin']);
  }

  override confirmPayment(order: Order, paymentRef: string, at: Date): void {
    if (order.paymentMethod !== 'CARD_ONLINE') {
      throw this.denied('confirm a card payment for');
    }
    setPaymentRef(order, paymentRef);
    transitionTo(order, 'PLACED', at);
  }

  override failPayment(order: Order, reason: string, at: Date): void {
    setCloseReason(order, reason);
    transitionTo(order, 'CANCELLED', at);
  }

  override confirmCash(order: Order, at: Date): void {
    if (order.paymentMethod !== 'CASH') {
      throw this.denied('place without a payment');
    }
    transitionTo(order, 'PLACED', at);
  }
}

class Placed extends OrderState {
  readonly status = 'PLACED';

  override cancellableBy(): ReadonlySet<Role> {
    return new Set<Role>(['customer', 'admin']);
  }

  override accept(order: Order, prepMinutes: number, at: Date): void {
    if (!Number.isInteger(prepMinutes) || prepMinutes <= 0) {
      throw new RangeError('Preparation time must be a positive integer');
    }
    setPrepMinutes(order, prepMinutes);
    transitionTo(order, 'ACCEPTED', at);
  }

  override reject(order: Order, reason: string, at: Date): void {
    setCloseReason(order, reason);
    transitionTo(order, 'REJECTED', at);
  }
}

class Accepted extends OrderState {
  readonly status = 'ACCEPTED';

  override cancellableBy(): ReadonlySet<Role> {
    return new Set<Role>(['customer', 'admin']);
  }

  override startCooking(order: Order, at: Date): void {
    transitionTo(order, 'PREPARING', at);
  }

  override assignCourier(order: Order, courierId: string): void {
    assign(this, order, courierId);
  }
}

class Preparing extends OrderState {
  readonly status = 'PREPARING';

  override cancellableBy(): ReadonlySet<Role> {
    return new Set<Role>(['admin']);
  }

  override markReady(order: Order, at: Date): void {
    transitionTo(order, 'READY', at);
  }

  override assignCourier(order: Order, courierId: string): void {
    assign(this, order, courierId);
  }
}

class Ready extends OrderState {
  readonly status = 'READY';

  override cancellableBy(): ReadonlySet<Role> {
    return new Set<Role>(['admin']);
  }

  override assignCourier(order: Order, courierId: string): void {
    assign(this, order, courierId);
  }

  override pickUp(order: Order, at: Date): void {
    if (!needsCourier(order.deliveryType)) {
      transitionTo(order, 'DELIVERED', at);
      return;
    }
    if (order.courierId === null) {
      throw this.denied('pick up without a courier');
    }
    transitionTo(order, 'DELIVERING', at);
  }
}

class Delivering extends OrderState {
  readonly status = 'DELIVERING';

  override cancellableBy(): ReadonlySet<Role> {
    return new Set<Role>(['admin']);
  }

  override deliver(order: Order, at: Date): void {
    transitionTo(order, 'DELIVERED', at);
  }
}

class Closed extends OrderState {
  constructor(readonly status: OrderStatus) {
    super();
  }
}

const STATES: ReadonlyMap<OrderStatus, OrderState> = new Map(
  [
    new PendingPayment(),
    new Placed(),
    new Accepted(),
    new Preparing(),
    new Ready(),
    new Delivering(),
    new Closed('DELIVERED'),
    new Closed('CANCELLED'),
    new Closed('REJECTED'),
  ].map((state) => [state.status, state]),
);

function stateOf(status: OrderStatus): OrderState {
  const state = STATES.get(status);
  if (state === undefined) {
    throw new IllegalOrderTransitionError(`No state class for ${status}`);
  }
  return state;
}

export class Order {
  readonly id: string;
  readonly customerId: string;
  readonly restaurantId: string;
  readonly lines: readonly OrderLine[];
  readonly deliveryType: DeliveryType;
  readonly address: DeliveryAddress | null;
  readonly paymentMethod: PaymentMethod;
  readonly comment: string;
  readonly price: PriceBreakdown;
  readonly etaMinutes: number;
  readonly createdAt: Date;

  #status: OrderStatus = 'PENDING_PAYMENT';
  #statusChangedAt: Date;
  #history: StatusChange[];
  #paymentRef: string | null = null;
  #courierId: string | null = null;
  #prepMinutes: number | null = null;
  #closeReason: string | null = null;

  static {
    transitionTo = (order, next, at) => {
      order.#status = next;
      order.#statusChangedAt = at;
      order.#history.push({ status: next, at });
    };
    setPaymentRef = (order, paymentRef) => {
      order.#paymentRef = paymentRef;
    };
    setCourierId = (order, courierId) => {
      order.#courierId = courierId;
    };
    setPrepMinutes = (order, minutes) => {
      order.#prepMinutes = minutes;
    };
    setCloseReason = (order, reason) => {
      order.#closeReason = reason;
    };
    createOrder = (data) => new Order(data);
  }

  private constructor(data: OrderData) {
    this.id = data.id;
    this.customerId = data.customerId;
    this.restaurantId = data.restaurantId;
    this.lines = [...data.lines];
    this.deliveryType = data.deliveryType;
    this.address = data.address;
    this.paymentMethod = data.paymentMethod;
    this.comment = data.comment;
    this.price = data.price;
    this.etaMinutes = data.etaMinutes;
    this.createdAt = data.createdAt;
    this.#statusChangedAt = data.createdAt;
    this.#history = [{ status: this.#status, at: data.createdAt }];
  }

  static builder(): OrderBuilder {
    return newBuilder();
  }

  static restore(snapshot: OrderSnapshot): Order {
    const order = createOrder(snapshot);
    order.#status = snapshot.status;
    order.#statusChangedAt = snapshot.statusChangedAt;
    order.#paymentRef = snapshot.paymentRef;
    order.#courierId = snapshot.courierId;
    order.#prepMinutes = snapshot.prepMinutes;
    order.#closeReason = snapshot.closeReason;
    order.#history = [
      { status: snapshot.status, at: snapshot.statusChangedAt },
    ];
    return order;
  }

  get status(): OrderStatus {
    return this.#status;
  }

  get statusChangedAt(): Date {
    return this.#statusChangedAt;
  }

  get paymentRef(): string | null {
    return this.#paymentRef;
  }

  get courierId(): string | null {
    return this.#courierId;
  }

  get prepMinutes(): number | null {
    return this.#prepMinutes;
  }

  get closeReason(): string | null {
    return this.#closeReason;
  }

  get history(): readonly StatusChange[] {
    return [...this.#history];
  }

  confirmPayment(paymentRef: string, at: Date): void {
    this.#state().confirmPayment(this, paymentRef, at);
  }

  failPayment(reason: string, at: Date): void {
    this.#state().failPayment(this, reason, at);
  }

  confirmCash(at: Date): void {
    this.#state().confirmCash(this, at);
  }

  accept(prepMinutes: number, at: Date): void {
    this.#state().accept(this, prepMinutes, at);
  }

  reject(reason: string, at: Date): void {
    this.#state().reject(this, reason, at);
  }

  startCooking(at: Date): void {
    this.#state().startCooking(this, at);
  }

  markReady(at: Date): void {
    this.#state().markReady(this, at);
  }

  assignCourier(courierId: string): void {
    this.#state().assignCourier(this, courierId);
  }

  pickUp(at: Date): void {
    this.#state().pickUp(this, at);
  }

  deliver(at: Date): void {
    this.#state().deliver(this, at);
  }

  cancel(by: Role, reason: string | null, at: Date): void {
    this.#state().cancel(this, by, reason, at);
  }

  canBeCancelledBy(role: Role): boolean {
    return this.#state().cancellableBy().has(role);
  }

  foodSubtotal(): Money {
    return this.lines.reduce((sum, line) => sum.plus(line.total()), Money.ZERO);
  }

  #state(): OrderState {
    return stateOf(this.#status);
  }
}

export class OrderBuilder {
  #id: string | null = null;
  #customerId: string | null = null;
  #restaurantId: string | null = null;
  readonly #lines: OrderLine[] = [];
  #deliveryType: DeliveryType | null = null;
  #address: DeliveryAddress | null = null;
  #paymentMethod: PaymentMethod | null = null;
  #comment = '';
  #price: PriceBreakdown | null = null;
  #etaMinutes: number | null = null;
  #createdAt: Date | null = null;

  static {
    newBuilder = () => new OrderBuilder();
  }

  private constructor() {}

  id(id: string): this {
    this.#id = id;
    return this;
  }

  customer(customerId: string): this {
    this.#customerId = customerId;
    return this;
  }

  restaurant(restaurantId: string): this {
    this.#restaurantId = restaurantId;
    return this;
  }

  addLine(line: OrderLine): this {
    this.#lines.push(line);
    return this;
  }

  deliveryType(type: DeliveryType): this {
    this.#deliveryType = type;
    return this;
  }

  deliverTo(address: DeliveryAddress): this {
    this.#address = address;
    return this;
  }

  paymentMethod(method: PaymentMethod): this {
    this.#paymentMethod = method;
    return this;
  }

  comment(comment: string): this {
    this.#comment = comment;
    return this;
  }

  quote(price: PriceBreakdown, etaMinutes: number): this {
    this.#price = price;
    this.#etaMinutes = etaMinutes;
    return this;
  }

  createdAt(at: Date): this {
    this.#createdAt = at;
    return this;
  }

  build(): Order {
    const id = required(this.#id, 'id');
    const customerId = required(this.#customerId, 'customer');
    const restaurantId = required(this.#restaurantId, 'restaurant');
    const deliveryType = required(this.#deliveryType, 'deliveryType');
    const paymentMethod = required(this.#paymentMethod, 'paymentMethod');
    const price = required(this.#price, 'quote');
    const etaMinutes = required(this.#etaMinutes, 'quote');
    const createdAt = required(this.#createdAt, 'createdAt');
    if (this.#lines.length === 0) {
      throw new RangeError('An order needs at least one dish');
    }
    if (needsCourier(deliveryType) === (this.#address === null)) {
      throw new RangeError(
        needsCourier(deliveryType)
          ? 'Delivery needs an address'
          : 'Pickup takes no address',
      );
    }
    if (!Number.isInteger(etaMinutes) || etaMinutes <= 0) {
      throw new RangeError('Estimated time must be a positive integer');
    }
    return createOrder({
      id,
      customerId,
      restaurantId,
      lines: this.#lines,
      deliveryType,
      address: this.#address,
      paymentMethod,
      comment: this.#comment,
      price,
      etaMinutes,
      createdAt,
    });
  }
}

function required<T>(value: T | null, name: string): T {
  if (value === null) {
    throw new TypeError(`An order needs ${name}`);
  }
  return value;
}
