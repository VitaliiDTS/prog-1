# The database

PostgreSQL 18, one schema, Prisma 7 migrations in `prisma/migrations`. Money is `DECIMAL(10,2)`, coordinates are `DECIMAL(9,6)`, every timestamp is `TIMESTAMPTZ(3)`, and the rules that must never be broken are CHECK constraints, not only code.

```mermaid
erDiagram
  users ||--o{ orders : places
  users ||--o{ favorites : saves
  users ||--o| loyalty_accounts : has
  users ||--o{ reviews : writes
  users ||--o{ notifications : receives
  users ||--o{ payments : pays
  restaurants ||--o{ menu_sections : has
  restaurants ||--o{ menu_components : has
  restaurants ||--o{ orders : receives
  restaurants ||--o{ favorites : is_saved_in
  restaurants ||--o{ reviews : is_reviewed_in
  restaurants }o--o{ cuisines : restaurant_cuisines
  menu_sections ||--o{ menu_components : groups
  menu_components ||--o{ combo_components : is_part_of
  menu_components ||--o{ order_lines : snapshot_of
  orders ||--o{ order_lines : contains
  orders ||--o{ order_adjustments : discounts
  orders ||--o{ order_status_history : logs
  orders |o--o{ payments : is_paid_by
  orders ||--o{ loyalty_entries : earns
  orders ||--o{ notifications : triggers
  orders ||--o| reviews : is_reviewed_by
  loyalty_accounts ||--o{ loyalty_entries : ledger

  users {
    uuid id PK
    text email UK
    text name
    text phone
    enum role
    text password_hash
  }
  restaurants {
    uuid id PK
    text name
    decimal lat
    decimal lng
    decimal min_order
    decimal delivery_radius_km
    int avg_prep_minutes
    bool is_open
    smallint opens_minute
    smallint closes_minute
    text photo
  }
  menu_components {
    uuid id PK
    uuid restaurant_id FK
    uuid section_id FK
    enum type
    text name
    decimal price
    int weight_grams
    smallint discount_percent
    bool available
    text photo
  }
  combo_components {
    uuid combo_id FK
    uuid component_id FK
    smallint qty
  }
  orders {
    uuid id PK
    uuid customer_id FK
    uuid restaurant_id FK
    enum status
    enum delivery_type
    enum payment_method
    text address_text
    decimal food_subtotal
    decimal delivery_fee
    decimal service_fee
    decimal total
    int eta_minutes
    timestamptz created_at
  }
  order_lines {
    uuid id PK
    uuid order_id FK
    uuid component_id FK
    text name
    decimal unit_price
    smallint quantity
  }
  order_adjustments {
    uuid id PK
    uuid order_id FK
    smallint position
    text label
    decimal amount
  }
  payments {
    uuid id PK
    uuid customer_id FK
    uuid order_id FK
    text purpose
    text provider
    text provider_ref
    text page_url
    decimal amount
    enum status
    text fail_reason
    timestamptz created_at
  }
  loyalty_accounts {
    uuid user_id PK
    int points
    int delivered_orders
    timestamptz plus_until
  }
  loyalty_entries {
    uuid id PK
    uuid user_id FK
    uuid order_id FK
    int points
    text reason
  }
  reviews {
    uuid id PK
    uuid order_id UK
    uuid customer_id FK
    uuid restaurant_id FK
    smallint rating
    text text
  }
```

## The tables

```text
 public | combo_components     | the parts of a combo meal (Composite in the database)
 public | cuisines             | the cuisine tags
 public | favorites            | user + restaurant, newest first
 public | loyalty_accounts     | points, delivered orders, the Leleka Plus date
 public | loyalty_entries      | every point earned, spent or given back
 public | menu_components      | dishes and combo meals
 public | menu_sections        | the sections of a menu
 public | notifications        | the in-app messages
 public | order_adjustments    | the named price changes of an order
 public | order_lines          | the name and price snapshot of each line
 public | order_status_history | every status with its timestamp
 public | orders               | the orders
 public | payments             | every payment: for an order, or for Leleka Plus when order_id is null
 public | restaurant_cuisines  | restaurants to cuisines
 public | restaurants          | the restaurants, fifteen real ones from the seed
 public | reviews              | one per delivered order
 public | users                | customers, couriers, admins
```

## The rules the database itself keeps

| Table | Constraint | Why |
| --- | --- | --- |
| `restaurants` | `price_level BETWEEN 1 AND 3`, `min_order >= 0`, `delivery_radius_km > 0`, `opens_minute`/`closes_minute` in 0–1439; `photo` is lower-case words joined by dashes | A restaurant that cannot be priced should not exist, and a photo is a name, never a path or a link |
| `menu_components` | a dish must have a price, a combo must not have one; only a combo has a discount; `discount_percent` 0–100; `photo` as above | Composite stays consistent |
| `combo_components` | `qty > 0`, a combo is never its own part | A combo cannot contain itself directly |
| `orders` | `total >= 0`, `eta_minutes > 0`, no address exactly when the order is a pickup | No negative total, and nowhere to deliver a pickup to |
| `order_lines` | `quantity > 0`, `unit_price >= 0` | The upper limit of 20 is checked by the API |
| `order_adjustments` | `amount > 0`, `label` not empty, unique `(order_id, position)` | A discount line always says what it is |
| `loyalty_accounts` | `points >= 0`, `delivered_orders >= 0` | Points can never go negative, whatever happens in code |
| `loyalty_entries` | `points <> 0`, `reason` not empty | Every ledger row means something |
| `payments` | `amount >= 0`, `purpose` not empty, `customer_id` required | A payment always says who paid and what for |
| `reviews` | `rating BETWEEN 1 AND 5`, `length(text) <= 500`, `order_id` unique | One review per delivered order |

`npm run db:check` compares the Prisma schema with the database and fails if they differ; it runs in CI next to the tests.

## The seed

`npm run db:seed` writes fifteen real Lviv restaurants with their menus, combo meals and photo names, the cuisines and an admin from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`. It writes no orders, no points and no reviews, so a fresh database starts without them.

It deletes nothing, so it can run again on a database that is in use. A restaurant is recognised by its name: one that is already there keeps its menu, its prices and its orders, and only gets the photos it is missing.
