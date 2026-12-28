import {
  addDishSchema,
  addRestaurantSchema,
  editDishSchema,
  editRestaurantSchema,
} from './catalog-admin.schemas.js';

const sectionId = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const componentId = '3f2504e0-4f89-41d3-9a0c-0305e82c3302';

const bistro = {
  name: ' Bistro ',
  address: 'Rynok Square 1',
  lat: 49.8419,
  lng: 24.0315,
  cuisines: ['pizza'],
  priceLevel: 2,
  minOrder: '150',
  deliveryRadiusKm: 4.5,
  avgPrepMinutes: 25,
  opensAt: '09:00',
  closesAt: '22:00',
};

const problems = (result: {
  error?: { issues: { path: PropertyKey[] }[] };
}): string[] => result.error?.issues.map((issue) => issue.path.join('.')) ?? [];

describe('restaurant forms', () => {
  it('reads a new restaurant', () => {
    const body = addRestaurantSchema.parse(bistro);

    expect(body.name).toBe('Bistro');
    expect(body.description).toBe('');
    expect(body.minOrder.toString()).toBe('150.00');
    expect(body.photo).toBeNull();
  });

  it.each([
    ['name', { name: '  ' }],
    ['address', { address: '' }],
    ['lat', { lat: 91 }],
    ['cuisines', { cuisines: [] }],
    ['cuisines', { cuisines: ['pizza', 'pizza'] }],
    ['priceLevel', { priceLevel: 4 }],
    ['minOrder', { minOrder: '-1' }],
    ['minOrder', { minOrder: '10.555' }],
    ['deliveryRadiusKm', { deliveryRadiusKm: 0 }],
    ['avgPrepMinutes', { avgPrepMinutes: 1.5 }],
    ['opensAt', { opensAt: '24:00' }],
    ['photo', { photo: '../secret.png' }],
  ])('refuses a wrong %s', (field, change) => {
    expect(
      problems(addRestaurantSchema.safeParse({ ...bistro, ...change })),
    ).toEqual([field]);
  });

  it('changes only what was sent', () => {
    expect(editRestaurantSchema.parse({ isOpen: false })).toEqual({
      isOpen: false,
    });
    expect(editRestaurantSchema.safeParse({}).success).toBe(false);
  });

  it('changes the hours and the address only as a whole', () => {
    expect(
      problems(editRestaurantSchema.safeParse({ opensAt: '09:00' })),
    ).toEqual(['closesAt']);
    expect(
      problems(editRestaurantSchema.safeParse({ address: 'Another street' })),
    ).toEqual(['address']);
    expect(
      editRestaurantSchema.safeParse({
        address: 'Another street',
        lat: 49.84,
        lng: 24.03,
      }).success,
    ).toBe(true);
  });
});

describe('dish forms', () => {
  const soup = { type: 'ITEM', sectionId, name: 'Soup', price: '95.50' };
  const lunch = {
    type: 'COMBO',
    sectionId,
    name: 'Lunch',
    parts: [{ componentId, quantity: 2 }],
  };

  it('reads a dish and a combo', () => {
    expect(addDishSchema.parse(soup)).toMatchObject({
      type: 'ITEM',
      description: '',
      weightGrams: null,
    });
    expect(addDishSchema.parse(lunch)).toMatchObject({
      type: 'COMBO',
      discountPercent: 0,
    });
  });

  it.each([
    ['price', { ...soup, price: '0' }],
    ['price', { ...soup, price: undefined }],
    ['weightGrams', { ...soup, weightGrams: 0 }],
    ['parts', { ...lunch, parts: [] }],
    ['parts', { ...lunch, parts: [...lunch.parts, ...lunch.parts] }],
    ['parts.0.quantity', { ...lunch, parts: [{ componentId, quantity: 0 }] }],
    ['discountPercent', { ...lunch, discountPercent: 101 }],
  ])('refuses a wrong %s', (field, body) => {
    expect(problems(addDishSchema.safeParse(body))).toEqual([field]);
  });

  it('can clear the weight of a dish', () => {
    expect(editDishSchema.parse({ weightGrams: null })).toEqual({
      weightGrams: null,
    });
    expect(editDishSchema.safeParse({}).success).toBe(false);
  });
});
