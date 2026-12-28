# Architecture

## The style: a modular monolith

One NestJS application, one database, one deployment. The code is split into modules that depend on each other in one direction only, so each one could be lifted out later without untangling it first.

```mermaid
flowchart TD
  review[review] --> ordering
  review --> catalog
  review --> delivery
  notification[notification] --> ordering
  notification --> loyalty
  notification --> events
  delivery[delivery] --> ordering
  delivery --> catalog
  delivery --> geo
  delivery --> events
  ordering[ordering] --> catalog
  ordering --> geo
  ordering --> payment
  ordering --> loyalty
  ordering --> events
  loyalty[loyalty] --> payment
  loyalty --> events
  identity[identity] --> prisma
  catalog[catalog] --> prisma
  payment[payment] --> prisma
  geo[geo] --> common
  events[events] --> common
  prisma[prisma] --> common
  common[common]
```

| Module | What it owns | Patterns |
| --- | --- | --- |
| `common` | Money, GeoPoint, the Kyiv clock, delivery time and fee rules, the env schema, auth decorators | |
| `prisma` | The database client | |
| `identity` | Sign-up, sign-in, JWT, roles, the profile | |
| `catalog` | Restaurants, menus, combo meals, favourites, the rating | Composite |
| `geo` | The road route and the address search | Adapter |
| `payment` | Card payments: monobank, the built-in test bank, refunds | Adapter |
| `events` | The in-process domain event bus | Observer |
| `loyalty` | Points, regular customers, Leleka Plus | |
| `ordering` | The cart quote, checkout, the order and its lifecycle | Facade, Builder, State, Strategy, Decorator |
| `delivery` | The courier ride and the live stream | Observer |
| `notification` | In-app notifications | Observer, Factory Method |
| `review` | One review per delivered order | |

## The layers inside a module

```text
*.controller.ts     HTTP: zod schemas, DTOs, no rules
*.service.ts        the use cases of the module
*.facade.ts         one entry point over several subsystems (ordering only)
domain/             entities, value objects, the patterns — no NestJS, no Prisma
*.repository.ts     an abstract class: the port the domain is given
*.editor.ts         the writing half of that port (catalog only)
infrastructure/     the Prisma repositories and the HTTP adapters
```

A controller never touches a repository directly, and `domain/` never imports a framework, so every rule can be unit tested with plain objects.

## The rules, and what enforces them

`.dependency-cruiser.cjs` holds the allowed list above and four more rules:

- **module boundaries** — a module may import only the modules listed for it, which also makes a cycle impossible;
- **module internals** — only the root files of another module may be imported; `domain/` and `infrastructure/` are private, so a module may expose a narrow door (`geo/router.port.ts` re-exports `Route`, `catalog/catalog.rating.ts` re-exports `Rating`);
- **pure domain** — `domain/` may import only its own domain folder and `common`;
- **generated client** — the Prisma client is only for `prisma/` and `*/infrastructure/`;
- **no circular** — no cycles anywhere.

`npm run depcruise` fails the build on a violation, and CI runs it on every push. At the time of writing: 208 modules, 832 dependencies, no violations.

## How a module talks to another one

Three ways, in order of preference:

1. **A domain event** (`events`): the publisher knows nothing about the subscribers. The order lifecycle uses this — notifications, the demo progression, the courier ride, the loyalty points and the payments all listen to `order.status-changed`.
2. **An injected service of a module it is allowed to see**: `ordering` asks `catalog` for a menu snapshot and `loyalty` for the customer's status.
3. **A port with an adapter**: `geo` has `Router`, `payment` has `PaymentGateway`. The outside world sits behind an abstract class, so a missing OSRM or a missing bank token only means another implementation answers.

## Running it

Everything is in the API README: Docker Compose for PostgreSQL and Mailpit, `npm run db:migrate`, `npm run db:seed`, `npm run start:dev`, and the same checks CI runs — typecheck, lint, depcruise, db:check, unit tests, e2e tests, build.
