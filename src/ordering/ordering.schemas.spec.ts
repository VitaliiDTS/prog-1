import { placeOrderSchema, quoteSchema } from './ordering.schemas.js';

describe('ordering schemas', () => {
  const componentId = '7b5d0f1e-1d4a-4b1e-8f55-9c2f9b4a9d31';
  const restaurantId = '0a2f6c3d-9b8e-4a52-9b7f-6d3b1c8e4f20';
  const address = { text: 'Bandery St 12', lat: 49.8355, lng: 24.0143 };
  const order = {
    restaurantId,
    items: [{ componentId, quantity: 2 }],
    deliveryType: 'STANDARD',
    paymentMethod: 'CARD_ONLINE',
    address,
  };

  it('accepts a cart with an address', () => {
    expect(
      quoteSchema.safeParse({ restaurantId, items: order.items, address })
        .success,
    ).toBe(true);
    expect(placeOrderSchema.safeParse(order).success).toBe(true);
  });

  it('accepts pickup without an address', () => {
    expect(
      placeOrderSchema.safeParse({
        ...order,
        deliveryType: 'PICKUP',
        address: undefined,
      }).success,
    ).toBe(true);
  });

  it.each([
    ['delivery without an address', { address: undefined }],
    ['pickup with an address', { deliveryType: 'PICKUP' }],
    ['an empty cart', { items: [] }],
    ['a quantity of zero', { items: [{ componentId, quantity: 0 }] }],
    ['an unknown delivery type', { deliveryType: 'DRONE' }],
    ['an unknown payment method', { paymentMethod: 'BITCOIN' }],
    [
      'a dish that is not a uuid',
      { items: [{ componentId: 'borscht', quantity: 1 }] },
    ],
  ])('rejects %s', (_case, override) => {
    expect(placeOrderSchema.safeParse({ ...order, ...override }).success).toBe(
      false,
    );
  });
});
