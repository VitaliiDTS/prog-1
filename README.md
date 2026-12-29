# Food Delivery — Backend

Course project for "Software Documentation and Design Patterns" at Lviv Polytechnic National University (project 8, food delivery service).

The project lives in two repositories:

| Repository | Contents |
| --- | --- |
| **prog-1** (this one) | NestJS REST API, database, local infrastructure |
| [prog-1-front](https://github.com/VitaliiDTS/prog-1-front) | Next.js web app |

The live site: <https://web-production-c02e4af5.up.railway.app>. It runs on a Railway trial, so it may be switched off later; the steps below start everything on your own computer.

The design notes — use cases, architecture, the class diagram of the whole system, the nine GoF patterns, the sequence and ER diagrams, GRASP and SOLID, and the screenshots — are in [docs/](docs).

## Tech stack

- Node.js 24 LTS (22.12 or newer), TypeScript 6
- NestJS 12 (ESM), Vitest, Supertest
- PostgreSQL 18 in Docker, Prisma ORM 7 with the `pg` driver adapter
- Zod schemas for configuration and request validation
- Server-sent events for live order status and notifications
- Mailpit as a local SMTP server, kept for later: notifications are in-app for now
- dependency-cruiser to enforce module boundaries
- GitHub Actions on every push and pull request

## Prerequisites

- [Node.js](https://nodejs.org/) 24 LTS. The repository has an `.nvmrc`, so `nvm use` picks the right version.
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) for PostgreSQL and Mailpit.
- Git.

## Getting started

```bash
git clone https://github.com/VitaliiDTS/prog-1.git
cd prog-1
nvm use
npm install
cp .env.example .env
docker compose up -d --wait
npm run db:deploy
npm run db:seed
npm run start:dev
```

Open <http://localhost:3001/api/health>. You should see `{"status":"ok", ...}`.

Then try the catalog: <http://localhost:3001/api/restaurants?lat=49.8419&lng=24.0315&sort=eta>.

The seed also creates an admin from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`. Before you deploy anywhere, replace `JWT_SECRET` with a random value, for example from `openssl rand -base64 48`. [docs/deploy.md](docs/deploy.md) shows how to put the whole system on Railway.

Mailpit inbox: <http://localhost:8025>.

If port 5432 is already taken by a local PostgreSQL, set `POSTGRES_PORT=5433` in `.env` and change the port in `DATABASE_URL` to match before `docker compose up -d --wait`.

To run the web app as well, follow the README in [prog-1-front](https://github.com/VitaliiDTS/prog-1-front).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run start:dev` | Starts the API in watch mode |
| `npm test` | Unit tests (`src/**/*.spec.ts`) |
| `npm run test:e2e` | End-to-end tests against the whole app and the seeded database (`test/**/*.e2e-spec.ts`) |
| `npm run typecheck` | TypeScript type check |
| `npm run lint` | oxlint |
| `npm run depcruise` | Module boundary check |
| `npm run build` | Production build into `dist/` |
| `npm start` | Starts the production build |
| `npm run db:deploy` | Applies migrations to the database |
| `npm run db:migrate` | Creates a migration after a schema change |
| `npm run db:check` | Fails if the migrations and `schema.prisma` disagree |
| `npm run db:seed` | Adds fifteen real restaurants in Lviv and the admin. Safe to run again: a restaurant that is already there is kept with its orders and only gets the photos it is missing |
| `npm run db:release` | `db:deploy` and then `db:seed`, for a server |
| `npm run db:studio` | Opens Prisma Studio |

CI runs the same checks (`.github/workflows/ci.yml`).

## API

All routes start with `/api`.

| Method | Route | Description |
| --- | --- | --- |
| GET | `/health` | Health check |
| GET | `/cuisines` | Cuisines for the catalog filter |
| GET | `/restaurants` | Restaurants with `opensAt`, `closesAt` and `isOpen` (open right now, Kyiv time). `photo` is the name of a picture in the web app, or null. Filters: `cuisine` (slug), `priceLevel` (1–3), `q` (name). With `lat` and `lng` each restaurant gets a delivery estimate with `etaMinutes` and `fee`, and `maxEta` and `sort=eta` become available |
| GET | `/restaurants/:id` | A restaurant with its menu. Dishes have `weightGrams` and `photo`; combo prices and weights come from the Composite. Accepts `lat` and `lng` |
| POST | `/auth/register` | Creates a customer account. Body: `email`, `password` (8–128 characters), `name`, optional `phone`. Returns a session |
| POST | `/auth/login` | Body: `email`, `password`. Returns a session |
| GET | `/auth/me` | The signed-in user |
| PATCH | `/auth/me` | Changes the signed-in user's name and phone |
| GET | `/users` | All users, admins only |
| GET | `/admin/orders` | Admin: the 50 newest orders |
| POST | `/admin/orders/:id/status` | Admin: moves an order on. Body: `status`, `reason` |
| POST | `/admin/restaurants` | Admin: adds a restaurant, paused until its menu is ready. Body: `name`, `description`, `address` with `lat` and `lng`, `cuisines` (slugs), `priceLevel`, `minOrder`, `deliveryRadiusKm`, `avgPrepMinutes`, `opensAt`, `closesAt` and optionally `photo`. Returns `{ id }` |
| PATCH | `/admin/restaurants/:id` | Admin: changes any of these fields, and `isOpen` to pause a restaurant or take orders again |
| DELETE | `/admin/restaurants/:id` | Admin: deletes a restaurant with its menu. 409 when it has orders |
| POST | `/admin/restaurants/:id/sections` | Admin: adds a menu section. Body: `name`. Returns `{ id }` |
| PATCH, DELETE | `/admin/sections/:id` | Admin: renames a section, or deletes an empty one |
| POST | `/admin/restaurants/:id/dishes` | Admin: adds to the menu. Body: `sectionId`, `name`, `description`, then `type: "ITEM"` with `price` and `weightGrams`, or `type: "COMBO"` with `discountPercent` and `parts` (`componentId`, `quantity`), and optionally `photo`. Returns `{ id }` |
| PATCH | `/admin/dishes/:id` | Admin: changes a dish or a combo, and `available` to put it on or off the menu |
| DELETE | `/admin/dishes/:id` | Admin: deletes a dish. 409 when a combo includes it |
| GET | `/restaurants/:id/reviews` | The rating and the last 20 reviews of a restaurant |
| GET | `/orders/:id/review` | `{ review }` for your own order, `null` when there is none |
| POST | `/orders/:id/review` | Reviews your own delivered order. Body: `rating` 1–5, `text` |
| GET | `/loyalty` | Points, the regular-customer status, the Leleka Plus card and the last 20 ledger entries |
| POST | `/loyalty/plus` | Opens a payment for 30 days of Leleka Plus. Returns `{ url }`, the page of the bank |
| POST | `/loyalty/plus/check` | Asks the bank about that payment and returns the same answer as `GET /loyalty` |
| GET | `/favorites` | The signed-in customer's favourite restaurants, newest first. Query: `lat`, `lng` |
| GET | `/favorites/ids` | The same list as plain restaurant ids, for the hearts in the catalog |
| PUT | `/restaurants/:id/favorite` | Adds a favourite. Adding it twice changes nothing |
| DELETE | `/restaurants/:id/favorite` | Removes a favourite |
| GET | `/places` | Address search in Lviv through Nominatim. Query: `q`. Public |
| POST | `/orders/quote` | Price and time for standard, express and pickup. Body: `restaurantId`, `items` (`componentId`, `quantity`, optional `note` for the kitchen), optional `address` (`text`, `lat`, `lng`). Public |
| POST | `/orders` | Places an order. Body: the quote body plus `deliveryType`, `paymentMethod` and an optional `comment`. Delivery needs an address, pickup takes none |
| GET | `/orders` | The signed-in customer's orders, newest first |
| GET | `/orders/:id` | One order with its lines, price and status history |
| POST | `/orders/:id/payment` | Opens a card payment for the order. Returns `{ url }`, the page of the bank, or `null` when there is nothing to pay. Asking again returns the same page |
| POST | `/orders/:id/payment/check` | Asks the bank about the payment and returns the order |
| GET | `/test-bank/:ref` | The built-in test bank: what is being paid for, how much, and whether it is still open. Public |
| POST | `/test-bank/:ref` | The built-in test bank: approves or declines a payment. Body: `approved`. Public |
| POST | `/orders/:id/cancel` | Body: optional `reason`. Only while the state allows it |
| GET | `/orders/:id/delivery` | The restaurant, the address, the road between them and where the courier is now |
| GET | `/orders/:id/courier` | Server-sent events with the courier's position while the order is on its way |
| GET | `/orders/:id/stream` | Server-sent events for one order: a `status` event right away and one on every later change. A finished order closes the stream |
| GET | `/notifications` | The signed-in customer's latest 20 notifications and the unread count |
| GET | `/notifications/stream` | Server-sent events: `unread` on connect, then a `notification` event for every new one |
| POST | `/notifications/read` | Marks everything as read |
| POST | `/notifications/:id/read` | Marks one notification as read |

Money is returned as a decimal string in UAH, for example `"185.00"`.

Standard delivery costs 29 UAH for the first kilometre of road and 10 UAH for each kilometre after it. The road distance is the straight line times 1.3.

### Checkout

| Delivery | Fee | Estimated time |
| --- | --- | --- |
| Standard | 29 UAH + 10 UAH per started kilometre over the first | preparation + road + 10 minutes of courier queue |
| Express | the standard fee + 30 UAH | preparation + road, no queue |
| Pickup | free | preparation only |

On top of the dishes every order pays a service fee of 5%, at least 9 UAH. There is no small-order fee: every seeded restaurant already has a minimum order of at least 150 UAH, so it could never apply. Cash on delivery is limited to 3,000 UAH.

The server never trusts prices from the client: it reads them from the database and stores a name and price snapshot on every order line, so a later menu change leaves old orders alone. Before pricing it checks that the restaurant is open, that every dish is available, that the address is inside the delivery radius and that the cart reaches the minimum order; a broken rule gives 422 with a `problem` code (`RESTAURANT_CLOSED`, `ITEM_UNAVAILABLE`, `OUT_OF_DELIVERY_ZONE`, `BELOW_MINIMUM_ORDER`, `CASH_LIMIT_EXCEEDED`). An action the order's state forbids gives 409.

Cash orders are placed straight away and are paid to the courier. A card order waits in `PENDING_PAYMENT` until the bank confirms the money.

### Card payments

The card number is typed on the page of the bank and never reaches this project. The API opens a payment, the customer goes to the bank and comes back, and the order moves on only after the API has asked the bank itself, so an address typed into the browser proves nothing.

| `MONOBANK_TOKEN` | Who takes the payment |
| --- | --- |
| a token | [monobank acquiring](https://monobank.ua/api-docs/acquiring) |
| empty | The built-in test bank: a page with "Approve" and "Decline". The automated tests always use it |

To try monobank without real money, sign in at <https://api.monobank.ua> with the monobank app, create a personal token and put it in `.env` as `MONOBANK_TOKEN`. With this token the acquiring API works in test mode: the card `4242 4242 4242 4242`, `12/30`, `123` works, and the next page lets you confirm or refuse the payment. A token from the merchant cabinet (`web.monobank.ua`) takes real money, so do not use that one here. A personal token can also read your own accounts: keep it in `.env`, which git ignores.

The bank sends the customer back to `WEB_ORIGIN`, so it has to be the address the web app really runs on.

- The API asks the bank about every open payment each `PAYMENT_CHECK_SECONDS` seconds (5 by default, 0 switches it off), so an order moves on even when the customer closes the page of the bank. No webhook is needed, and it works on localhost.
- After a refusal at monobank the customer may try again or take another card. An order nobody pays for within 15 minutes is cancelled.
- The money and the spent points go back when a customer or an admin cancels an order and when the restaurant rejects it. If the bank does not answer, the refund is tried again until it succeeds, also after a restart.
- Every payment, Leleka Plus included, is a row in `payments` with its bank, so a payment is always returned through the bank that took it.

### The admin side

Everything under `/admin` is behind `@Roles('admin')`, checked by the same guard as the rest of the API, so the role is never taken from the browser. The board lists the newest orders and moves one on through the very same state classes the demo progression uses — a step the order cannot take gives 409. The catalog side adds, changes and deletes restaurants, menu sections, dishes and combo meals. A restaurant answer carries both `acceptingOrders` (the switch the admin flips) and `isOpen` (that switch together with the hours right now). `GET /users` was already admin-only.

A few rules keep the catalog sound:

- A new restaurant starts paused, so nobody can order from an empty menu.
- A combo takes only dishes of its own restaurant and can never contain itself, not even through another combo. It has no price field: the price follows its dishes.
- What is still needed cannot be deleted: a restaurant with orders, a section with dishes, a dish inside a combo.
- An order keeps its own copy of names and prices, so changing or deleting a dish leaves past orders as they were.

### Reviews

A review belongs to one delivered order: the customer who placed it writes 1–5 stars and up to 500 characters, once. Every restaurant answer carries `rating` (the average to one decimal and the count), which is 0 and 0 until somebody writes a review — no ratings are seeded, so a fresh database shows real restaurants with no reviews.

### Loyalty

A delivered order gives 1 point for every 10 UAH of food. A point is worth 1 UAH at checkout, and points can pay for at most 30% of an order; the server clamps whatever the client asks for to that and to the balance. After 5 delivered orders a customer is a regular and takes 5% off the dishes. "Leleka Plus" costs 199 UAH for 30 days, is paid for like a card order and covers standard delivery (an express order still pays the 30 UAH surcharge).

The three price changes are **Decorator**s around the base `PriceCalculator`, applied in that order, each adding a named line to the order:

```text
PointsPayment( FreeStandardDelivery( RegularCustomerDiscount( BasePriceCalculator ) ) )
```

Points are spent when the order is created and come back if it is cancelled, rejected or never paid for. They are awarded when the order reaches `DELIVERED`, once per order, from the `ordering` module's own subscriber — `loyalty` knows nothing about orders.

### Order lifecycle and notifications

An order walks through `PENDING_PAYMENT` → `PLACED` → `ACCEPTED` → `PREPARING` → `READY` → `DELIVERING` → `DELIVERED`, or ends in `CANCELLED` or `REJECTED`. Every state is a class that allows only the moves that make sense there, so the order itself decides what may happen next instead of a flag somewhere in a service. Each move is written to `order_status_history` with its timestamp.

A customer may cancel while the order waits for its payment, is placed or is accepted; from `PREPARING` on only an admin may, because the food is already being cooked. A card payment goes back to the card when the order is cancelled or rejected; a cash order never charged anything.

Every move publishes one domain event. The six subscribers are independent: notifications write an in-app message, the demo progression schedules the next move, the delivery starts the courier, the loyalty rewards count the points, the payments return the money, and the open order page gets the new status. A failing subscriber is logged and does not break the others or the request.

For the demo the restaurant answers by itself: the order is accepted about four seconds after it is placed, the kitchen starts cooking four seconds later, and cooking takes the restaurant's average preparation time. The last leg belongs to the courier: once the order is `DELIVERING`, the `delivery` module rides the real route and marks the order delivered when it arrives. One order minute is `ORDER_MINUTE_SECONDS` real seconds (2 by default), so a whole order finishes in about a minute. Set `ORDER_AUTO_PROGRESS=false` to switch the progression off and move the statuses by hand; the e2e tests run with it off. A pickup order stops at `READY` and waits for the customer.

The notification for each status is built by its own small factory class (Factory Method), so the wording of a status lives in one place and a new status only needs a new factory.

### The courier ride

When an order turns `DELIVERING`, the `delivery` module asks the `geo` module for the road from the restaurant to the address and rides it: a `CourierRun` knows where the courier is at any moment, a one-second timer pushes that position to `GET /orders/:id/courier` and the order is marked delivered at the end. The ride takes the route's own travel time compressed by `ORDER_MINUTE_SECONDS`, so it matches the rest of the demo. Open orders that were already on their way pick up where they were when the API restarts.

### Routes and addresses

A route between two points comes from a `Router` port. The OSRM adapter asks a routing server for the real road geometry; when `OSRM_URL` is empty or OSRM does not answer in time, the straight-line router takes over with the same 1.3 detour factor the delivery estimates use, so the app always works without OSRM.

`.env.example` points `OSRM_URL` at the public demo server of the OSRM project. It is free for light use and promises nothing, so the API remembers the route of an order instead of asking again, names itself with `OSM_USER_AGENT` and the map credits OSRM. The automated tests never call it.

#### Your own routing server, if you want one

OSRM is in `compose.yml` behind the `osrm` profile, so it never starts by accident. Preparing its data takes one evening of disk and patience:

```bash
mkdir -p osrm && cd osrm
curl -O https://download.geofabrik.de/europe/ukraine-latest.osm.pbf
brew install osmium-tool
osmium extract -b 23.90,49.76,24.16,49.95 -o lviv.osm.pbf ukraine-latest.osm.pbf
cd ..
docker compose run --rm --entrypoint osrm-extract osrm -p /opt/car.lua /data/lviv.osm.pbf
docker compose run --rm --entrypoint osrm-partition osrm /data/lviv.osrm
docker compose run --rm --entrypoint osrm-customize osrm /data/lviv.osrm
docker compose --profile osrm up -d osrm
```

Then change `OSRM_URL` in `.env` to `http://localhost:5000` and restart the API. Without osmium you can run the same three steps on the whole Ukraine file, but it needs much more memory and time. The `osrm/` folder is not in the repository.

Address search goes through the backend, never from the browser: `GET /api/places?q=...` asks Nominatim inside a Lviv bounding box, sends a proper `User-Agent` from `OSM_USER_AGENT`, keeps at least 1.1 seconds between calls and caches every answer for an hour, as the Nominatim usage policy asks. It asks for English names, so the results read like the rest of the app, and drops the parts that stayed in Ukrainian.

### Catalog data

The seed holds fifteen real places in central Lviv. The data is for this course project only and can differ from what the restaurants offer today.

- Nine places came first. Their dishes and prices come from their public menus on Glovo, Bolt Food and their own sites, some from the same chain in other cities. Their coordinates and some of their opening hours are approximate.
- Khinkalnia, Na Mangal Kebab House, RAMEN MO, Tretie Mistse, Ayda and Avocado came later. Their dishes, prices and weights come only from their own sites, as published in December 2026. Their coordinates and opening hours come from OpenStreetMap, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- The descriptions are written for this project, and the "Leleka sets" are combos invented for the demo.

`photo` holds the name of a picture, such as `greek-salad`. The files and their authors live in the [web app](https://github.com/VitaliiDTS/prog-1-front#design); the API only checks that the name is lower-case words joined by dashes. The photos show similar food, not the dishes of these restaurants.

### Authentication

A session looks like `{ "accessToken": "...", "tokenType": "Bearer", "expiresIn": 86400, "user": { ... } }`. Send the token as `Authorization: Bearer <token>`.

Every route needs a token unless it is marked `@Public()`; the health check, the catalog, sign-up and sign-in are public. `@Roles('admin')` limits a route to certain roles: `customer`, `courier` or `admin`. A missing or invalid token gives 401, a wrong role gives 403.

Passwords are hashed with scrypt from `node:crypto`. Tokens are signed with HS256 and live for `JWT_TTL_SECONDS` (one day by default).

## Architecture

The backend is a modular monolith: one NestJS app and one database, split into modules with explicit boundaries.

```text
src/
├─ main.ts            entry point
├─ app.module.ts      root module
├─ app.setup.ts       /api prefix, CORS and validation, shared by main.ts and e2e tests
├─ health/            GET /api/health
├─ common/            env schema, Money, GeoPoint, auth decorators
├─ prisma/            PrismaService
├─ identity/          users, roles, sign-up and sign-in, guards
├─ catalog/           restaurants, menus and combo meals
├─ events/            in-process domain events
├─ geo/               routes and address search
├─ delivery/          the courier on its way
├─ payment/           the payment gateway port, the monobank and test bank adapters
├─ loyalty/           points, regular customers, Leleka Plus
├─ ordering/          cart quotes, checkout, orders and their lifecycle
├─ notification/      in-app notifications for order statuses
└─ review/            reviews and ratings
prisma/
├─ schema.prisma
├─ migrations/
└─ seed.ts
```

Modules:

| Module | Responsibility | Design patterns | Status |
| --- | --- | --- | --- |
| `common` | Env schema, Money, GeoPoint, delivery time and fee rules, Kyiv clock, auth decorators | | done |
| `prisma` | Database access | | done |
| `catalog` | Restaurants, menus, combo meals, favourites | Composite | done |
| `events` | Domain events | Observer | done |
| `identity` | Sign-up, sign-in, users and roles | | done |
| `geo` | Routes and address search | Adapter | done |
| `payment` | Card payments through monobank or the built-in test bank | Adapter | done |
| `loyalty` | Points, regular customers, Leleka Plus | | done |
| `ordering` | Orders and checkout | Facade, Builder, State, Strategy, Decorator | done |
| `delivery` | The courier ride and live tracking | Observer | done |
| `notification` | In-app notifications | Observer, Factory Method | done |
| `review` | Reviews and ratings | | done |

Inside a module: `*.controller.ts` → `*.service.ts` and facades → `domain/` (entities and patterns, no NestJS or Prisma) ← `infrastructure/` (Prisma repositories, adapters).

`.dependency-cruiser.cjs` enforces the boundaries:

- a module may only depend on the modules listed for it, so there are no cycles;
- subfolders such as `domain/` and `infrastructure/` are private to their module;
- `domain/` code depends only on its own domain folder and `common`, never on NestJS or Prisma;
- only `PrismaService` and `infrastructure/` code use the generated Prisma client.

## Roadmap

- [x] **v0.1** Project skeleton, Docker Compose, CI, module boundaries
- [x] Catalog with Prisma and the first migration
- [x] Sign-up, sign-in, JWT and roles
- [x] **v0.4** Checkout
- [x] Order lifecycle and notifications
- [x] **v0.6** Delivery and live tracking
- [x] Customer account and loyalty
- [x] **v0.8** Admin panel
- [x] **v1.0** End-to-end tests, documentation and deployment
