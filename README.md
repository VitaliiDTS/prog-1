# Food Delivery — Backend

Course project for "Software Documentation and Design Patterns" at Lviv Polytechnic National University (project 8, food delivery service).

The project lives in two repositories:

| Repository | Contents |
| --- | --- |
| **prog-1** (this one) | NestJS REST API, database, local infrastructure |
| [prog-1-front](https://github.com/VitaliiDTS/prog-1-front) | Next.js web app |

## Tech stack

- Node.js 24 LTS (22.12 or newer), TypeScript 6
- NestJS 12 (ESM), Vitest, Supertest
- PostgreSQL 18 in Docker, Prisma ORM 7 with the `pg` driver adapter
- Zod schemas for configuration and request validation
- Mailpit as a local SMTP server for notifications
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

The seed also creates an admin from `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env`. Before you deploy anywhere, replace `JWT_SECRET` with a random value, for example from `openssl rand -base64 48`.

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
| `npm run db:deploy` | Applies migrations to the database |
| `npm run db:migrate` | Creates a migration after a schema change |
| `npm run db:check` | Fails if the migrations and `schema.prisma` disagree |
| `npm run db:seed` | Fills the catalog with nine real restaurants in Lviv and creates the admin |
| `npm run db:studio` | Opens Prisma Studio |

CI runs the same checks (`.github/workflows/ci.yml`).

## API

All routes start with `/api`.

| Method | Route | Description |
| --- | --- | --- |
| GET | `/health` | Health check |
| GET | `/cuisines` | Cuisines for the catalog filter |
| GET | `/restaurants` | Restaurants with `opensAt`, `closesAt` and `isOpen` (open right now, Kyiv time). Filters: `cuisine` (slug), `priceLevel` (1–3), `q` (name). With `lat` and `lng` each restaurant gets a delivery estimate with `etaMinutes` and `fee`, and `maxEta` and `sort=eta` become available |
| GET | `/restaurants/:id` | A restaurant with its menu. Dishes have `weightGrams`; combo prices and weights come from the Composite. Accepts `lat` and `lng` |
| POST | `/auth/register` | Creates a customer account. Body: `email`, `password` (8–128 characters), `name`, optional `phone`. Returns a session |
| POST | `/auth/login` | Body: `email`, `password`. Returns a session |
| GET | `/auth/me` | The signed-in user |
| GET | `/users` | All users, admins only |

Money is returned as a decimal string in UAH, for example `"185.00"`.

Standard delivery costs 29 UAH for the first kilometre of road and 10 UAH for each kilometre after it. The road distance is the straight line times 1.3.

### Catalog data

The seed holds nine real places in central Lviv. Dishes and prices come from their public menus on Glovo, Bolt Food and their own sites, some from the same chain in other cities, so they can differ from today's prices in Lviv. Coordinates and some opening hours are approximate. The "Leleka sets" are combos invented for the demo. The data is for this course project only.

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
└─ catalog/           restaurants, menus and combo meals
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
| `catalog` | Restaurants, menus, combo meals | Composite | done |
| `events` | Domain events | | planned |
| `identity` | Sign-up, sign-in, users and roles | | done |
| `geo` | Routes via OSRM | Adapter | planned |
| `payment` | Payments via a mock bank | Adapter | planned |
| `loyalty` | Bonus points, regular customers, premium | | planned |
| `ordering` | Orders and checkout | Facade, Builder, State, Strategy, Decorator | planned |
| `delivery` | Dispatch, courier assignment, tracking | Observer, Strategy | planned |
| `notification` | In-app and email notifications | Observer, Factory Method | planned |
| `review` | Reviews and ratings | | planned |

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
- [ ] **v0.4** Checkout
- [ ] Order lifecycle and notifications
- [ ] **v0.6** Delivery and live tracking
- [ ] Customer account and loyalty
- [ ] **v0.8** Admin panel
- [ ] **v1.0** Integration tests and API docs
