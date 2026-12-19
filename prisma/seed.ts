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

async function clearCatalog(): Promise<void> {
  await prisma.$transaction([
    prisma.comboComponent.deleteMany(),
    prisma.menuComponent.deleteMany(),
    prisma.menuSection.deleteMany(),
    prisma.restaurantCuisine.deleteMany(),
    prisma.restaurant.deleteMany(),
    prisma.cuisine.deleteMany(),
  ]);
}

async function seedCuisines(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const cuisine of cuisines) {
    const created = await prisma.cuisine.create({ data: cuisine });
    ids.set(cuisine.slug, created.id);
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

async function seedRestaurant(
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
  await clearCatalog();
  const cuisineIds = await seedCuisines();
  for (const restaurant of restaurants) {
    await prisma.$transaction((db) =>
      seedRestaurant(db, restaurant, cuisineIds),
    );
  }
  console.log(`Seeded ${restaurants.length} restaurants`);
  await seedAdmin();
} finally {
  await prisma.$disconnect();
}
