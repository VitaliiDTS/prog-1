import { Money } from '../../common/money.js';
import { PaymentError } from '../payment.errors.js';
import { MonobankApi } from './monobank.api.js';
import { MonobankGatewayAdapter } from './monobank-gateway.adapter.js';

describe('MonobankGatewayAdapter', () => {
  const amount = Money.parse('184.50');
  const gateway = new MonobankGatewayAdapter(new MonobankApi('secret-token'));
  const fetch = vi.fn();

  const answer = (body: unknown, status = 200) =>
    fetch.mockResolvedValueOnce({
      ok: status < 400,
      status,
      json: () => Promise.resolve(body),
    });

  const sent = (call: number) => {
    const [url, init] = fetch.mock.calls[call] as [string, RequestInit];
    return {
      url,
      method: init.method,
      headers: init.headers as Record<string, string>,
      body: init.body === undefined ? null : JSON.parse(String(init.body)),
    };
  };

  const open = () =>
    gateway.open({
      reference: 'order-1',
      purpose: 'Order 1 at Puzata Khata',
      amount,
      returnUrl: 'http://shop.test/pay/return/order-1',
      validSeconds: 900,
    });

  beforeEach(() => {
    fetch.mockReset();
    vi.stubGlobal('fetch', fetch);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('turns a payment request into an invoice in kopecks', async () => {
    answer({ invoiceId: 'inv-1', pageUrl: 'https://pay.monobank.ua/inv-1' });

    const page = await open();

    expect(page).toEqual({
      paymentRef: 'inv-1',
      url: 'https://pay.monobank.ua/inv-1',
    });
    const request = sent(0);
    expect(request.url).toBe(
      'https://api.monobank.ua/api/merchant/invoice/create',
    );
    expect(request.headers['X-Token']).toBe('secret-token');
    expect(request.body).toEqual({
      amount: 18450,
      ccy: 980,
      merchantPaymInfo: {
        reference: 'order-1',
        destination: 'Order 1 at Puzata Khata',
      },
      redirectUrl: 'http://shop.test/pay/return/order-1',
      validity: 900,
    });
  });

  it.each([
    ['created', 'WAITING'],
    ['processing', 'WAITING'],
    ['failure', 'WAITING'],
    ['success', 'PAID'],
    ['expired', 'CLOSED'],
    ['reversed', 'CLOSED'],
  ])('reads an invoice that is %s as %s', async (status, kind) => {
    answer({ invoiceId: 'inv-1', status });

    expect((await gateway.check('inv-1')).kind).toBe(kind);
  });

  it('withdraws an invoice', async () => {
    answer({ status: 'success' });

    await gateway.withdraw('inv-1');

    expect(sent(0).url).toMatch(/invoice\/remove$/);
    expect(sent(0).body).toEqual({ invoiceId: 'inv-1' });
  });

  it('returns the whole amount', async () => {
    answer({ status: 'success' });
    answer({ status: 'processing' });

    await gateway.refund('inv-1', amount);

    expect(sent(1).url).toMatch(/invoice\/cancel$/);
    expect(sent(1).body).toEqual({
      invoiceId: 'inv-1',
      amount: 18450,
      extRef: 'inv-1',
    });
  });

  it('does not return the same money twice', async () => {
    answer({ status: 'reversed' });

    await gateway.refund('inv-1', amount);

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('complains when the bank refuses the refund', async () => {
    answer({ status: 'success' });
    answer({ status: 'failure' });

    await expect(gateway.refund('inv-1', amount)).rejects.toThrow(PaymentError);
  });

  it('passes on what the bank says without the token', async () => {
    answer({ errCode: '1004', errText: "invalid 'invoiceId'" }, 404);

    const error = await gateway.check('nope').catch((caught) => caught);

    expect(error).toBeInstanceOf(PaymentError);
    expect(error.message).toBe("monobank answered 404: invalid 'invoiceId'");
  });

  it('complains when the bank is silent or unreadable', async () => {
    fetch.mockRejectedValueOnce(new Error('timeout'));
    await expect(open()).rejects.toThrow('monobank is out of reach');

    answer({ invoiceId: 'inv-1', pageUrl: 'javascript:alert(1)' });
    await expect(open()).rejects.toThrow('cannot read');
  });
});
