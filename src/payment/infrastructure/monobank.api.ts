import { z } from 'zod';
import { PaymentError } from '../payment.errors.js';

const API_URL = 'https://api.monobank.ua/api/merchant';
const TIMEOUT_MS = 8000;

const invoiceSchema = z.object({
  invoiceId: z.string().min(1),
  pageUrl: z.url({ protocol: /^https$/ }),
});

const statusSchema = z.object({ status: z.string() });

const problemSchema = z.object({ errText: z.string() });

export interface InvoiceRequest {
  readonly amount: number;
  readonly ccy: number;
  readonly merchantPaymInfo: {
    readonly reference: string;
    readonly destination: string;
  };
  readonly redirectUrl: string;
  readonly validity: number;
}

export type Invoice = z.infer<typeof invoiceSchema>;

export class MonobankApi {
  constructor(private readonly token: string) {}

  createInvoice(request: InvoiceRequest): Promise<Invoice> {
    return this.post('/invoice/create', request, invoiceSchema);
  }

  async invoiceStatus(invoiceId: string): Promise<string> {
    const query = new URLSearchParams({ invoiceId });
    const answer = await this.send(`/invoice/status?${query}`, {
      method: 'GET',
    });
    return read(answer, statusSchema).status;
  }

  async removeInvoice(invoiceId: string): Promise<void> {
    await this.post('/invoice/remove', { invoiceId }, z.unknown());
  }

  async cancelInvoice(invoiceId: string, amount: number): Promise<string> {
    const body = { invoiceId, amount, extRef: invoiceId };
    return (await this.post('/invoice/cancel', body, statusSchema)).status;
  }

  private async post<T>(
    path: string,
    body: unknown,
    schema: z.ZodType<T>,
  ): Promise<T> {
    const answer = await this.send(path, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    return read(answer, schema);
  }

  private async send(path: string, init: RequestInit): Promise<unknown> {
    let response: Response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        ...init,
        headers: { 'X-Token': this.token, 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      throw new PaymentError(`monobank is out of reach: ${String(error)}`);
    }
    const answer: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const problem = problemSchema.safeParse(answer);
      throw new PaymentError(
        `monobank answered ${response.status}: ${problem.data?.errText ?? 'no details'}`,
      );
    }
    return answer;
  }
}

function read<T>(answer: unknown, schema: z.ZodType<T>): T {
  const parsed = schema.safeParse(answer);
  if (!parsed.success) {
    throw new PaymentError('monobank sent an answer we cannot read');
  }
  return parsed.data;
}
