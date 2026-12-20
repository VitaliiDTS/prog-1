import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { type AuthUser, CurrentUser, Roles } from '../common/auth.js';
import type { OrderDto } from './ordering.dto.js';
import { toOrder } from './ordering.mapper.js';
import { OrderingService } from './ordering.service.js';
import { moveOrderSchema, orderIdSchema } from './ordering.schemas.js';
import type { MoveOrderBody } from './ordering.schemas.js';

const BOARD_SIZE = 50;

@Roles('admin')
@Controller()
export class AdminOrderController {
  constructor(private readonly ordering: OrderingService) {}

  @Get('admin/orders')
  async board(@CurrentUser() user: AuthUser): Promise<OrderDto[]> {
    const views = await this.ordering.listRecent(BOARD_SIZE);
    return views.map((view) => toOrder(view, user.role));
  }

  @Post('admin/orders/:id/status')
  @HttpCode(HttpStatus.OK)
  async move(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: orderIdSchema }) id: string,
    @Body({ schema: moveOrderSchema }) body: MoveOrderBody,
  ): Promise<OrderDto> {
    const view = await this.ordering.moveOn(
      id,
      user,
      body.status,
      body.reason ?? null,
    );
    return toOrder(view, user.role);
  }
}
