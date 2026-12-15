import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { type Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import { ScryptPasswordHasher } from '../src/identity/infrastructure/scrypt-password-hasher.js';

interface ItemSeed {
  name: string;
  price: string;
  description?: string;
}

interface ComboSeed {
  name: string;
  discountPercent: number;
  parts: [name: string, quantity: number][];
  description?: string;
}

interface SectionSeed {
  name: string;
  items?: ItemSeed[];
  combos?: ComboSeed[];
}

interface RestaurantSeed {
  name: string;
  description: string;
  address: string;
  lat: number;
  lng: number;
  priceLevel: number;
  minOrder: string;
  deliveryRadiusKm: string;
  avgPrepMinutes: number;
  cuisines: string[];
  sections: SectionSeed[];
}

const cuisines = [
  { name: 'Burgers', slug: 'burgers' },
  { name: 'Pizza', slug: 'pizza' },
  { name: 'Italian', slug: 'italian' },
  { name: 'Ukrainian', slug: 'ukrainian' },
  { name: 'Sushi', slug: 'sushi' },
  { name: 'Japanese', slug: 'japanese' },
  { name: 'Healthy', slug: 'healthy' },
  { name: 'Coffee & Desserts', slug: 'coffee-desserts' },
];

const restaurants: RestaurantSeed[] = [
  {
    name: 'Rynok Burgers',
    description: 'Smash burgers and crispy fries right on Rynok Square.',
    address: 'Rynok Square 14, Lviv',
    lat: 49.8418,
    lng: 24.0318,
    priceLevel: 2,
    minOrder: '200.00',
    deliveryRadiusKm: '4.00',
    avgPrepMinutes: 20,
    cuisines: ['burgers'],
    sections: [
      {
        name: 'Burgers',
        items: [
          { name: 'Classic Burger', price: '210.00' },
          { name: 'Cheeseburger', price: '235.00' },
          { name: 'Chicken Burger', price: '220.00' },
        ],
      },
      {
        name: 'Sides',
        items: [
          { name: 'Fries', price: '85.00' },
          { name: 'Onion Rings', price: '95.00' },
        ],
      },
      {
        name: 'Drinks',
        items: [
          { name: 'Lemonade', price: '65.00' },
          { name: 'Cola', price: '55.00' },
        ],
      },
      {
        name: 'Combos',
        combos: [
          {
            name: 'Classic Combo',
            description: 'Classic Burger, Fries and Cola.',
            discountPercent: 10,
            parts: [
              ['Classic Burger', 1],
              ['Fries', 1],
              ['Cola', 1],
            ],
          },
          {
            name: 'Duo Combo',
            description: 'Two Cheeseburgers, two Fries and two Lemonades.',
            discountPercent: 15,
            parts: [
              ['Cheeseburger', 2],
              ['Fries', 2],
              ['Lemonade', 2],
            ],
          },
          {
            name: 'Family Box',
            description: 'Two Classic Combos and two Onion Rings.',
            discountPercent: 5,
            parts: [
              ['Classic Combo', 2],
              ['Onion Rings', 2],
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Opera Pizza',
    description:
      'Neapolitan pizza from a wood-fired oven near the Opera House.',
    address: 'Svobody Avenue 28, Lviv',
    lat: 49.8433,
    lng: 24.0263,
    priceLevel: 2,
    minOrder: '250.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 25,
    cuisines: ['pizza', 'italian'],
    sections: [
      {
        name: 'Pizza',
        items: [
          { name: 'Margherita', price: '245.00' },
          { name: 'Pepperoni', price: '285.00' },
          { name: 'Four Cheese', price: '310.00' },
        ],
      },
      {
        name: 'Salads',
        items: [{ name: 'Caesar Salad', price: '190.00' }],
      },
      {
        name: 'Drinks',
        items: [{ name: 'Lemonade', price: '65.00' }],
      },
      {
        name: 'Combos',
        combos: [
          {
            name: 'Pizza Night',
            description: 'Margherita, Pepperoni and two Lemonades.',
            discountPercent: 12,
            parts: [
              ['Margherita', 1],
              ['Pepperoni', 1],
              ['Lemonade', 2],
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Varenyky Hall',
    description: 'Home-style Ukrainian dishes made from scratch every morning.',
    address: 'Lesi Ukrainky Street 9, Lviv',
    lat: 49.8425,
    lng: 24.0335,
    priceLevel: 1,
    minOrder: '150.00',
    deliveryRadiusKm: '4.00',
    avgPrepMinutes: 20,
    cuisines: ['ukrainian'],
    sections: [
      {
        name: 'Mains',
        items: [
          { name: 'Varenyky with Potato', price: '145.00' },
          { name: 'Varenyky with Cherry', price: '165.00' },
          { name: 'Holubtsi', price: '175.00' },
        ],
      },
      {
        name: 'Soups',
        items: [{ name: 'Borscht', price: '155.00' }],
      },
      {
        name: 'Drinks',
        items: [{ name: 'Uzvar', price: '45.00' }],
      },
      {
        name: 'Combos',
        combos: [
          {
            name: 'Ukrainian Lunch',
            description: 'Borscht, Varenyky with Potato and Uzvar.',
            discountPercent: 10,
            parts: [
              ['Borscht', 1],
              ['Varenyky with Potato', 1],
              ['Uzvar', 1],
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Sakura Roll',
    description: 'Rolls, nigiri and miso soup prepared to order.',
    address: 'Doroshenka Street 20, Lviv',
    lat: 49.8402,
    lng: 24.0224,
    priceLevel: 3,
    minOrder: '400.00',
    deliveryRadiusKm: '6.00',
    avgPrepMinutes: 35,
    cuisines: ['sushi', 'japanese'],
    sections: [
      {
        name: 'Rolls',
        items: [
          { name: 'Philadelphia Roll', price: '365.00' },
          { name: 'California Roll', price: '325.00' },
          {
            name: 'Salmon Nigiri',
            price: '145.00',
            description: 'Two pieces.',
          },
        ],
      },
      {
        name: 'Soups and Drinks',
        items: [
          { name: 'Miso Soup', price: '110.00' },
          { name: 'Green Tea', price: '60.00' },
        ],
      },
      {
        name: 'Sets',
        combos: [
          {
            name: 'Set for Two',
            description:
              'Philadelphia and California rolls with two Miso Soups.',
            discountPercent: 10,
            parts: [
              ['Philadelphia Roll', 1],
              ['California Roll', 1],
              ['Miso Soup', 2],
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Green Bowl',
    description: 'Bowls, wraps and smoothies for a light lunch.',
    address: 'Kopernyka Street 3, Lviv',
    lat: 49.8386,
    lng: 24.0271,
    priceLevel: 2,
    minOrder: '180.00',
    deliveryRadiusKm: '3.50',
    avgPrepMinutes: 15,
    cuisines: ['healthy'],
    sections: [
      {
        name: 'Bowls and Wraps',
        items: [
          { name: 'Quinoa Bowl', price: '215.00' },
          { name: 'Falafel Wrap', price: '175.00' },
        ],
      },
      {
        name: 'Smoothies',
        items: [{ name: 'Berry Smoothie', price: '110.00' }],
      },
    ],
  },
  {
    name: 'Old Town Coffee',
    description: 'Specialty coffee and fresh pastries in the old town.',
    address: 'Virmenska Street 7, Lviv',
    lat: 49.8434,
    lng: 24.0307,
    priceLevel: 1,
    minOrder: '100.00',
    deliveryRadiusKm: '2.50',
    avgPrepMinutes: 10,
    cuisines: ['coffee-desserts'],
    sections: [
      {
        name: 'Coffee',
        items: [
          { name: 'Cappuccino', price: '75.00' },
          { name: 'Flat White', price: '85.00' },
        ],
      },
      {
        name: 'Pastries',
        items: [
          { name: 'Croissant', price: '70.00' },
          { name: 'Cheesecake', price: '120.00' },
        ],
      },
      {
        name: 'Breakfast',
        combos: [
          {
            name: 'Morning Combo',
            description: 'Cappuccino and a Croissant.',
            discountPercent: 15,
            parts: [
              ['Cappuccino', 1],
              ['Croissant', 1],
            ],
          },
        ],
      },
    ],
  },
];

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
