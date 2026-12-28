import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  type MessageEvent,
  Param,
  Post,
  Sse,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import {
  type AuthUser,
  CurrentUser,
  OptionalUser,
  Public,
} from '../common/auth.js';
import { CheckoutFacade } from './checkout.facade.js';
import { OrderStream } from './order-stream.js';
import type {
  CartQuoteDto,
  OrderDto,
  PaymentPageDto,
  PlacedOrderDto,
} from './ordering.dto.js';
import { toCartQuote, toOrder } from './ordering.mapper.js';
import { OrderingService } from './ordering.service.js';
import {
  cancelOrderSchema,
  orderIdSchema,
  placeOrderSchema,
  quoteSchema,
} from './ordering.schemas.js';
import type {
  CancelOrderBody,
  PlaceOrderBody,
  QuoteBody,
} from './ordering.schemas.js';

@Controller()
export class OrderingController {
  constructor(
    private readonly checkout: CheckoutFacade,
    private readonly ordering: OrderingService,
    private readonly orderStream: OrderStream,
  ) {}

  @Public()
  @Post('orders/quote')
  @HttpCode(HttpStatus.OK)
  async quote(
    @OptionalUser() user: AuthUser | undefined,
    @Body({ schema: quoteSchema }) body: QuoteBody,
  ): Promise<CartQuoteDto> {
    return toCartQuote(await this.checkout.quote(body, user?.id));
  }

  @Post('orders')
  async place(
    @CurrentUser() user: AuthUser,
    @Body({ schema: placeOrderSchema }) body: PlaceOrderBody,
  ): Promise<PlacedOrderDto> {
    const placed = await this.checkout.placeOrder(user.id, body);
    const view = await this.ordering.view(placed.order.id, user);
    return {
      order: toOrder(view, user.role),
      message: placed.nextStep,
      paid: placed.order.status !== 'PENDING_PAYMENT',
    };
  }

  @Get('orders')
  async list(@CurrentUser() user: AuthUser): Promise<OrderDto[]> {
    const views = await this.ordering.listForCustomer(user.id);
    return views.map((view) => toOrder(view, user.role));
  }

  @Get('orders/:id')
  async one(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<OrderDto> {
    return toOrder(await this.ordering.view(id, user), user.role);
  }

  @Sse('orders/:id/stream')
  async stream(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<Observable<MessageEvent>> {
    const view = await this.ordering.view(id, user);
    return this.orderStream.forOrder(view.order);
  }

  @Post('orders/:id/payment')
  @HttpCode(HttpStatus.OK)
  async pay(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<PaymentPageDto> {
    return { url: await this.ordering.openPayment(id, user) };
  }

  @Post('orders/:id/payment/check')
  @HttpCode(HttpStatus.OK)
  async checkPayment(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<OrderDto> {
    return toOrder(await this.ordering.checkPayment(id, user), user.role);
  }

  @Post('orders/:id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
    @Body({ schema: cancelOrderSchema }) body: CancelOrderBody,
  ): Promise<OrderDto> {
    const view = await this.ordering.cancel(id, user, body.reason ?? null);
    return toOrder(view, user.role);
  }
}
