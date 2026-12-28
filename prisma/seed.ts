import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { type Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import { parseTime } from '../src/catalog/domain/opening-hours.js';
import { ScryptPasswordHasher } from '../src/identity/infrastructure/scrypt-password-hasher.js';
import { cuisines, type RestaurantSeed, restaurants } from './catalog-data.js';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

async function seedCuisines(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const cuisine of cuisines) {
    const saved = await prisma.cuisine.upsert({
      where: { slug: cuisine.slug },
      update: {},
      create: cuisine,
    });
    ids.set(cuisine.slug, saved.id);
  }
  return ids;
}

function lookup(ids: Map<string, string>, key: string): string {
  const id = ids.get(key);
  if (id === undefined) {
    throw new Error(`Unknown seed reference: ${key}`);
  }
  return id;
}

async function addRestaurant(
  db: Prisma.TransactionClient,
  seed: RestaurantSeed,
  cuisineIds: Map<string, string>,
): Promise<void> {
  const restaurant = await db.restaurant.create({
    data: {
      name: seed.name,
      description: seed.description,
      address: seed.address,
      lat: seed.lat,
      lng: seed.lng,
      priceLevel: seed.priceLevel,
      minOrder: seed.minOrder,
      deliveryRadiusKm: seed.deliveryRadiusKm,
      avgPrepMinutes: seed.avgPrepMinutes,
      opensMinute: parseTime(seed.opensAt),
      closesMinute: parseTime(seed.closesAt),
      photo: seed.photo,
      cuisines: {
        create: seed.cuisines.map((slug) => ({
          cuisineId: lookup(cuisineIds, slug),
        })),
      },
    },
  });

  const sectionIds = new Map<string, string>();
  for (const [position, section] of seed.sections.entries()) {
    const created = await db.menuSection.create({
      data: { restaurantId: restaurant.id, name: section.name, position },
    });
    sectionIds.set(section.name, created.id);
  }

  const componentIds = new Map<string, string>();
  for (const section of seed.sections) {
    for (const [position, item] of (section.items ?? []).entries()) {
      const created = await db.menuComponent.create({
        data: {
          restaurantId: restaurant.id,
          sectionId: lookup(sectionIds, section.name),
          type: 'ITEM',
          name: item.name,
          description: item.description ?? '',
          price: item.price,
          weightGrams: item.weightGrams,
          photo: item.photo,
          position,
        },
      });
      componentIds.set(item.name, created.id);
    }
  }

  for (const section of seed.sections) {
    const firstComboPosition = section.items?.length ?? 0;
    for (const [index, combo] of (section.combos ?? []).entries()) {
      const created = await db.menuComponent.create({
        data: {
          restaurantId: restaurant.id,
          sectionId: lookup(sectionIds, section.name),
          type: 'COMBO',
          name: combo.name,
          description: combo.description ?? '',
          discountPercent: combo.discountPercent,
          photo: combo.photo,
          position: firstComboPosition + index,
          parts: {
            create: combo.parts.map(([name, quantity]) => ({
              componentId: lookup(componentIds, name),
              qty: quantity,
            })),
          },
        },
      });
      componentIds.set(combo.name, created.id);
    }
  }
}

async function addMissingPhotos(
  db: Prisma.TransactionClient,
  restaurantId: string,
  seed: RestaurantSeed,
): Promise<void> {
  await db.restaurant.updateMany({
    where: { id: restaurantId, photo: null },
    data: { photo: seed.photo },
  });
  const dishes = seed.sections.flatMap((section) => [
    ...(section.items ?? []),
    ...(section.combos ?? []),
  ]);
  for (const { name, photo } of dishes) {
    await db.menuComponent.updateMany({
      where: { restaurantId, name, photo: null },
      data: { photo },
    });
  }
}

async function seedRestaurant(
  db: Prisma.TransactionClient,
  seed: RestaurantSeed,
  cuisineIds: Map<string, string>,
): Promise<'added' | 'kept'> {
  const existing = await db.restaurant.findFirst({
    where: { name: seed.name },
  });
  if (existing) {
    await addMissingPhotos(db, existing.id, seed);
    return 'kept';
  }
  await addRestaurant(db, seed, cuisineIds);
  return 'added';
}

async function seedAdmin(): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log(
      'Skipped the admin: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD',
    );
    return;
  }
  const passwordHash = await new ScryptPasswordHasher().hash(password);
  await prisma.user.upsert({
    where: { email },
    update: { passwordHash, role: 'ADMIN' },
    create: { email, name: 'Admin', role: 'ADMIN', passwordHash },
  });
  console.log(`Seeded the admin ${email}`);
}

try {
  const cuisineIds = await seedCuisines();
  let added = 0;
  for (const restaurant of restaurants) {
    const outcome = await prisma.$transaction((db) =>
      seedRestaurant(db, restaurant, cuisineIds),
    );
    added += outcome === 'added' ? 1 : 0;
  }
  console.log(
    `Added ${added} restaurants, kept ${restaurants.length - added} as they were`,
  );
  await seedAdmin();
} finally {
  await prisma.$disconnect();
}
