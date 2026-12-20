import {
  type ArgumentsHost,
  Catch,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import {
  IllegalOrderTransitionError,
  OrderValidationError,
} from './domain/ordering-errors.js';

@Catch(OrderValidationError, IllegalOrderTransitionError)
export class OrderingExceptionFilter extends BaseExceptionFilter {
  override catch(error: unknown, host: ArgumentsHost): void {
    if (error instanceof OrderValidationError) {
      super.catch(
        new UnprocessableEntityException({
          message: error.message,
          problem: error.problem,
        }),
        host,
      );
      return;
    }
    if (error instanceof IllegalOrderTransitionError) {
      super.catch(new ConflictException(error.message), host);
      return;
    }
    super.catch(error, host);
  }
}
