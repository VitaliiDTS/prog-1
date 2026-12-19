export interface ItemSeed {
  name: string;
  price: string;
  weightGrams?: number;
  description?: string;
}

export interface ComboSeed {
  name: string;
  discountPercent: number;
  parts: [name: string, quantity: number][];
  description?: string;
}

export interface SectionSeed {
  name: string;
  items?: ItemSeed[];
  combos?: ComboSeed[];
}

export interface RestaurantSeed {
  name: string;
  description: string;
  address: string;
  lat: number;
  lng: number;
  priceLevel: number;
  minOrder: string;
  deliveryRadiusKm: string;
  avgPrepMinutes: number;
  opensAt: string;
  closesAt: string;
  cuisines: string[];
  sections: SectionSeed[];
}

export const cuisines = [
  { name: 'American', slug: 'american' },
  { name: 'Asian', slug: 'asian' },
  { name: 'Bakery', slug: 'bakery' },
  { name: 'Breakfast', slug: 'breakfast' },
  { name: 'Burgers', slug: 'burgers' },
  { name: 'Chocolate', slug: 'chocolate' },
  { name: 'Coffee', slug: 'coffee' },
  { name: 'Desserts', slug: 'desserts' },
  { name: 'Grill', slug: 'grill' },
  { name: 'Healthy', slug: 'healthy' },
  { name: 'Italian', slug: 'italian' },
  { name: 'Japanese', slug: 'japanese' },
  { name: 'Pizza', slug: 'pizza' },
  { name: 'Sushi', slug: 'sushi' },
  { name: 'Ukrainian', slug: 'ukrainian' },
];

