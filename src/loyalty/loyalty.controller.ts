import { Body, Controller, Get, Post } from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../common/auth.js';
import type { LoyaltyDto, PlusPurchaseDto } from './loyalty.dto.js';
import { buyPlusSchema } from './loyalty.schemas.js';
import type { BuyPlusBody } from './loyalty.schemas.js';
import { LoyaltyService } from './loyalty.service.js';

@Controller()
export class LoyaltyController {
  constructor(private readonly loyalty: LoyaltyService) {}

  @Get('loyalty')
  view(@CurrentUser() user: AuthUser): Promise<LoyaltyDto> {
    return this.loyalty.view(user.id);
  }

  @Post('loyalty/plus')
  buyPlus(
    @CurrentUser() user: AuthUser,
    @Body({ schema: buyPlusSchema }) body: BuyPlusBody,
  ): Promise<PlusPurchaseDto> {
    return this.loyalty.buyPlus(user.id, body.approved);
  }
}
