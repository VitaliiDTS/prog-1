import { Review } from './review.js';

describe('Review', () => {
  const props = {
    id: 'r1',
    orderId: 'o1',
    customerId: 'c1',
    restaurantId: 'rest-1',
    rating: 5,
    text: '  Hot and on time  ',
    createdAt: new Date('2026-12-21T10:00:00Z'),
  };

  it('trims the text', () => {
    expect(new Review(props).text).toBe('Hot and on time');
  });

  it('takes one to five stars only', () => {
    expect(() => new Review({ ...props, rating: 0 })).toThrow(RangeError);
    expect(() => new Review({ ...props, rating: 6 })).toThrow(RangeError);
    expect(() => new Review({ ...props, rating: 4.5 })).toThrow(RangeError);
  });

  it('refuses a text longer than the limit', () => {
    expect(() => new Review({ ...props, text: 'a'.repeat(501) })).toThrow(
      RangeError,
    );
  });
});
