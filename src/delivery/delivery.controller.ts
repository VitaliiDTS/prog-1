import { Controller, Get, type MessageEvent, Param, Sse } from '@nestjs/common';
import type { Observable } from 'rxjs';
import { type AuthUser, CurrentUser } from '../common/auth.js';
import { orderIdSchema } from '../ordering/ordering.schemas.js';
import type { DeliveryDto } from './delivery.dto.js';
import { DeliveryService } from './delivery.service.js';

@Controller()
export class DeliveryController {
  constructor(private readonly delivery: DeliveryService) {}

  @Get('orders/:id/delivery')
  plan(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<DeliveryDto> {
    return this.delivery.plan(id, user);
  }

  @Sse('orders/:id/courier')
  stream(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
  ): Promise<Observable<MessageEvent>> {
    return this.delivery.streamFor(id, user);
  }
}
