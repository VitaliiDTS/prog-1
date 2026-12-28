import type { Money } from '../../common/money.js';
import { PaymentError } from '../payment.errors.js';
import {
  PaymentGateway,
  type PaymentPage,
  type PaymentRequest,
  type PaymentState,
} from '../payment.gateway.js';
import type { MonobankApi } from './monobank.api.js';

const UAH = 980;

export class MonobankGatewayAdapter extends PaymentGateway {
  readonly provider = 'monobank';

  constructor(private readonly bank: MonobankApi) {
    super();
  }

  async open(request: PaymentRequest): Promise<PaymentPage> {
    const invoice = await this.bank.createInvoice({
      amount: request.amount.kop,
      ccy: UAH,
      merchantPaymInfo: {
        reference: request.reference,
        destination: request.purpose,
      },
      redirectUrl: request.returnUrl,
      validity: request.validSeconds,
    });
    return { paymentRef: invoice.invoiceId, url: invoice.pageUrl };
  }

  async check(paymentRef: string): Promise<PaymentState> {
    switch (await this.bank.invoiceStatus(paymentRef)) {
      case 'success':
        return { kind: 'PAID' };
      case 'expired':
        return { kind: 'CLOSED', reason: 'The payment was not made in time' };
      case 'reversed':
        return { kind: 'CLOSED', reason: 'The bank returned the payment' };
      default:
        return { kind: 'WAITING' };
    }
  }

  async withdraw(paymentRef: string): Promise<void> {
    await this.bank.removeInvoice(paymentRef);
  }

  async refund(paymentRef: string, amount: Money): Promise<void> {
    if ((await this.bank.invoiceStatus(paymentRef)) === 'reversed') {
      return;
    }
    const status = await this.bank.cancelInvoice(paymentRef, amount.kop);
    if (status === 'failure') {
      throw new PaymentError('monobank refused to return the money');
    }
  }
}
