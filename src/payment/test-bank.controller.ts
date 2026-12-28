import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { Public } from '../common/auth.js';
import type { TestBankPaymentDto } from './test-bank.dto.js';
import { decisionSchema, paymentRefSchema } from './test-bank.schemas.js';
import type { DecisionBody } from './test-bank.schemas.js';
import { TestBankService } from './test-bank.service.js';

@Public()
@Controller('test-bank')
export class TestBankController {
  constructor(private readonly bank: TestBankService) {}

  @Get(':ref')
  show(
    @Param('ref', { schema: paymentRefSchema }) ref: string,
  ): Promise<TestBankPaymentDto> {
    return this.bank.show(ref);
  }

  @Post(':ref')
  @HttpCode(HttpStatus.OK)
  decide(
    @Param('ref', { schema: paymentRefSchema }) ref: string,
    @Body({ schema: decisionSchema }) body: DecisionBody,
  ): Promise<TestBankPaymentDto> {
    return this.bank.decide(ref, body.approved);
  }
}
