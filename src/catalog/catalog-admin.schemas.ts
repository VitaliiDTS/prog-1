import { z } from 'zod';
import { Money } from '../common/money.js';
import { MAX_PRICE_LEVEL, MIN_PRICE_LEVEL } from './domain/restaurant.js';

const time = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Expected HH:MM');

const money = z
  .string()
  .trim()
  .regex(/^\d{1,6}(\.\d{1,2})?$/, 'Expected an amount such as 125 or 125.50')
  .transform((text) => Money.parse(text));

const price = money.refine((amount) => amount.kop > 0, 'Must be more than 0');

const name = z.string().trim().min(1, 'Enter a name').max(100);
const description = z.string().trim().max(500);

const photo = z
  .string()
  .max(60)
  .regex(
    /^[a-z0-9]+(-[a-z0-9]+)*$/,
    'Expected a photo name such as greek-salad',
  )
  .nullable();

function differ(values: readonly string[]): boolean {
  return new Set(values).size === values.length;
}

function changesSomething(body: object): boolean {
  return Object.values(body).some((value) => value !== undefined);
}

const restaurant = z.object({
  name,
  description,
  address: z.string().trim().min(1, 'Enter an address').max(200),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  cuisines: z
    .array(z.string().min(1))
    .min(1, 'Choose at least one cuisine')
    .max(5, 'Choose at most five cuisines')
    .refine(differ, 'Every cuisine only once'),
  priceLevel: z.int().min(MIN_PRICE_LEVEL).max(MAX_PRICE_LEVEL),
  minOrder: money,
  deliveryRadiusKm: z.number().min(0.1).max(50),
  avgPrepMinutes: z.int().min(1).max(180),
  opensAt: time,
  closesAt: time,
  photo,
});

export const addRestaurantSchema = restaurant.extend({
  description: description.default(''),
  photo: photo.default(null),
});

export const editRestaurantSchema = restaurant
  .extend({ isOpen: z.boolean() })
  .partial()
  .refine(changesSomething, 'Change at least one thing')
  .refine(
    (body) => (body.opensAt === undefined) === (body.closesAt === undefined),
    { message: 'Pass both opensAt and closesAt', path: ['closesAt'] },
  )
  .refine(
    ({ address, lat, lng }) =>
      new Set([address, lat, lng].map((value) => value === undefined)).size ===
      1,
    { message: 'Pass address, lat and lng together', path: ['address'] },
  );

export const sectionSchema = z.object({ name });

const parts = z
  .array(z.object({ componentId: z.uuid(), quantity: z.int().min(1).max(20) }))
  .min(1, 'Add at least one dish')
  .max(20)
  .refine(
    (list) => differ(list.map((part) => part.componentId)),
    'Every dish only once, use the quantity',
  );

const weightGrams = z.int().min(1).max(20_000).nullable();
const discountPercent = z.int().min(0).max(100);

const placed = { sectionId: z.uuid(), name };

export const addDishSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('ITEM'),
    ...placed,
    description: description.default(''),
    photo: photo.default(null),
    price,
    weightGrams: weightGrams.default(null),
  }),
  z.object({
    type: z.literal('COMBO'),
    ...placed,
    description: description.default(''),
    photo: photo.default(null),
    discountPercent: discountPercent.default(0),
    parts,
  }),
]);

export const editDishSchema = z
  .object({
    ...placed,
    description,
    photo,
    available: z.boolean(),
    price,
    weightGrams,
    discountPercent,
    parts,
  })
  .partial()
  .refine(changesSomething, 'Change at least one thing');

export const idSchema = z.uuid();

export type AddRestaurantBody = z.infer<typeof addRestaurantSchema>;
export type EditRestaurantBody = z.infer<typeof editRestaurantSchema>;
export type SectionBody = z.infer<typeof sectionSchema>;
export type AddDishBody = z.infer<typeof addDishSchema>;
export type EditDishBody = z.infer<typeof editDishSchema>;
