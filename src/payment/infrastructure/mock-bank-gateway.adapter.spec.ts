import { Money } from '../../common/money.js';
import { MockBankApi } from './mock-bank.api.js';
import { MockBankGatewayAdapter } from './mock-bank-gateway.adapter.js';

describe('MockBankGatewayAdapter', () => {
  const gateway = new MockBankGatewayAdapter(new MockBankApi());

  it('turns an approved debit into a payment reference', async () => {
    const result = await gateway.charge('order-1', Money.parse('299'), true);

    expect(result.approved).toBe(true);
    expect(result.paymentRef).toMatch(/^TXN-/);
    expect(result.declineReason).toBeNull();
  });

  it('translates the bank response code into a readable reason', async () => {
    const result = await gateway.charge('order-1', Money.parse('299'), false);

    expect(result.approved).toBe(false);
    expect(result.paymentRef).toBeNull();
    expect(result.declineReason).toBe('Not enough money on the card');
  });

  it('reverses a known payment and refuses an unknown one', async () => {
    const charged = await gateway.charge('order-1', Money.parse('299'), true);

    await expect(
      gateway.refund(charged.paymentRef ?? '', Money.parse('299')),
    ).resolves.toBeUndefined();
    await expect(
      gateway.refund('not-a-payment', Money.parse('299')),
    ).rejects.toThrow('The bank does not know this payment');
  });
});
