import { Money } from '../../common/money.js';
import { MockBankApi } from './mock-bank.api.js';
import { MockBankGatewayAdapter } from './mock-bank-gateway.adapter.js';

describe('MockBankGatewayAdapter', () => {
  const amount = Money.parse('299');
  let bank: MockBankApi;
  let gateway: MockBankGatewayAdapter;

  beforeEach(() => {
    bank = new MockBankApi();
    gateway = new MockBankGatewayAdapter(bank);
  });

  const open = (reference = 'order-1') =>
    gateway.open({
      reference,
      purpose: 'Order 1',
      amount,
      returnUrl: 'http://shop.test/pay/return/order-1',
      validSeconds: 900,
    });

  it('opens a payment page on the site of the shop', async () => {
    const page = await open();

    expect(page.paymentRef).toMatch(/^TXN-/);
    expect(page.url).toBe(`http://shop.test/test-bank/${page.paymentRef}`);
    expect(await gateway.check(page.paymentRef)).toEqual({ kind: 'WAITING' });
  });

  it('refuses a payment without a reference', async () => {
    await expect(open('')).rejects.toThrow('The bank rejected the request');
  });

  it('sees an approved payment as paid', async () => {
    const { paymentRef } = await open();

    bank.decide(paymentRef, true);

    expect(await gateway.check(paymentRef)).toEqual({ kind: 'PAID' });
  });

  it('translates the bank response code into a readable reason', async () => {
    const { paymentRef } = await open();

    bank.decide(paymentRef, false);

    expect(await gateway.check(paymentRef)).toEqual({
      kind: 'CLOSED',
      reason: 'Not enough money on the card',
    });
  });

  it('keeps the first decision', async () => {
    const { paymentRef } = await open();

    bank.decide(paymentRef, false);
    bank.decide(paymentRef, true);

    expect((await gateway.check(paymentRef)).kind).toBe('CLOSED');
  });

  it('withdraws a waiting payment and refuses to withdraw a paid one', async () => {
    const waiting = await open();
    const paid = await open();
    bank.decide(paid.paymentRef, true);

    await gateway.withdraw(waiting.paymentRef);

    expect((await gateway.check(waiting.paymentRef)).kind).toBe('CLOSED');
    await expect(gateway.withdraw(paid.paymentRef)).rejects.toThrow(
      'already closed',
    );
  });

  it('reverses a known payment and refuses an unknown one', async () => {
    const { paymentRef } = await open();

    await expect(gateway.refund(paymentRef, amount)).resolves.toBeUndefined();
    await expect(gateway.refund('not-a-payment', amount)).rejects.toThrow(
      'The bank does not know this payment',
    );
  });
});
