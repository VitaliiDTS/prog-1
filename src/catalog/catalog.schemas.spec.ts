import {
  listRestaurantsQuerySchema,
  locationQuerySchema,
  restaurantIdSchema,
} from './catalog.schemas.js';

describe('catalog query schemas', () => {
  const parse = (query: Record<string, unknown>) =>
    listRestaurantsQuerySchema.safeParse(query);

  it('defaults to sorting by name', () => {
    expect(parse({}).data).toEqual({ sort: 'name' });
  });

  it('converts numbers and trims text', () => {
    expect(
      parse({ priceLevel: '2', q: '  pizza ', lat: '49.84', lng: '24.03' })
        .data,
    ).toEqual({
      priceLevel: 2,
      q: 'pizza',
      lat: 49.84,
      lng: 24.03,
      sort: 'name',
    });
  });

  it('rejects blank or malformed numbers instead of reading them as zero', () => {
    expect(parse({ lat: '', lng: '' }).success).toBe(false);
    expect(parse({ lat: ' ', lng: ' ' }).success).toBe(false);
    expect(parse({ priceLevel: '0x2' }).success).toBe(false);
    expect(parse({ maxEta: '1.5', lat: '1', lng: '1' }).success).toBe(false);
  });

  it('rejects out-of-range values', () => {
    expect(parse({ priceLevel: '4' }).success).toBe(false);
    expect(parse({ lat: '91', lng: '0' }).success).toBe(false);
    expect(parse({ q: 'x'.repeat(101) }).success).toBe(false);
  });

  it('needs both coordinates, and a location for maxEta and sort=eta', () => {
    expect(parse({ lat: '49.84' }).success).toBe(false);
    expect(parse({ maxEta: '30' }).success).toBe(false);
    expect(parse({ sort: 'eta' }).success).toBe(false);
    expect(parse({ sort: 'eta', lat: '49.84', lng: '24.03' }).success).toBe(
      true,
    );
  });

  it('validates the location and restaurant id', () => {
    expect(locationQuerySchema.safeParse({}).success).toBe(true);
    expect(locationQuerySchema.safeParse({ lng: '24.03' }).success).toBe(false);
    expect(
      restaurantIdSchema.safeParse('3f2504e0-4f89-41d3-9a0c-0305e82c3301')
        .success,
    ).toBe(true);
    expect(restaurantIdSchema.safeParse('abc').success).toBe(false);
  });
});
