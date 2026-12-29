# GRASP, SOLID, DRY, KISS and YAGNI in this code

## GRASP

| Principle | Where | Why it is there |
| --- | --- | --- |
| Information Expert | `Order`, `ComboMeal`, `LoyaltyAccount` | The class that holds the data answers the question: `order.foodSubtotal()` sums its own lines, `ComboMeal.price()` knows its parts and its discount, `LoyaltyAccount.spendable(gross)` knows the balance and the cap |
| Creator | `OrderBuilder`, `CheckoutFacade` | The builder creates the `Order` because it gathers everything the order needs; the facade creates the builder because it holds the request |
| Controller | `OrderingController`, `AdminOrderController`, `AdminCatalogController` | One thin HTTP layer per use case group: parse, call a service, map a DTO, nothing else |
| Low Coupling | `DomainEvents` | Six subscribers react to a status change and the code that moves the order knows none of them |
| High Cohesion | the module list | Each module owns one subject; `.dependency-cruiser.cjs` fails the build when something reaches outside it |
| Polymorphism | `OrderState`, `DeliveryOption`, `PaymentStrategy`, `MenuComponent` | Behaviour that varies by type lives in the type, not in a `switch` |
| Indirection | `Router`, `PaymentGateway`, the repositories | Abstract classes between the domain and the world outside it |
| Pure Fabrication | `CheckoutFacade`, `OrderValidator`, `PriceCalculator` | Nothing in the domain is called a "facade" or a "validator"; these exist to keep the entities clean |
| Protected Variations | `RoutingService` | OSRM going away changes nothing above the port: the straight-line router answers instead |

## SOLID

**Single responsibility.** `OrderingService` moves orders, `CheckoutFacade` creates them, `OrderProgress` runs the demo clock, `DeliveryService` rides the courier, `OrderNotifications` writes messages. Each one has a single reason to change, and the controllers have none of their own.

**Open/closed.** A new delivery option is a new `DeliveryOption` subclass; a new price change is a new `PriceCalculatorDecorator`; a new notification is a new `OrderNotificationFactory`. None of them edits the class that uses them. The one place that still needs a line is the map that picks the class — a deliberate trade for a project this size.

**Liskov.** Every `DeliveryOption` answers a fee, an ETA and a surcharge, including `Pickup` with its zero fee; every `OrderState` answers the full action list, refusing what it cannot do by throwing the same `IllegalOrderTransitionError` the base class throws. A subclass never narrows what the caller may ask.

**Interface segregation.** The ports are small: `Router.route(from, to)`, `PaymentGateway` with four methods, `FavoriteRepository` with three methods. The catalog has two ports: `CatalogRepository` reads and `CatalogEditor` writes, so the services customers use cannot even see a method that changes a menu. `ordering` is given `LoyaltyService` but only ever calls `statusFor`, `spend`, `refund` and `award`; the DTO it receives, `LoyaltyStatus`, has three fields and no behaviour.

**Dependency inversion.** The domain depends on abstract classes, the Nest module binds the implementation:

```ts
{ provide: OrderRepository, useClass: PrismaOrderRepository }
{ provide: Router, useExisting: RoutingService }
{ provide: PaymentRepository, useClass: PrismaPaymentRepository }
```

`RoutingService` is itself a `Router`: it asks OSRM and falls back to the straight line. The payment gateway is chosen by a factory, because it depends on whether there is a bank token.

The unit tests bind their own fakes instead, which is why 307 of them run with no database at all.

## DRY, KISS and YAGNI

**DRY.** One rule lives in one place. `standardDeliveryFee()` is used by the catalog (`Restaurant.estimateDelivery()`), `StandardDelivery` and `ExpressDelivery`; `CheckoutFacade.quote()` and `CheckoutFacade.placeOrder()` take the price from the same private `price()` method, so the cart and the order can never disagree.

**KISS.** The simplest thing that does the job. `DomainEvents` is a map of handlers inside one process, not a message broker; `OrderValidator` is one class with two methods, not a chain of handlers.

**YAGNI.** Nothing is built before it is needed. There are no microservices, no CQRS and no courier app, because the assignment does not ask for them. The list below is the same principle in detail.

## What was deliberately left simple

- No CQRS, no event sourcing, no hexagonal ports between modules: the dependency rules already keep the direction straight.
- No Singleton: a Nest provider is one instance per application anyway, and the tests can replace it.
- No Chain of Responsibility for the checkout rules: there are five, they always all run, and `OrderValidator` with two methods says that more plainly.
- The payment is charged at once and returned on a cancellation. Holding the money and capturing it on delivery would be closer to a large service, but it adds one more state to every payment.
- The server asks the bank about open payments instead of waiting for a webhook. A webhook needs a public address, and the project also has to work on localhost.
