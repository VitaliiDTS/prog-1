import type { Role } from '../common/auth.js';
import type { CartQuote } from './checkout.facade.js';
import type { CartQuoteDto, OrderDto } from './ordering.dto.js';
import type { OrderView } from './order.repository.js';

export function toCartQuote(quote: CartQuote): CartQuoteDto {
  return {
    loyalty: quote.loyalty,
    restaurantId: quote.restaurantId,
    restaurantName: quote.restaurantName,
    isOpen: quote.isOpen,
    minOrder: quote.minOrder.toString(),
    foodSubtotal: quote.foodSubtotal.toString(),
    belowMinimum: quote.belowMinimum,
    unavailableItems: [...quote.unavailableItems],
    options: quote.options.map((option) => ({
      type: option.type,
      available: option.available,
      unavailableReason: option.unavailableReason,
      deliveryFee: option.deliveryFee.toString(),
      serviceFee: option.serviceFee.toString(),
      adjustments: option.adjustments.map((adjustment) => ({
        label: adjustment.label,
        amount: adjustment.amount.toString(),
      })),
      total: option.total.toString(),
      etaMinutes: option.etaMinutes,
      pointsUsed: option.pointsUsed,
    })),
  };
}

export function toOrder(view: OrderView, role: Role): OrderDto {
  const { order } = view;
  return {
    id: order.id,
    restaurantId: order.restaurantId,
    restaurantName: view.restaurantName,
    status: order.status,
    deliveryType: order.deliveryType,
    paymentMethod: order.paymentMethod,
    address: order.address?.text ?? null,
    comment: order.comment,
    lines: order.lines.map((line) => ({
      componentId: line.componentId,
      name: line.name,
      unitPrice: line.unitPrice.toString(),
      quantity: line.quantity,
      note: line.note,
      total: line.total().toString(),
    })),
    foodSubtotal: order.price.foodSubtotal.toString(),
    deliveryFee: order.price.deliveryFee.toString(),
    serviceFee: order.price.serviceFee.toString(),
    adjustments: order.price.adjustments.map((adjustment) => ({
      label: adjustment.label,
      amount: adjustment.amount.toString(),
    })),
    total: order.price.total().toString(),
    etaMinutes: order.etaMinutes,
    closeReason: order.closeReason,
    canCancel: order.canBeCancelledBy(role),
    needsPayment:
      order.status === 'PENDING_PAYMENT' &&
      order.paymentMethod === 'CARD_ONLINE',
    createdAt: order.createdAt.toISOString(),
    statusChangedAt: order.statusChangedAt.toISOString(),
    history: view.history.map((entry) => ({
      status: entry.status,
      at: entry.at.toISOString(),
    })),
  };
}