export const restaurants: RestaurantSeed[] = [
  {
    name: 'Lviv Croissants',
    description:
      'Sweet and savoury croissants and coffee from the Lviv bakery chain.',
    address: 'Rynok Square 42, Lviv',
    lat: 49.8418,
    lng: 24.0326,
    priceLevel: 1,
    minOrder: '150.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 10,
    opensAt: '08:00',
    closesAt: '21:00',
    cuisines: ['bakery', 'coffee'],
    sections: [
      {
        name: 'Sandwich croissants',
        items: [
          {
            name: 'Croissant with jamón, mozzarella and sun-dried tomatoes',
            price: '254.00',
            weightGrams: 154,
            description:
              'Butter croissant, jamón, mozzarella, arugula, sun-dried tomatoes, pesto, balsamic cream and pistachios',
          },
          {
            name: 'Italian-style turkey croissant',
            price: '274.00',
            weightGrams: 224,
            description:
              'Whole-grain croissant, turkey, arugula, iceberg lettuce, sun-dried tomatoes, capers, parmesan and pesto',
          },
        ],
      },
      {
        name: 'Sweet croissants',
        items: [
          {
            name: 'Drunken cherry croissant',
            price: '164.00',
            weightGrams: 167,
            description:
              'Croissant, drunken cherry jam, mascarpone cream, cocoa and powdered sugar',
          },
          {
            name: 'Raspberry delight croissant',
            price: '152.00',
            weightGrams: 186,
            description:
              'Croissant, yoghurt cream, raspberry jam, mint and powdered sugar',
          },
          {
            name: 'Chocolate and banana croissant',
            price: '146.00',
            weightGrams: 166,
            description: 'Croissant, chocolate, banana and powdered sugar',
          },
          { name: 'Chocolate croissant', price: '129.00', weightGrams: 116 },
          {
            name: 'Apple strudel croissant',
            price: '214.00',
            weightGrams: 155,
            description:
              'Butter croissant, custard, apples, raisins and cinnamon',
          },
          {
            name: 'Dubai chocolate croissant',
            price: '247.00',
            weightGrams: 136,
          },
        ],
      },
      {
        name: 'Salads',
        items: [
          {
            name: 'Salmon and avocado salad',
            price: '323.00',
            weightGrams: 186,
          },
        ],
      },
    ],
  },
  {
    name: 'Puzata Khata',
    description:
      'Ukrainian home-style cooking from the chain that has served it since 2003.',
    address: 'Shevchenka Avenue 10, Lviv',
    lat: 49.8394,
    lng: 24.0291,
    priceLevel: 1,
    minOrder: '150.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 15,
    opensAt: '08:00',
    closesAt: '22:00',
    cuisines: ['ukrainian'],
    sections: [
      {
        name: 'Soups',
        items: [
          {
            name: 'Homestyle borscht with meat',
            price: '125.00',
            weightGrams: 390,
          },
          {
            name: 'Chicken broth with a quail egg',
            price: '136.00',
            weightGrams: 360,
          },
        ],
      },
      {
        name: 'Mains',
        items: [
          { name: 'Grilled chicken steak', price: '144.00', weightGrams: 90 },
          {
            name: 'Chicken patty baked with cheese',
            price: '149.00',
            weightGrams: 180,
          },
          { name: 'Steamed turkey patty', price: '111.00', weightGrams: 90 },
        ],
      },
      {
        name: 'Pancakes',
        items: [
          {
            name: 'Syrnyk with cornel and cranberry',
            price: '154.00',
            weightGrams: 175,
          },
          {
            name: 'Nalysnyky with blueberries and ice-cream cream',
            price: '118.00',
            weightGrams: 175,
          },
        ],
      },
      {
        name: 'Salads',
        items: [
          {
            name: 'Fresh salad with salmon',
            price: '246.00',
            weightGrams: 216,
          },
          { name: 'Greek salad', price: '230.00', weightGrams: 250 },
          {
            name: 'Feta, beetroot and spinach salad',
            price: '141.00',
            weightGrams: 200,
          },
        ],
      },
      {
        name: 'Desserts and drinks',
        items: [
          { name: 'Chocolatier cake', price: '166.00', weightGrams: 125 },
          { name: 'Uzvar, 500 ml', price: '90.00' },
        ],
      },
      {
        name: 'Leleka sets',
        combos: [
          {
            name: 'Lunch for two',
            discountPercent: 10,
            parts: [
              ['Homestyle borscht with meat', 2],
              ['Grilled chicken steak', 2],
              ['Uzvar, 500 ml', 2],
            ],
            description: 'Two borschts, two chicken steaks and two uzvars',
          },
          {
            name: 'Family dinner',
            discountPercent: 5,
            parts: [
              ['Lunch for two', 2],
              ['Nalysnyky with blueberries and ice-cream cream', 2],
            ],
            description: 'Two lunches for two and nalysnyky for dessert',
          },
        ],
      },
    ],
  },
  {
    name: 'Lviv Handmade Chocolate',
    description: 'Handmade chocolate, sweets and cakes from Serbska Street.',
    address: 'Serbska Street 3, Lviv',
    lat: 49.8407,
    lng: 24.0334,
    priceLevel: 2,
    minOrder: '150.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 10,
    opensAt: '10:00',
    closesAt: '21:00',
    cuisines: ['chocolate', 'desserts'],
    sections: [
      {
        name: 'Cakes',
        items: [
          {
            name: 'Brownie',
            price: '219.00',
            description: 'Moist chocolate sponge with almonds',
          },
          { name: 'Pecan tart', price: '198.00' },
          { name: 'Pistachio and raspberry cake', price: '189.00' },
          { name: 'Napoleon', price: '179.00' },
        ],
      },
      {
        name: 'Chocolate',
        items: [
          {
            name: 'Dark chocolate with cherry',
            price: '219.00',
            weightGrams: 80,
          },
          {
            name: 'Dark chocolate with chili pepper',
            price: '219.00',
            weightGrams: 80,
          },
          { name: 'Dubai chocolate bar', price: '180.00' },
          { name: 'Milk hot chocolate on a stick', price: '75.00' },
        ],
      },
    ],
  },
  {
    name: 'Magic Bowls',
    description: 'Bowls, Tom Yum and other soups, salads and desserts.',
    address: 'Kryva Lypa Passage 9, Lviv',
    lat: 49.8424,
    lng: 24.0276,
    priceLevel: 2,
    minOrder: '200.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 15,
    opensAt: '09:00',
    closesAt: '21:00',
    cuisines: ['healthy', 'asian'],
    sections: [
      {
        name: 'Bowls',
        items: [
          {
            name: 'Chicken and vegetable bowl',
            price: '226.00',
            weightGrams: 510,
            description:
              'Side of your choice, chicken, cucumber, tomato, feta, olives, pickled onion, lime, arugula and a sauce of your choice',
          },
          {
            name: 'Chicken and mozzarella bowl',
            price: '226.00',
            weightGrams: 430,
          },
          { name: 'Beef and tomato bowl', price: '289.00', weightGrams: 490 },
          {
            name: 'Baked salmon and kimchi bowl',
            price: '359.00',
            weightGrams: 460,
          },
          {
            name: 'Bacon, chicken and parmesan bowl',
            price: '219.00',
            description:
              'Spaghetti, sous-vide chicken, cherry tomatoes, fried bacon, parmesan, arugula and a sauce of your choice',
          },
        ],
      },
      {
        name: 'Soups',
        items: [
          {
            name: 'Tom Yum with shrimp',
            price: '344.00',
            weightGrams: 530,
            description:
              'Tom Yum broth with coconut milk, four shrimp, cherry tomatoes, mushrooms, sesame and coriander, served with rice',
          },
          {
            name: 'Tom Yum with salmon',
            price: '347.00',
            weightGrams: 560,
            description:
              'Tom Yum broth with coconut milk, lightly salted salmon, cherry tomatoes, mushrooms, sesame and coriander, served with rice',
          },
          {
            name: 'Tom Yum with chicken',
            price: '294.00',
            weightGrams: 560,
            description:
              'Tom Yum broth with coconut milk, sous-vide chicken, cherry tomatoes, mushrooms, sesame and coriander, served with rice',
          },
        ],
      },
    ],
  },
  {
    name: 'SHOco',
    description:
      'Bakery and pastry shop with breakfasts, éclairs, macarons and fresh pastries.',
    address: 'Kurbasa Street 3, Lviv',
    lat: 49.8409,
    lng: 24.0262,
    priceLevel: 3,
    minOrder: '150.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 15,
    opensAt: '08:00',
    closesAt: '21:00',
    cuisines: ['breakfast', 'desserts'],
    sections: [
      {
        name: 'Breakfasts',
        items: [
          {
            name: 'Scrambled eggs with fresh truffle and spinach',
            price: '845.00',
            weightGrams: 150,
            description:
              'Three-egg scramble, truffle salsa, parmesan, fresh truffle, fresh spinach and microgreens',
          },
        ],
      },
      {
        name: 'Pastries',
        items: [
          { name: 'Classic croissant', price: '130.00', weightGrams: 70 },
          { name: 'Apple croissant', price: '225.00', weightGrams: 115 },
        ],
      },
      {
        name: 'Éclairs',
        items: [
          { name: 'Vanilla éclair', price: '205.00', weightGrams: 60 },
          {
            name: 'Pistachio and raspberry éclair',
            price: '220.00',
            weightGrams: 60,
          },
          { name: 'Mango éclair', price: '200.00', weightGrams: 70 },
        ],
      },
      {
        name: 'Macarons',
        items: [
          { name: 'Chocolate macaron', price: '110.00', weightGrams: 25 },
          {
            name: 'Pistachio and raspberry macaron',
            price: '110.00',
            weightGrams: 25,
          },
          {
            name: 'Mango and passion fruit macaron',
            price: '110.00',
            weightGrams: 25,
          },
        ],
      },
      {
        name: 'Desserts',
        items: [
          {
            name: 'Napoleon',
            price: '300.00',
            weightGrams: 120,
            description:
              'Caramelised puff pastry with custard and Madagascar vanilla',
          },
          {
            name: 'Peach cheesecake',
            price: '300.00',
            weightGrams: 130,
            description:
              'Classic cheesecake with peach, zest and chocolate glaze',
          },
        ],
      },
    ],
  },
  {
    name: 'LA Piec',
    description: 'Wood-fired pizza, pasta, salads and desserts.',
    address: 'Sichovykh Striltsiv Street 10, Lviv',
    lat: 49.8395,
    lng: 24.0247,
    priceLevel: 2,
    minOrder: '200.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 20,
    opensAt: '10:00',
    closesAt: '23:00',
    cuisines: ['pizza', 'italian'],
    sections: [
      {
        name: 'Pizza, 30 cm',
        items: [
          {
            name: 'Caesario',
            price: '418.00',
            description:
              'Béchamel, mozzarella, lettuce, chicken, quail eggs, cherry tomatoes, Caesar sauce and parmesan',
          },
          {
            name: 'Ameli',
            price: '418.00',
            description:
              'Béchamel, mozzarella, parmesan, bacon, tomato, spinach, quail eggs and Caesar sauce',
          },
          {
            name: 'Francesca',
            price: '418.00',
            description:
              'Béchamel, mozzarella, salmon, feta, tomatoes, arugula, pesto and parmesan',
          },
          {
            name: 'LA Piec',
            price: '385.00',
            description:
              'Tomato sauce, mozzarella, ham, Bavarian sausages, salami and prosciutto',
          },
          {
            name: 'Vulcanella',
            price: '385.00',
            description:
              'Tomato sauce, mozzarella, gouda, pepperoni, jalapeño and sriracha',
          },
          {
            name: 'Picante',
            price: '385.00',
            description:
              'Tomato sauce, mozzarella, gouda, chicken, pepperoni, bell pepper and jalapeño',
          },
          {
            name: 'Fiona',
            price: '385.00',
            description: 'Béchamel, mozzarella, feta, salmon and arugula',
          },
        ],
      },
      {
        name: 'Desserts',
        items: [
          {
            name: 'Oreshki with condensed milk',
            price: '242.00',
            weightGrams: 180,
          },
          { name: 'Snickers ice cream', price: '220.00', weightGrams: 230 },
        ],
      },
    ],
  },
  {
    name: 'Epic Cheeseburger Cafe',
    description:
      'Gourmet cheeseburgers with potato dips, and American desserts.',
    address: 'Halytska Street 15, Lviv',
    lat: 49.8399,
    lng: 24.0313,
    priceLevel: 3,
    minOrder: '250.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 20,
    opensAt: '11:00',
    closesAt: '22:00',
    cuisines: ['burgers', 'american'],
    sections: [
      {
        name: 'Cheeseburgers',
        items: [
          { name: 'Epic Cheeseburger V-1.0', price: '525.00' },
          {
            name: 'Epic Cheeseburger V-2.0',
            price: '725.00',
            description:
              'Epic bun, beef patty, pickles, aioli, cheddar, bacon jam and raclette, served with potato dips',
          },
          {
            name: 'Main Hero Burger',
            price: '820.00',
            description:
              'Epic bun, beef, aioli, crispy onion, cheese sauce, bacon and bacon powder',
          },
          { name: 'Double Trouble', price: '525.00' },
          { name: 'BLT Burger', price: '465.00' },
          { name: 'Mozzarella Burger', price: '485.00' },
          { name: 'Epic Chicken Cheeseburger', price: '485.00' },
          { name: 'Shrimp Burger', price: '585.00' },
          { name: 'Beef Ribs Burger', price: '1050.00' },
        ],
      },
    ],
  },
  {
    name: 'Sushiya',
    description: 'Rolls, sushi, soups and desserts.',
    address: 'Pid Dubom Street 7B, Forum Lviv, Lviv',
    lat: 49.8493,
    lng: 24.0222,
    priceLevel: 3,
    minOrder: '500.00',
    deliveryRadiusKm: '6.00',
    avgPrepMinutes: 25,
    opensAt: '12:00',
    closesAt: '21:00',
    cuisines: ['sushi', 'japanese'],
    sections: [
      {
        name: 'Rolls',
        items: [
          {
            name: 'Golden Dragon roll',
            price: '549.00',
            description:
              'Rice, eel, tamago omelette, cucumber, nori, crispy onion and unagi sauce',
          },
          { name: 'Philadelphia De Luxe with eel', price: '505.00' },
          {
            name: 'Red Dragon roll',
            price: '499.00',
            description:
              'Rice, fresh salmon, eel, tamago, cucumber and mayonnaise',
          },
          {
            name: 'Philadelphia De Luxe with shrimp and eel',
            price: '469.00',
          },
          { name: 'Adventure roll', price: '459.00' },
          {
            name: 'Double Fish roll',
            price: '429.00',
            description: 'Fresh salmon and cream cheese wrapped in nori',
          },
        ],
      },
      {
        name: 'Sushi',
        items: [
          { name: 'Salmon sushi', price: '75.00' },
          { name: 'Eel sushi', price: '119.00' },
        ],
      },
      {
        name: 'Soups and desserts',
        items: [
          { name: 'Tom Yum with seafood', price: '375.00' },
          { name: 'Miso soup with chicken', price: '199.00' },
          { name: 'Strawberry cheesecake', price: '195.00' },
          { name: 'Matcha cake with cherry coulis', price: '185.00' },
        ],
      },
      {
        name: 'Leleka sets',
        combos: [
          {
            name: 'Two dragons',
            discountPercent: 10,
            parts: [
              ['Golden Dragon roll', 1],
              ['Red Dragon roll', 1],
            ],
            description: 'Golden Dragon and Red Dragon rolls together',
          },
        ],
      },
    ],
  },
  {
    name: 'Rebernya pid Arsenalom',
    description:
      'Pork ribs over an open fire, eaten with your hands, from the !FEST restaurant group.',
    address: 'Pidvalna Street 5, Lviv',
    lat: 49.8417,
    lng: 24.035,
    priceLevel: 3,
    minOrder: '300.00',
    deliveryRadiusKm: '6.00',
    avgPrepMinutes: 30,
    opensAt: '12:00',
    closesAt: '21:30',
    cuisines: ['grill', 'ukrainian'],
    sections: [
      {
        name: 'Ribs and grill',
        items: [
          {
            name: 'Ribs over the fire',
            price: '399.00',
            weightGrams: 450,
            description: 'Marinated pork rib strips',
          },
          { name: 'Pile of food', price: '1980.00', weightGrams: 3000 },
          {
            name: 'Chicken with spiced butter and habanero sauce',
            price: '358.00',
          },
          { name: 'Beef entrecôte', price: '620.00', weightGrams: 350 },
          { name: 'Grilled mackerel', price: '540.00', weightGrams: 300 },
          { name: 'Grilled dorado', price: '520.00', weightGrams: 320 },
        ],
      },
      {
        name: 'With the ribs',
        items: [
          { name: 'Marinated bryndza', price: '288.00', weightGrams: 220 },
          {
            name: 'Baked pepper with cream cheese',
            price: '258.00',
            weightGrams: 180,
          },
          { name: 'Asian broth', price: '148.00', weightGrams: 250 },
          { name: 'Mango and passion fruit cheesecake', price: '236.00' },
        ],
      },
    ],
  },
];
