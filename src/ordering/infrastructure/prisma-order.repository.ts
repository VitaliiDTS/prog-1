import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { GeoPoint } from '../../common/geo-point.js';
import { Money } from '../../common/money.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { DeliveryAddress } from '../domain/delivery-address.js';
import { Order } from '../domain/order.js';
import { ORDER_STATUSES, isTerminal } from '../domain/order-status.js';
import { OrderLine } from '../domain/order-line.js';
import { Adjustment, PriceBreakdown } from '../domain/price-breakdown.js';
import {
  OrderRepository,
  type OrderView,
  type PaymentRecord,
} from '../order.repository.js';

const withDetails = {
  lines: { orderBy: { position: 'asc' } },
  adjustments: { orderBy: { position: 'asc' } },
  history: { orderBy: { at: 'asc' } },
  payments: true,
  restaurant: { select: { name: true, avgPrepMinutes: true } },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof withDetails }>;

@Injectable()
export class PrismaOrderRepository extends OrderRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  nextId(): string {
    return randomUUID();
  }

  async create(order: Order, payment: PaymentRecord | null): Promise<void> {
    await this.prisma.order.create({
      data: {
        id: order.id,
        customerId: order.customerId,
        restaurantId: order.restaurantId,
        status: order.status,
        deliveryType: order.deliveryType,
        paymentMethod: order.paymentMethod,
        addressText: order.address?.text ?? null,
        deliveryLat: order.address?.point.lat ?? null,
        deliveryLng: order.address?.point.lng ?? null,
        comment: order.comment,
        foodSubtotal: order.price.foodSubtotal.toString(),
        deliveryFee: order.price.deliveryFee.toString(),
        serviceFee: order.price.serviceFee.toString(),
        total: order.price.total().toString(),
        etaMinutes: order.etaMinutes,
        prepMinutes: order.prepMinutes,
        courierId: order.courierId,
        closeReason: order.closeReason,
        createdAt: order.createdAt,
        statusChangedAt: order.statusChangedAt,
        lines: {
          create: order.lines.map((line, position) => ({
            componentId: line.componentId,
            name: line.name,
            unitPrice: line.unitPrice.toString(),
            quantity: line.quantity,
            note: line.note,
            position,
          })),
        },
        adjustments: {
          create: order.price.adjustments.map((adjustment, position) => ({
            position,
            label: adjustment.label,
            amount: adjustment.amount.toString(),
          })),
        },
        history: { create: order.history.map((entry) => ({ ...entry })) },
        payments: payment === null ? undefined : { create: [toRow(payment)] },
      },
    });
  }

  async updateStatus(
    order: Order,
    payment: PaymentRecord | null,
  ): Promise<void> {
    const latest = order.history.at(-1);
    await this.prisma.order.update({
      where: { id: order.id },
      data: {
        status: order.status,
        statusChangedAt: order.statusChangedAt,
        prepMinutes: order.prepMinutes,
        courierId: order.courierId,
        closeReason: order.closeReason,
        history: latest === undefined ? undefined : { create: [{ ...latest }] },
        payments: payment === null ? undefined : { create: [toRow(payment)] },
      },
    });
  }

  async findById(id: string): Promise<Order | null> {
    const view = await this.findView(id);
    return view?.order ?? null;
  }

  async findView(id: string): Promise<OrderView | null> {
    const row = await this.prisma.order.findUnique({
      where: { id },
      include: withDetails,
    });
    return row === null ? null : toView(row);
  }

  async listForCustomer(customerId: string): Promise<OrderView[]> {
    const rows = await this.prisma.order.findMany({
      where: { customerId },
      include: withDetails,
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toView);
  }

  async listOpen(): Promise<OrderView[]> {
    const rows = await this.prisma.order.findMany({
      where: {
        status: { in: ORDER_STATUSES.filter((status) => !isTerminal(status)) },
      },
      include: withDetails,
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toView);
  }

  async listRecent(limit: number): Promise<OrderView[]> {
    const rows = await this.prisma.order.findMany({
      include: withDetails,
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(toView);
  }

  async markRefunded(orderId: string): Promise<void> {
    await this.prisma.payment.updateMany({
      where: { orderId, status: 'CHARGED' },
      data: { status: 'REFUNDED' },
    });
  }
}

function toRow(payment: PaymentRecord): Prisma.PaymentCreateWithoutOrderInput {
  return {
    provider: payment.provider,
    providerRef: payment.providerRef,
    amount: payment.amount.toString(),
    status: payment.status,
  };
}

function toView(row: OrderRow): OrderView {
  return {
    order: toOrder(row),
    restaurantName: row.restaurant.name,
    restaurantPrepMinutes: row.restaurant.avgPrepMinutes,
    history: row.history.map((entry) => ({
      status: entry.status,
      at: entry.at,
    })),
  };
}

function toOrder(row: OrderRow): Order {
  const card = row.payments.find((payment) => payment.provider === 'mock-bank');
  return Order.restore({
    id: row.id,
    customerId: row.customerId,
    restaurantId: row.restaurantId,
    lines: row.lines.map(
      (line) =>
        new OrderLine(
          line.componentId,
          line.name,
          Money.parse(line.unitPrice.toFixed(2)),
          line.quantity,
          line.note,
        ),
    ),
    deliveryType: row.deliveryType,
    address: toAddress(row),
    paymentMethod: row.paymentMethod,
    comment: row.comment,
    price: toPrice(row),
    etaMinutes: row.etaMinutes,
    createdAt: row.createdAt,
    status: row.status,
    statusChangedAt: row.statusChangedAt,
    paymentRef: card?.providerRef ?? null,
    courierId: row.courierId,
    prepMinutes: row.prepMinutes,
    closeReason: row.closeReason,
  });
}

function toAddress(row: OrderRow): DeliveryAddress | null {
  if (
    row.addressText === null ||
    row.deliveryLat === null ||
    row.deliveryLng === null
  ) {
    return null;
  }
  return new DeliveryAddress(
    row.addressText,
    new GeoPoint(row.deliveryLat.toNumber(), row.deliveryLng.toNumber()),
  );
}

function toPrice(row: OrderRow): PriceBreakdown {
  const foodSubtotal = Money.parse(row.foodSubtotal.toFixed(2));
  const deliveryFee = Money.parse(row.deliveryFee.toFixed(2));
  const serviceFee = Money.parse(row.serviceFee.toFixed(2));
  const adjustments = row.adjustments.map(
    (adjustment) =>
      new Adjustment(
        adjustment.label,
        Money.parse(adjustment.amount.toFixed(2)),
      ),
  );
  return new PriceBreakdown(foodSubtotal, deliveryFee, serviceFee, adjustments);
}
