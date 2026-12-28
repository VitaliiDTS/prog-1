export interface ItemSeed {
  name: string;
  price: string;
  photo?: string;
  weightGrams?: number;
  description?: string;
}

export interface ComboSeed {
  name: string;
  discountPercent: number;
  parts: [name: string, quantity: number][];
  description?: string;
  photo?: string;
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
  photo?: string;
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
  { name: 'Georgian', slug: 'georgian' },
  { name: 'Grill', slug: 'grill' },
  { name: 'Healthy', slug: 'healthy' },
  { name: 'Italian', slug: 'italian' },
  { name: 'Japanese', slug: 'japanese' },
  { name: 'Kebab', slug: 'kebab' },
  { name: 'Middle Eastern', slug: 'middle-eastern' },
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
    photo: 'croissant',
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
            photo: 'croissant-sandwich',
          },
          {
            name: 'Italian-style turkey croissant',
            price: '274.00',
            weightGrams: 224,
            description:
              'Whole-grain croissant, turkey, arugula, iceberg lettuce, sun-dried tomatoes, capers, parmesan and pesto',
            photo: 'croissant-sandwich',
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
            photo: 'croissant',
          },
          {
            name: 'Raspberry delight croissant',
            price: '152.00',
            weightGrams: 186,
            description:
              'Croissant, yoghurt cream, raspberry jam, mint and powdered sugar',
            photo: 'croissant',
          },
          {
            name: 'Chocolate and banana croissant',
            price: '146.00',
            weightGrams: 166,
            description: 'Croissant, chocolate, banana and powdered sugar',
            photo: 'croissant-chocolate',
          },
          {
            name: 'Chocolate croissant',
            price: '129.00',
            weightGrams: 116,
            photo: 'croissant-chocolate',
          },
          {
            name: 'Apple strudel croissant',
            price: '214.00',
            weightGrams: 155,
            description:
              'Butter croissant, custard, apples, raisins and cinnamon',
            photo: 'croissant',
          },
          {
            name: 'Dubai chocolate croissant',
            price: '247.00',
            weightGrams: 136,
            photo: 'croissant-chocolate',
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
            photo: 'salmon-salad',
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
    photo: 'borscht',
    sections: [
      {
        name: 'Soups',
        items: [
          {
            name: 'Homestyle borscht with meat',
            price: '125.00',
            weightGrams: 390,
            photo: 'borscht',
          },
          {
            name: 'Chicken broth with a quail egg',
            price: '136.00',
            weightGrams: 360,
            photo: 'chicken-soup',
          },
        ],
      },
      {
        name: 'Mains',
        items: [
          {
            name: 'Grilled chicken steak',
            price: '144.00',
            weightGrams: 90,
            photo: 'grilled-chicken',
          },
          {
            name: 'Chicken patty baked with cheese',
            price: '149.00',
            weightGrams: 180,
            photo: 'cutlets',
          },
          {
            name: 'Steamed turkey patty',
            price: '111.00',
            weightGrams: 90,
            photo: 'cutlets',
          },
        ],
      },
      {
        name: 'Pancakes',
        items: [
          {
            name: 'Syrnyk with cornel and cranberry',
            price: '154.00',
            weightGrams: 175,
            photo: 'syrnyky',
          },
          {
            name: 'Nalysnyky with blueberries and ice-cream cream',
            price: '118.00',
            weightGrams: 175,
            photo: 'crepes-berries',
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
            photo: 'salmon-salad',
          },
          {
            name: 'Greek salad',
            price: '230.00',
            weightGrams: 250,
            photo: 'greek-salad',
          },
          {
            name: 'Feta, beetroot and spinach salad',
            price: '141.00',
            weightGrams: 200,
            photo: 'beet-salad',
          },
        ],
      },
      {
        name: 'Desserts and drinks',
        items: [
          {
            name: 'Chocolatier cake',
            price: '166.00',
            weightGrams: 125,
            photo: 'chocolate-cake',
          },
          {
            name: 'Uzvar, 500 ml',
            price: '90.00',
            photo: 'berry-drink',
          },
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
            photo: 'borscht',
          },
          {
            name: 'Family dinner',
            discountPercent: 5,
            parts: [
              ['Lunch for two', 2],
              ['Nalysnyky with blueberries and ice-cream cream', 2],
            ],
            description: 'Two lunches for two and nalysnyky for dessert',
            photo: 'borscht',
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
    photo: 'dark-chocolate',
    sections: [
      {
        name: 'Cakes',
        items: [
          {
            name: 'Brownie',
            price: '219.00',
            description: 'Moist chocolate sponge with almonds',
            photo: 'brownie',
          },
          {
            name: 'Pecan tart',
            price: '198.00',
            photo: 'pecan-pie',
          },
          {
            name: 'Pistachio and raspberry cake',
            price: '189.00',
            photo: 'raspberry-cake',
          },
          {
            name: 'Napoleon',
            price: '179.00',
            photo: 'napoleon',
          },
        ],
      },
      {
        name: 'Chocolate',
        items: [
          {
            name: 'Dark chocolate with cherry',
            price: '219.00',
            weightGrams: 80,
            photo: 'dark-chocolate',
          },
          {
            name: 'Dark chocolate with chili pepper',
            price: '219.00',
            weightGrams: 80,
            photo: 'dark-chocolate',
          },
          {
            name: 'Dubai chocolate bar',
            price: '180.00',
            photo: 'pistachio-chocolate',
          },
          {
            name: 'Milk hot chocolate on a stick',
            price: '75.00',
            photo: 'hot-chocolate',
          },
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
    photo: 'poke-bowl',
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
            photo: 'chicken-bowl',
          },
          {
            name: 'Chicken and mozzarella bowl',
            price: '226.00',
            weightGrams: 430,
            photo: 'chicken-bowl',
          },
          {
            name: 'Beef and tomato bowl',
            price: '289.00',
            weightGrams: 490,
            photo: 'beef-bowl',
          },
          {
            name: 'Baked salmon and kimchi bowl',
            price: '359.00',
            weightGrams: 460,
            photo: 'poke-bowl',
          },
          {
            name: 'Bacon, chicken and parmesan bowl',
            price: '219.00',
            description:
              'Spaghetti, sous-vide chicken, cherry tomatoes, fried bacon, parmesan, arugula and a sauce of your choice',
            photo: 'carbonara',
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
            photo: 'tom-yum',
          },
          {
            name: 'Tom Yum with salmon',
            price: '347.00',
            weightGrams: 560,
            description:
              'Tom Yum broth with coconut milk, lightly salted salmon, cherry tomatoes, mushrooms, sesame and coriander, served with rice',
            photo: 'tom-yum',
          },
          {
            name: 'Tom Yum with chicken',
            price: '294.00',
            weightGrams: 560,
            description:
              'Tom Yum broth with coconut milk, sous-vide chicken, cherry tomatoes, mushrooms, sesame and coriander, served with rice',
            photo: 'tom-yum',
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
    photo: 'macarons',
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
            photo: 'scrambled-eggs',
          },
        ],
      },
      {
        name: 'Pastries',
        items: [
          {
            name: 'Classic croissant',
            price: '130.00',
            weightGrams: 70,
            photo: 'croissant',
          },
          {
            name: 'Apple croissant',
            price: '225.00',
            weightGrams: 115,
            photo: 'croissant',
          },
        ],
      },
      {
        name: 'Éclairs',
        items: [
          {
            name: 'Vanilla éclair',
            price: '205.00',
            weightGrams: 60,
            photo: 'eclair',
          },
          {
            name: 'Pistachio and raspberry éclair',
            price: '220.00',
            weightGrams: 60,
            photo: 'eclair',
          },
          {
            name: 'Mango éclair',
            price: '200.00',
            weightGrams: 70,
            photo: 'eclair',
          },
        ],
      },
      {
        name: 'Macarons',
        items: [
          {
            name: 'Chocolate macaron',
            price: '110.00',
            weightGrams: 25,
            photo: 'macarons',
          },
          {
            name: 'Pistachio and raspberry macaron',
            price: '110.00',
            weightGrams: 25,
            photo: 'macarons',
          },
          {
            name: 'Mango and passion fruit macaron',
            price: '110.00',
            weightGrams: 25,
            photo: 'macarons',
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
            photo: 'napoleon',
          },
          {
            name: 'Peach cheesecake',
            price: '300.00',
            weightGrams: 130,
            description:
              'Classic cheesecake with peach, zest and chocolate glaze',
            photo: 'cheesecake',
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
    photo: 'pizza-margherita',
    sections: [
      {
        name: 'Pizza, 30 cm',
        items: [
          {
            name: 'Caesario',
            price: '418.00',
            description:
              'Béchamel, mozzarella, lettuce, chicken, quail eggs, cherry tomatoes, Caesar sauce and parmesan',
            photo: 'pizza-white',
          },
          {
            name: 'Ameli',
            price: '418.00',
            description:
              'Béchamel, mozzarella, parmesan, bacon, tomato, spinach, quail eggs and Caesar sauce',
            photo: 'pizza-white',
          },
          {
            name: 'Francesca',
            price: '418.00',
            description:
              'Béchamel, mozzarella, salmon, feta, tomatoes, arugula, pesto and parmesan',
            photo: 'pizza-white',
          },
          {
            name: 'LA Piec',
            price: '385.00',
            description:
              'Tomato sauce, mozzarella, ham, Bavarian sausages, salami and prosciutto',
            photo: 'pizza-ham',
          },
          {
            name: 'Vulcanella',
            price: '385.00',
            description:
              'Tomato sauce, mozzarella, gouda, pepperoni, jalapeño and sriracha',
            photo: 'pizza-pepperoni',
          },
          {
            name: 'Picante',
            price: '385.00',
            description:
              'Tomato sauce, mozzarella, gouda, chicken, pepperoni, bell pepper and jalapeño',
            photo: 'pizza-pepperoni',
          },
          {
            name: 'Fiona',
            price: '385.00',
            description: 'Béchamel, mozzarella, feta, salmon and arugula',
            photo: 'pizza-margherita',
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
          {
            name: 'Snickers ice cream',
            price: '220.00',
            weightGrams: 230,
            photo: 'ice-cream',
          },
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
    photo: 'burger-fries',
    sections: [
      {
        name: 'Cheeseburgers',
        items: [
          {
            name: 'Epic Cheeseburger V-1.0',
            price: '525.00',
            photo: 'cheeseburger',
          },
          {
            name: 'Epic Cheeseburger V-2.0',
            price: '725.00',
            description:
              'Epic bun, beef patty, pickles, aioli, cheddar, bacon jam and raclette, served with potato dips',
            photo: 'burger-fries',
          },
          {
            name: 'Main Hero Burger',
            price: '820.00',
            description:
              'Epic bun, beef, aioli, crispy onion, cheese sauce, bacon and bacon powder',
            photo: 'bacon-burger',
          },
          {
            name: 'Double Trouble',
            price: '525.00',
            photo: 'cheeseburger',
          },
          {
            name: 'BLT Burger',
            price: '465.00',
            photo: 'bacon-burger',
          },
          {
            name: 'Mozzarella Burger',
            price: '485.00',
            photo: 'cheeseburger',
          },
          {
            name: 'Epic Chicken Cheeseburger',
            price: '485.00',
            photo: 'burger',
          },
          {
            name: 'Shrimp Burger',
            price: '585.00',
            photo: 'burger',
          },
          {
            name: 'Beef Ribs Burger',
            price: '1050.00',
            photo: 'cheeseburger',
          },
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
    photo: 'sushi-rolls',
    sections: [
      {
        name: 'Rolls',
        items: [
          {
            name: 'Golden Dragon roll',
            price: '549.00',
            description:
              'Rice, eel, tamago omelette, cucumber, nori, crispy onion and unagi sauce',
            photo: 'dragon-roll',
          },
          {
            name: 'Philadelphia De Luxe with eel',
            price: '505.00',
            photo: 'philadelphia-roll',
          },
          {
            name: 'Red Dragon roll',
            price: '499.00',
            description:
              'Rice, fresh salmon, eel, tamago, cucumber and mayonnaise',
            photo: 'dragon-roll',
          },
          {
            name: 'Philadelphia De Luxe with shrimp and eel',
            price: '469.00',
            photo: 'philadelphia-roll',
          },
          {
            name: 'Adventure roll',
            price: '459.00',
            photo: 'sushi-rolls',
          },
          {
            name: 'Double Fish roll',
            price: '429.00',
            description: 'Fresh salmon and cream cheese wrapped in nori',
            photo: 'sushi-rolls',
          },
        ],
      },
      {
        name: 'Sushi',
        items: [
          {
            name: 'Salmon sushi',
            price: '75.00',
            photo: 'salmon-nigiri',
          },
          {
            name: 'Eel sushi',
            price: '119.00',
            photo: 'eel-nigiri',
          },
        ],
      },
      {
        name: 'Soups and desserts',
        items: [
          {
            name: 'Tom Yum with seafood',
            price: '375.00',
            photo: 'tom-yum',
          },
          {
            name: 'Miso soup with chicken',
            price: '199.00',
            photo: 'miso-soup',
          },
          {
            name: 'Strawberry cheesecake',
            price: '195.00',
            photo: 'cheesecake',
          },
          {
            name: 'Matcha cake with cherry coulis',
            price: '185.00',
          },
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
            photo: 'dragon-roll',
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
    photo: 'bbq-ribs',
    sections: [
      {
        name: 'Ribs and grill',
        items: [
          {
            name: 'Ribs over the fire',
            price: '399.00',
            weightGrams: 450,
            description: 'Marinated pork rib strips',
            photo: 'bbq-ribs',
          },
          {
            name: 'Pile of food',
            price: '1980.00',
            weightGrams: 3000,
            photo: 'bbq-ribs',
          },
          {
            name: 'Chicken with spiced butter and habanero sauce',
            price: '358.00',
            photo: 'grilled-chicken',
          },
          {
            name: 'Beef entrecôte',
            price: '620.00',
            weightGrams: 350,
            photo: 'steak',
          },
          {
            name: 'Grilled mackerel',
            price: '540.00',
            weightGrams: 300,
            photo: 'grilled-fish',
          },
          {
            name: 'Grilled dorado',
            price: '520.00',
            weightGrams: 320,
            photo: 'grilled-fish',
          },
        ],
      },
      {
        name: 'With the ribs',
        items: [
          {
            name: 'Marinated bryndza',
            price: '288.00',
            weightGrams: 220,
            photo: 'cheese-plate',
          },
          {
            name: 'Baked pepper with cream cheese',
            price: '258.00',
            weightGrams: 180,
            photo: 'stuffed-pepper',
          },
          {
            name: 'Asian broth',
            price: '148.00',
            weightGrams: 250,
            photo: 'miso-soup',
          },
          {
            name: 'Mango and passion fruit cheesecake',
            price: '236.00',
            photo: 'cheesecake',
          },
        ],
      },
    ],
  },
  {
    name: 'Khinkalnia',
    description: 'Georgian khinkali, khachapuri and skewers from the grill.',
    address: 'Shevchenka Street 19, Lviv',
    lat: 49.8452,
    lng: 24.0077,
    priceLevel: 2,
    minOrder: '200.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 25,
    opensAt: '11:00',
    closesAt: '21:00',
    cuisines: ['georgian', 'grill'],
    photo: 'khinkali',
    sections: [
      {
        name: 'Khinkali',
        items: [
          {
            name: 'Khinkali with meat',
            price: '34.00',
            weightGrams: 80,
            description: 'One dumpling with minced meat and broth inside',
            photo: 'khinkali',
          },
          {
            name: 'Khinkali with meat and herbs',
            price: '34.00',
            weightGrams: 80,
            description: 'One dumpling with minced meat, herbs and broth',
            photo: 'khinkali',
          },
          {
            name: 'Khinkali with spinach and cheese',
            price: '34.00',
            weightGrams: 80,
            description: 'One dumpling, no meat',
            photo: 'khinkali',
          },
          {
            name: 'Khinkali with cheese',
            price: '34.00',
            weightGrams: 80,
            description: 'One dumpling, no meat',
            photo: 'khinkali',
          },
        ],
      },
      {
        name: 'Khachapuri and pies',
        items: [
          {
            name: 'Adjarian khachapuri',
            price: '200.00',
            weightGrams: 350,
            description:
              'An open boat of bread with melted cheese and an egg yolk',
            photo: 'khachapuri-adjaruli',
          },
          {
            name: 'Megrelian khachapuri',
            price: '190.00',
            weightGrams: 300,
            description: 'A round bread with cheese inside and on top',
            photo: 'khachapuri',
          },
          {
            name: 'Kubdari',
            price: '189.00',
            weightGrams: 350,
            description:
              'A round bread filled with chopped veal, pork and spices',
            photo: 'khachapuri',
          },
        ],
      },
      {
        name: 'Soups',
        items: [
          {
            name: 'Kharcho',
            price: '140.00',
            weightGrams: 300,
            description: 'A spicy soup with meat and herbs',
            photo: 'kharcho',
          },
          {
            name: 'Chikhirtma',
            price: '120.00',
            weightGrams: 300,
            description: 'Chicken soup with egg and herbs',
            photo: 'chicken-soup',
          },
        ],
      },
      {
        name: 'Starters',
        items: [
          {
            name: 'Aubergine rolls with walnut',
            price: '165.00',
            weightGrams: 150,
            description: 'Fried aubergine, walnut paste and pomegranate',
            photo: 'badrijani',
          },
          {
            name: 'Vegetable salad with walnut paste',
            price: '158.00',
            weightGrams: 250,
            photo: 'tomato-salad',
          },
        ],
      },
      {
        name: 'Mains and grill',
        items: [
          {
            name: 'Lobio with chicken',
            price: '180.00',
            weightGrams: 300,
            description:
              'Green beans, chicken thigh, bell pepper, adjika and red onion',
            photo: 'lobio',
          },
          {
            name: 'Odzhakhuri',
            price: '210.00',
            weightGrams: 250,
            description:
              'Pork fried with potatoes and vegetables in garlic sauce',
          },
          {
            name: 'Shkmeruli chicken',
            price: '207.00',
            weightGrams: 250,
            description: 'Chicken in a creamy garlic sauce',
            photo: 'shkmeruli',
          },
          {
            name: 'Chicken fillet shashlik',
            price: '205.00',
            weightGrams: 200,
            photo: 'chicken-skewers',
          },
          {
            name: 'Pork shashlik',
            price: '235.00',
            weightGrams: 200,
            photo: 'shashlik',
          },
          {
            name: 'Veal lula kebab',
            price: '199.00',
            weightGrams: 150,
            photo: 'lula-kebab',
          },
          {
            name: 'Grilled trout',
            price: '330.00',
            weightGrams: 250,
            photo: 'grilled-fish',
          },
        ],
      },
      {
        name: 'Desserts',
        items: [
          {
            name: 'Baklava',
            price: '105.00',
            weightGrams: 100,
            photo: 'baklava',
          },
        ],
      },
      {
        name: 'Leleka sets',
        combos: [
          {
            name: 'Georgian dinner',
            discountPercent: 10,
            parts: [
              ['Khinkali with meat', 5],
              ['Adjarian khachapuri', 1],
              ['Baklava', 2],
            ],
            description:
              'Five khinkali, a khachapuri to share and two pieces of baklava',
            photo: 'khachapuri-adjaruli',
          },
        ],
      },
    ],
  },
  {
    name: 'Na Mangal Kebab House',
    description: 'Doner kebabs in crispy lavash, falafel and fries.',
    address: 'Hetmana Mazepy Street 11, Lviv',
    lat: 49.871,
    lng: 24.0321,
    priceLevel: 1,
    minOrder: '200.00',
    deliveryRadiusKm: '6.00',
    avgPrepMinutes: 15,
    opensAt: '10:00',
    closesAt: '22:00',
    cuisines: ['kebab'],
    photo: 'doner',
    sections: [
      {
        name: 'Doner kebabs',
        items: [
          {
            name: 'Chicken doner kebab',
            price: '250.00',
            weightGrams: 400,
            description:
              'Lavash, chicken, salad mix, tomatoes, pickles, red onion and yoghurt garlic sauce',
            photo: 'doner',
          },
          {
            name: 'Veal doner kebab',
            price: '260.00',
            weightGrams: 400,
            description:
              'Lavash, veal, salad mix, tomatoes, pickles, red onion, yoghurt garlic and tomato sauces',
            photo: 'doner',
          },
          {
            name: 'Mixed doner kebab',
            price: '255.00',
            weightGrams: 400,
            description:
              'Lavash, chicken and veal, salad mix, tomatoes, pickles and yoghurt garlic sauce',
            photo: 'doner',
          },
          {
            name: 'Four cheese chicken doner kebab',
            price: '285.00',
            weightGrams: 475,
            description:
              'Chicken doner with mozzarella, suluguni, parmesan and cheddar',
            photo: 'doner',
          },
          {
            name: 'Chicken doner kebab in panini',
            price: '280.00',
            weightGrams: 450,
            description:
              'Panini bread, chicken, tomatoes, pickles, red onion and yoghurt garlic sauce',
            photo: 'kebab-sandwich',
          },
          {
            name: 'Falafel doner kebab',
            price: '225.00',
            weightGrams: 500,
            description:
              'Lavash, falafel, fries, sweetcorn, salad mix, tomatoes and yoghurt garlic sauce',
            photo: 'doner',
          },
        ],
      },
      {
        name: 'Sides',
        items: [
          {
            name: 'French fries',
            price: '110.00',
            weightGrams: 120,
            photo: 'fries',
          },
          {
            name: 'Potato wedges',
            price: '110.00',
            weightGrams: 120,
            photo: 'fries',
          },
          {
            name: 'Chicken nuggets',
            price: '145.00',
            weightGrams: 170,
            photo: 'nuggets',
          },
          {
            name: 'Mozzarella sticks',
            price: '184.00',
            weightGrams: 100,
            description: 'Five sticks in crispy breadcrumbs',
            photo: 'mozzarella-sticks',
          },
          {
            name: 'Falafel',
            price: '110.00',
            weightGrams: 120,
            photo: 'falafel',
          },
        ],
      },
      {
        name: 'Desserts and drinks',
        items: [
          {
            name: 'Churros',
            price: '115.00',
            weightGrams: 100,
            description: 'Ten sticks with icing sugar and cinnamon',
            photo: 'churros',
          },
          {
            name: 'Ayran, 300 ml',
            price: '95.00',
          },
        ],
      },
      {
        name: 'Leleka sets',
        combos: [
          {
            name: 'Doner and fries',
            discountPercent: 5,
            parts: [
              ['Chicken doner kebab', 1],
              ['French fries', 1],
              ['Ayran, 300 ml', 1],
            ],
            description: 'A chicken doner, fries and ayran',
            photo: 'doner',
          },
        ],
      },
    ],
  },
  {
    name: 'RAMEN MO',
    description:
      'A ramen bar: noodles in pork, duck or vegetable broth, wok and gyoza.',
    address: 'Nalyvaika Street 11, Lviv',
    lat: 49.8428,
    lng: 24.0242,
    priceLevel: 2,
    minOrder: '200.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 20,
    opensAt: '12:00',
    closesAt: '22:00',
    cuisines: ['japanese', 'asian'],
    photo: 'ramen',
    sections: [
      {
        name: 'Ramen',
        items: [
          {
            name: 'Basic pork ramen',
            price: '230.00',
            weightGrams: 650,
            description:
              'Pork broth, noodles, marinated egg, sweetcorn, spring onion, wakame, nori and black garlic oil',
            photo: 'ramen',
          },
          {
            name: 'Miso pork ramen',
            price: '235.00',
            weightGrams: 650,
            description:
              'Pork broth with miso paste, noodles, marinated egg, sweetcorn, spring onion and nori',
            photo: 'ramen-egg',
          },
          {
            name: 'Spicy pork ramen',
            price: '235.00',
            weightGrams: 650,
            description:
              'Spicy pork broth, noodles, marinated egg, sweetcorn, spring onion and nori',
            photo: 'ramen',
          },
          {
            name: 'Shoyu duck and chicken ramen',
            price: '235.00',
            weightGrams: 650,
            description:
              'Duck and chicken broth with soy sauce, noodles, marinated egg, sweetcorn and nori',
            photo: 'ramen-egg',
          },
          {
            name: 'Basic vegan ramen',
            price: '230.00',
            weightGrams: 650,
            description:
              'Vegetable broth, noodles, tofu, baby spinach, sweetcorn, spring onion and wakame',
          },
        ],
      },
      {
        name: 'Wok',
        items: [
          {
            name: 'Noodles with chicken',
            price: '294.00',
            weightGrams: 550,
            description:
              'Wheat noodles, chicken, carrot, napa cabbage, onion, oyster mushrooms, garlic and ginger',
            photo: 'stir-fried-noodles',
          },
          {
            name: 'Noodles with shrimp',
            price: '408.00',
            weightGrams: 440,
            description:
              'Wheat noodles, shrimp, pad thai sauce, lime, peanuts, garlic and ginger',
            photo: 'stir-fried-noodles',
          },
          {
            name: 'Rice with chicken',
            price: '278.00',
            weightGrams: 380,
            description:
              'Jasmine rice, chicken, bell pepper, carrot, egg, garlic and ginger',
            photo: 'fried-rice',
          },
        ],
      },
      {
        name: 'Snacks',
        items: [
          {
            name: 'Gyoza with beef and pork',
            price: '115.00',
            photo: 'gyoza',
          },
          {
            name: 'Gyoza with chicken',
            price: '115.00',
            photo: 'gyoza',
          },
          {
            name: 'Glazed ribs',
            price: '248.00',
            weightGrams: 230,
            description: 'Served with lime and coriander',
            photo: 'bbq-ribs',
          },
          {
            name: 'Kimchi',
            price: '100.00',
            weightGrams: 70,
            photo: 'kimchi',
          },
          {
            name: 'Smashed cucumbers',
            price: '125.00',
            weightGrams: 150,
            description: 'With garlic, coriander and sesame',
            photo: 'cucumber-salad',
          },
        ],
      },
      {
        name: 'Desserts and drinks',
        items: [
          {
            name: 'Mochi',
            price: '120.00',
            description: 'Chewy rice dough with a cream cheese filling',
            photo: 'mochi',
          },
          {
            name: 'Matcha panna cotta',
            price: '198.00',
            weightGrams: 170,
            description: 'Coconut panna cotta with matcha',
            photo: 'panna-cotta',
          },
          {
            name: 'Citrus lemonade, 330 ml',
            price: '60.00',
            photo: 'lemonade',
          },
          {
            name: 'Iced Thai tea, 330 ml',
            price: '60.00',
            photo: 'thai-tea',
          },
        ],
      },
      {
        name: 'Leleka sets',
        combos: [
          {
            name: 'Ramen night',
            discountPercent: 10,
            parts: [
              ['Basic pork ramen', 1],
              ['Gyoza with chicken', 1],
              ['Citrus lemonade, 330 ml', 1],
            ],
            description: 'A bowl of ramen, gyoza and a lemonade',
            photo: 'ramen',
          },
        ],
      },
    ],
  },
  {
    name: 'Tretie Mistse',
    description:
      'A neighbourhood Asian cafe: pho, banh mi, rice and smash burgers.',
    address: 'Heroiv Maidanu Street 10, Lviv',
    lat: 49.83,
    lng: 24.0181,
    priceLevel: 2,
    minOrder: '200.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 20,
    opensAt: '11:00',
    closesAt: '21:00',
    cuisines: ['asian', 'burgers'],
    photo: 'pho',
    sections: [
      {
        name: 'Soups',
        items: [
          {
            name: 'Pho bo',
            price: '320.00',
            weightGrams: 600,
            description:
              'Spiced beef broth, beef, rice noodles, herbs and lime',
            photo: 'pho',
          },
          {
            name: 'Tom Yum',
            price: '340.00',
            weightGrams: 430,
            description:
              'Hot and sour Thai soup with shrimp, shimeji mushrooms and cherry tomatoes',
            photo: 'tom-yum',
          },
          {
            name: 'Shoyu paitan ramen',
            price: '350.00',
            weightGrams: 600,
            description:
              'Rich paitan broth with soy sauce, wheat noodles, pork and a marinated egg',
            photo: 'ramen-egg',
          },
        ],
      },
      {
        name: 'Mains',
        items: [
          {
            name: 'Banh mi with beef',
            price: '230.00',
            weightGrams: 190,
            description:
              'A mini baguette with beef, pickled vegetables, cucumber and mayonnaise',
            photo: 'banh-mi',
          },
          {
            name: 'Banh mi with tuna',
            price: '220.00',
            weightGrams: 180,
            description:
              'A baguette with tuna, a marinated egg, iceberg lettuce and sriracha mayonnaise',
            photo: 'banh-mi',
          },
          {
            name: 'Katsu with mashed potatoes',
            price: '300.00',
            weightGrams: 350,
            description: 'Breaded chicken, cheesy mash, kimchi and cucumber',
            photo: 'katsu',
          },
          {
            name: 'Yaki noodles with veal',
            price: '320.00',
            weightGrams: 330,
            description:
              'Wheat noodles, veal, napa cabbage, carrot, shimeji mushrooms and onion',
            photo: 'stir-fried-noodles',
          },
          {
            name: 'Fried rice with chicken',
            price: '320.00',
            weightGrams: 380,
            description:
              'Rice, chicken, green beans, carrot, onion and a marinated egg',
            photo: 'fried-rice',
          },
          {
            name: 'Fried rice with shrimp',
            price: '360.00',
            weightGrams: 360,
            description:
              'Rice, shrimp, green beans, carrot, onion and a marinated egg',
            photo: 'fried-rice',
          },
        ],
      },
      {
        name: 'Smash burgers',
        items: [
          {
            name: 'Classic smash burger',
            price: '415.00',
            weightGrams: 360,
            description:
              'Two beef patties, cheddar, brioche bun, spicy mango sauce, pickles and onion',
            photo: 'cheeseburger',
          },
          {
            name: 'Smash cheeseburger',
            price: '425.00',
            weightGrams: 390,
            description:
              'Two beef patties, cheddar, cheddar sauce, pickles and caramelised onion',
            photo: 'cheeseburger',
          },
          {
            name: 'Gochujang smash burger',
            price: '440.00',
            weightGrams: 340,
            description:
              'Two beef patties, cheddar, iceberg lettuce, jalapeño, bacon jam and spicy sauce',
            photo: 'bacon-burger',
          },
        ],
      },
      {
        name: 'Starters',
        items: [
          {
            name: 'Crispy shrimp',
            price: '250.00',
            weightGrams: 150,
            description: 'With a sweet creamy sauce and lime',
          },
          {
            name: 'Sweet and sour chicken',
            price: '220.00',
            weightGrams: 200,
            photo: 'sweet-sour-chicken',
          },
          {
            name: 'Kimchi',
            price: '90.00',
            weightGrams: 100,
            photo: 'kimchi',
          },
        ],
      },
      {
        name: 'Desserts and drinks',
        items: [
          {
            name: 'Chocolate cookie',
            price: '110.00',
            photo: 'cookies',
          },
          {
            name: 'Iced matcha latte',
            price: '150.00',
          },
          {
            name: 'Flat white',
            price: '100.00',
            photo: 'coffee',
          },
          {
            name: 'Fresh orange juice',
            price: '160.00',
          },
        ],
      },
    ],
  },
  {
    name: 'Ayda',
    description:
      'Crimean Tatar and Middle Eastern food: chebureks, pide, plov and kebabs.',
    address: 'Shevchenka Street 19, Lviv',
    lat: 49.8452,
    lng: 24.0079,
    priceLevel: 2,
    minOrder: '250.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 25,
    opensAt: '12:00',
    closesAt: '22:00',
    cuisines: ['middle-eastern', 'grill'],
    photo: 'pide',
    sections: [
      {
        name: 'Chebureks',
        items: [
          {
            name: 'Cheburek with beef',
            price: '127.00',
            description: 'Crispy dough with a juicy beef filling and herbs',
          },
          {
            name: 'Cheburek with lamb',
            price: '127.00',
            description: 'Crispy dough with lamb and spices',
          },
          {
            name: 'Cheburek with chicken',
            price: '127.00',
            description: 'Crispy dough with chicken, cheese and spices',
          },
          {
            name: 'Cheburek with cheese',
            price: '127.00',
            description: 'Crispy dough with suluguni and farmer’s cheese',
          },
        ],
      },
      {
        name: 'Pide',
        items: [
          {
            name: 'Pide with chicken',
            price: '337.00',
            description: 'Honey mustard sauce, chicken, bell pepper and onion',
            photo: 'pide',
          },
          {
            name: 'Pide with lamb bolognese',
            price: '317.00',
            description: 'Roasted pepper sauce, lamb mince and suluguni',
            photo: 'pide',
          },
          {
            name: 'Pide with cheese and spinach',
            price: '312.00',
            photo: 'pide',
          },
          {
            name: 'Pide with mushrooms and suluguni',
            price: '331.00',
            description: 'Suluguni, chanterelles and button mushrooms',
            photo: 'pide',
          },
        ],
      },
      {
        name: 'Soups',
        items: [
          {
            name: 'Lagman',
            price: '309.00',
            description:
              'Spiced beef broth with homemade noodles and fried vegetables',
            photo: 'lagman',
          },
          {
            name: 'Shurpa',
            price: '305.00',
            description: 'Lamb broth with chickpeas and vegetables',
          },
          {
            name: 'Pumpkin cream soup',
            price: '152.00',
            photo: 'pumpkin-soup',
          },
        ],
      },
      {
        name: 'Grill and mains',
        items: [
          {
            name: 'Beef shashlik',
            price: '475.00',
            description: 'Beef marinated with garlic and rosemary',
            photo: 'shashlik',
          },
          {
            name: 'Chicken fillet shashlik',
            price: '319.00',
            photo: 'chicken-skewers',
          },
          {
            name: 'Lamb kebab',
            price: '354.00',
            description: 'Minced lamb with herbs and spices, served on pita',
            photo: 'lula-kebab',
          },
          {
            name: 'Chicken kebab',
            price: '261.00',
            description: 'Minced chicken with herbs and spices, served on pita',
            photo: 'lula-kebab',
          },
          {
            name: 'Grilled mackerel with vegetables',
            price: '387.00',
            description: 'Mackerel marinated in smoked paprika',
            photo: 'grilled-fish',
          },
          {
            name: 'Plov',
            price: '371.00',
            description: 'Crimean Tatar rice with meat, cooked over a fire',
            photo: 'plov',
          },
          {
            name: 'Manti with beef',
            price: '413.00',
            description: 'Steamed dumplings with chopped beef and onion',
            photo: 'manti',
          },
        ],
      },
      {
        name: 'Meze and salads',
        items: [
          {
            name: 'Hummus with pickled vegetables',
            price: '146.00',
            photo: 'hummus',
          },
          {
            name: 'Muhammara',
            price: '290.00',
            description: 'Roasted peppers with nuts, garlic and spices',
          },
          {
            name: 'Crimean salad',
            price: '222.00',
            description: 'Tomatoes, cucumbers and Crimean onion',
            photo: 'tomato-salad',
          },
        ],
      },
      {
        name: 'Desserts and drinks',
        items: [
          {
            name: 'Walnut baklava',
            price: '227.00',
            photo: 'baklava',
          },
          {
            name: 'Basque cheesecake',
            price: '168.00',
            description: 'With salted caramel',
            photo: 'cheesecake',
          },
          {
            name: 'Ayran',
            price: '135.00',
            description: 'Yoghurt, sparkling water, salt and dill',
          },
        ],
      },
      {
        name: 'Leleka sets',
        combos: [
          {
            name: 'Four chebureks',
            discountPercent: 10,
            parts: [
              ['Cheburek with beef', 1],
              ['Cheburek with lamb', 1],
              ['Cheburek with chicken', 1],
              ['Cheburek with cheese', 1],
            ],
            description: 'One cheburek of each kind',
          },
        ],
      },
    ],
  },
  {
    name: 'Avocado',
    description:
      'Bowls, salads, pasta and all-day breakfasts, most of them with avocado.',
    address: 'Staroievreiska Street 37, Lviv',
    lat: 49.8412,
    lng: 24.0345,
    priceLevel: 2,
    minOrder: '250.00',
    deliveryRadiusKm: '5.00',
    avgPrepMinutes: 20,
    opensAt: '11:00',
    closesAt: '22:00',
    cuisines: ['healthy', 'breakfast', 'italian'],
    photo: 'avocado-toast',
    sections: [
      {
        name: 'With avocado',
        items: [
          {
            name: 'Sushi salad with salmon',
            price: '349.00',
            weightGrams: 450,
            description:
              'Avocado, lightly salted salmon, mango, wakame, edamame, arugula and sushi rice',
            photo: 'salmon-salad',
          },
          {
            name: 'Sushi salad with shrimp',
            price: '349.00',
            weightGrams: 440,
            description:
              'Avocado, tiger shrimp, mango, wakame, edamame, arugula and sushi rice',
            photo: 'poke-bowl',
          },
          {
            name: 'Avocado burger with salmon',
            price: '359.00',
            weightGrams: 280,
            description:
              'Avocado instead of a bun, lightly salted salmon, spinach and capers',
            photo: 'burger',
          },
          {
            name: 'Avocado burger with beef',
            price: '359.00',
            weightGrams: 350,
            description:
              'Avocado instead of a bun, beef patty, cheddar, tomato and honey mustard sauce',
            photo: 'burger',
          },
        ],
      },
      {
        name: 'Breakfasts',
        items: [
          {
            name: 'Avocado toast with poached eggs',
            price: '389.00',
            weightGrams: 230,
            description:
              'Wheat bread, avocado, poached eggs, hollandaise sauce and salad mix',
            photo: 'avocado-toast',
          },
          {
            name: 'Syrnyky with vanilla',
            price: '259.00',
            weightGrams: 310,
            description:
              'Vanilla sauce, raspberry coulis, caramelised nuts and blueberries',
            photo: 'syrnyky',
          },
          {
            name: 'Granola with seasonal fruit',
            price: '224.00',
            weightGrams: 200,
            description: 'Greek yoghurt, granola and fruit',
            photo: 'granola',
          },
        ],
      },
      {
        name: 'Bowls and salads',
        items: [
          {
            name: 'Bowl with grilled shrimp',
            price: '399.00',
            weightGrams: 430,
            description:
              'Tiger shrimp, avocado, mango, arugula, edamame and couscous or rice',
            photo: 'poke-bowl',
          },
          {
            name: 'Bowl with veal',
            price: '324.00',
            weightGrams: 390,
            description:
              'Veal roast beef, avocado, broccoli, grilled pepper, parmesan and couscous or rice',
            photo: 'beef-bowl',
          },
          {
            name: 'Bowl with chicken',
            price: '299.00',
            description:
              'Chicken breast, avocado, sweetcorn, tomato, cucumber, egg and rice or couscous',
            photo: 'chicken-bowl',
          },
          {
            name: 'Chicken Caesar salad',
            price: '274.00',
            weightGrams: 320,
            description:
              'Chicken, bacon, quail eggs, cherry tomatoes, croutons and parmesan',
            photo: 'caesar-salad',
          },
          {
            name: 'Caprese with chicken and avocado',
            price: '294.00',
            weightGrams: 380,
            description:
              'Mozzarella, cherry tomatoes, chicken, avocado, pesto and balsamic cream',
            photo: 'caprese',
          },
        ],
      },
      {
        name: 'Pasta and soups',
        items: [
          {
            name: 'Pasta carbonara',
            price: '239.00',
            weightGrams: 330,
            description: 'Egg yolk and parmesan sauce with smoked bacon',
            photo: 'carbonara',
          },
          {
            name: 'Pasta frutti di mare',
            price: '349.00',
            weightGrams: 390,
            description:
              'Shrimp, squid, mussels, cherry tomatoes, cream and pesto',
            photo: 'seafood-pasta',
          },
          {
            name: 'Tomato cream soup with seafood',
            price: '169.00',
            weightGrams: 325,
            description: 'Tomato soup with shrimp, squid and mussels',
            photo: 'tomato-soup',
          },
        ],
      },
      {
        name: 'Desserts and drinks',
        items: [
          {
            name: 'Chocolate truffles with avocado',
            price: '129.00',
            weightGrams: 150,
            description: 'Dark chocolate, avocado, cocoa and coconut',
          },
          {
            name: 'Avocado smoothie',
            price: '189.00',
            weightGrams: 300,
            description: 'Avocado, banana, spinach and yoghurt',
          },
          {
            name: 'Mango smoothie',
            price: '189.00',
            weightGrams: 300,
            description: 'Mango, banana, orange juice and chia seeds',
          },
          {
            name: 'Strawberry and banana smoothie',
            price: '189.00',
            weightGrams: 300,
            description: 'Strawberry, banana, pear and apple juice',
            photo: 'smoothie',
          },
        ],
      },
      {
        name: 'Leleka sets',
        combos: [
          {
            name: 'Healthy lunch',
            discountPercent: 10,
            parts: [
              ['Bowl with chicken', 1],
              ['Avocado smoothie', 1],
            ],
            description: 'A chicken bowl and an avocado smoothie',
            photo: 'chicken-bowl',
          },
        ],
      },
    ],
  },
];
