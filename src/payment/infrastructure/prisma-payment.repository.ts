import { Injectable } from '@nestjs/common';
import { Money } from '../../common/money.js';
import type { Payment as PaymentRow } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import {
  type NewPayment,
  type Payment,
  PaymentRepository,
  type PaymentStatus,
  type PaymentSubject,
} from '../payment.repository.js';

@Injectable()
export class PrismaPaymentRepository extends PaymentRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async add(payment: NewPayment): Promise<void> {
    await this.prisma.payment.create({
      data: {
        customerId: payment.customerId,
        orderId: payment.orderId,
        purpose: payment.purpose,
        provider: payment.provider,
        providerRef: payment.providerRef,
        pageUrl: payment.pageUrl,
        amount: payment.amount.toString(),
        status: 'PENDING',
        createdAt: payment.createdAt,
      },
    });
  }

  async latestByCard(subject: PaymentSubject): Promise<Payment | null> {
    const row = await this.prisma.payment.findFirst({
      where: {
        customerId: subject.customerId,
        orderId: subject.orderId,
        status: { not: 'CASH' },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
    return row && toPayment(row);
  }

  async findByRef(
    provider: string,
    providerRef: string,
  ): Promise<Payment | null> {
    const row = await this.prisma.payment.findUnique({
      where: { provider_providerRef: { provider, providerRef } },
    });
    return row && toPayment(row);
  }

  async listPending(): Promise<Payment[]> {
    const rows = await this.prisma.payment.findMany({
      where: { status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toPayment);
  }

  async move(
    payment: Payment,
    next: PaymentStatus,
    failReason?: string,
  ): Promise<boolean> {
    const { count } = await this.prisma.payment.updateMany({
      where: { id: payment.id, status: payment.status },
      data: { status: next, failReason },
    });
    return count === 1;
  }
}

function toPayment(row: PaymentRow): Payment {
  return {
    id: row.id,
    customerId: row.customerId,
    orderId: row.orderId,
    purpose: row.purpose,
    amount: Money.parse(row.amount.toFixed(2)),
    provider: row.provider,
    providerRef: row.providerRef,
    pageUrl: row.pageUrl,
    status: row.status,
    failReason: row.failReason,
    createdAt: row.createdAt,
  };
}
