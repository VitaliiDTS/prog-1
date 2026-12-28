import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { type AuthUser, CurrentUser } from '../common/auth.js';
import type { LoyaltyDto, PlusPaymentDto } from './loyalty.dto.js';
import { LoyaltyService } from './loyalty.service.js';

@Controller()
export class LoyaltyController {
  constructor(private readonly loyalty: LoyaltyService) {}

  @Get('loyalty')
  view(@CurrentUser() user: AuthUser): Promise<LoyaltyDto> {
    return this.loyalty.view(user.id);
  }

  @Post('loyalty/plus')
  @HttpCode(HttpStatus.OK)
  async buyPlus(@CurrentUser() user: AuthUser): Promise<PlusPaymentDto> {
    return { url: await this.loyalty.openPlus(user.id) };
  }

  @Post('loyalty/plus/check')
  @HttpCode(HttpStatus.OK)
  checkPlus(@CurrentUser() user: AuthUser): Promise<LoyaltyDto> {
    return this.loyalty.checkPlus(user.id);
  }
}
