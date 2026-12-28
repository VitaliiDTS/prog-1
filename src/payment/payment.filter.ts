import {
  type ArgumentsHost,
  BadGatewayException,
  Catch,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { PaymentError } from './payment.errors.js';

@Catch(PaymentError)
export class PaymentExceptionFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(PaymentExceptionFilter.name);

  override catch(error: PaymentError, host: ArgumentsHost): void {
    this.logger.warn(error.message);
    super.catch(
      new BadGatewayException(
        'The bank is not answering. Try again in a minute.',
      ),
      host,
    );
  }
}
