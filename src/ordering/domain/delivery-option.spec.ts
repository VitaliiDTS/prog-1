import { deliveryOption } from './delivery-option.js';

describe('delivery options', () => {
  it('charges the distance fee for standard delivery and queues a courier', () => {
    const standard = deliveryOption('STANDARD');

    expect(standard.fee(0.8).toString()).toBe('29.00');
    expect(standard.fee(3.2).toString()).toBe('59.00');
    expect(standard.etaMinutes(20, 12)).toBe(42);
  });

  it('adds a surcharge for express and skips the courier queue', () => {
    const express = deliveryOption('EXPRESS');

    expect(express.fee(3.2).toString()).toBe('89.00');
    expect(express.surcharge().toString()).toBe('30.00');
    expect(express.etaMinutes(20, 12)).toBe(32);
  });

  it('delivers pickup for free as soon as the kitchen is done', () => {
    const pickup = deliveryOption('PICKUP');

    expect(pickup.fee(9).toString()).toBe('0.00');
    expect(pickup.etaMinutes(20, 12)).toBe(20);
    expect(pickup.needsAddress()).toBe(false);
  });
});
