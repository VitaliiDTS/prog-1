# The design patterns

Nine GoF patterns, each one because the code is better with it. All of them on one picture: [class-diagram.md](class-diagram.md). The colours follow the [legend](README.md#the-colour-legend-of-the-class-diagrams): one pattern, one colour, ordinary classes white.

| Pattern | Where | What it solves | Without it |
| --- | --- | --- | --- |
| Composite | `catalog/domain` | A combo meal is a dish made of dishes, priced and checked like any other | A second code path for combos everywhere a dish is used |
| Facade | `ordering/checkout.facade.ts` | One entry to the catalog, the rules, the price, the loyalty and the payment | The controller would orchestrate five subsystems |
| Builder | `ordering/domain/order.ts` | An order has 11 parts and invariants ("pickup means no address") | A constructor with eleven arguments and checks spread around |
| State | `ordering/domain/order.ts` | Nine statuses and eleven actions; each state allows only what makes sense | A 99-cell switch repeated for every action |
| Strategy | `ordering/domain/delivery-option.ts`, `ordering/payment-strategies.ts` | Delivery and payment are chosen by the customer and differ in price, time and flow | `if (type === 'EXPRESS')` in the price, the ETA and the checkout |
| Decorator | `ordering/domain/loyalty-pricing.ts` | Three price changes, applied in order, each one leaving a named line | One method that knows every discount and their order |
| Adapter | `geo/infrastructure`, `payment/infrastructure` | OSRM and the banks speak their own shapes | The domain would carry metres, `[lng, lat]`, kopecks and the statuses of one particular bank |
| Observer | `events/domain-events.ts` | One status change feeds notifications, the demo progression, the ride, the points and the refunds | Every method that moves an order would call all of them by hand |
| Factory Method | `notification/notification-factory.ts` | Each status writes its own notification | A switch over nine statuses inside the notification service |

## catalog: Composite

A menu section holds components. A component is either a dish or a combo meal, and a combo holds parts that are components again, so a combo can contain a combo. `price()` and `isAvailable()` are the operations the whole tree answers.

```mermaid
classDiagram
  direction LR
  class MenuSection {
    +components
  }
  class MenuComponent {
    <<abstract>>
    +id
    +name
    +price() Money
    +isAvailable() boolean
  }
  class MenuItem {
    +price() Money
    +isAvailable() boolean
  }
  class ComboMeal {
    +parts
    +add(component, quantity)
    +canContain(component) boolean
    +fullPrice() Money
    +price() Money
    +isAvailable() boolean
  }
  MenuSection o-- MenuComponent
  MenuComponent <|-- MenuItem
  MenuComponent <|-- ComboMeal
  ComboMeal o-- MenuComponent : parts

  style MenuComponent fill:#a8e6e0
  style MenuItem fill:#a8e6e0
  style ComboMeal fill:#a8e6e0
```

A combo has no price of its own: it is the sum of its parts minus the discount. It is available only when every part is. The ordering module never asks what kind of component it is holding.

The tree must not have loops, so `add()` refuses a component for which `canContain()` is false: the combo itself, or anything that already includes it. The admin panel asks the same method before it saves a changed combo.

## ordering: Facade, Builder, State, Strategy, Decorator

```mermaid
classDiagram
  direction TB
  class CheckoutFacade {
    +quote(request, customerId) CartQuote
    +placeOrder(customerId, request) PlacedOrder
  }
  class OrderValidator {
    +beforePricing(...)
    +afterPricing(...)
  }
  class Order {
    +status
    +accept(prepMinutes, at)
    +startCooking(at)
    +markReady(at)
    +pickUp(at)
    +deliver(at)
    +cancel(role, reason, at)
  }
  class OrderBuilder {
    +customer(customerId)
    +restaurant(restaurantId)
    +addLine(line)
    +deliverTo(address)
    +quote(price, etaMinutes)
    +build() Order
  }
  class OrderState {
    <<abstract>>
    +status
    +accept(...)
    +cancel(...)
  }
  class PendingPayment
  class Placed
  class Accepted
  class Preparing
  class Ready
  class Delivering
  class Closed
  class DeliveryOption {
    <<abstract>>
    +fee(roadKm) Money
    +etaMinutes(...) number
    +surcharge() Money
  }
  class StandardDelivery
  class ExpressDelivery
  class Pickup
  class PaymentStrategy {
    <<interface>>
    +open(order, restaurantName) url
    +settle(order, at)
    +refund(order)
  }
  class CardOnlinePayment
  class CashOnDelivery
  class PriceCalculator {
    <<interface>>
    +calculate(context) PriceBreakdown
  }
  class BasePriceCalculator
  class PriceCalculatorDecorator {
    <<abstract>>
    #inner
    #decorate(price, context) PriceBreakdown
  }
  class RegularCustomerDiscount
  class FreeStandardDelivery
  class PointsPayment

  CheckoutFacade --> OrderValidator
  CheckoutFacade --> PriceCalculator
  CheckoutFacade --> OrderBuilder
  CheckoutFacade --> PaymentStrategy
  OrderBuilder ..> Order : build()
  Order *-- OrderState
  OrderState <|-- PendingPayment
  OrderState <|-- Placed
  OrderState <|-- Accepted
  OrderState <|-- Preparing
  OrderState <|-- Ready
  OrderState <|-- Delivering
  OrderState <|-- Closed
  DeliveryOption <|-- StandardDelivery
  DeliveryOption <|-- ExpressDelivery
  DeliveryOption <|-- Pickup
  PaymentStrategy <|.. CardOnlinePayment
  PaymentStrategy <|.. CashOnDelivery
  PriceCalculator <|.. BasePriceCalculator
  PriceCalculator <|.. PriceCalculatorDecorator
  PriceCalculatorDecorator o-- PriceCalculator : inner
  PriceCalculatorDecorator <|-- RegularCustomerDiscount
  PriceCalculatorDecorator <|-- FreeStandardDelivery
  PriceCalculatorDecorator <|-- PointsPayment

  style CheckoutFacade fill:#d9d9d9
  style OrderBuilder fill:#ffcc99
  style OrderState fill:#ff9999
  style PendingPayment fill:#ff9999
  style Placed fill:#ff9999
  style Accepted fill:#ff9999
  style Preparing fill:#ff9999
  style Ready fill:#ff9999
  style Delivering fill:#ff9999
  style Closed fill:#ff9999
  style DeliveryOption fill:#a8c8f0
  style StandardDelivery fill:#a8c8f0
  style ExpressDelivery fill:#a8c8f0
  style Pickup fill:#a8c8f0
  style PaymentStrategy fill:#a8c8f0
  style CardOnlinePayment fill:#a8c8f0
  style CashOnDelivery fill:#a8c8f0
  style PriceCalculator fill:#d4b8f0
  style BasePriceCalculator fill:#d4b8f0
  style PriceCalculatorDecorator fill:#d4b8f0
  style RegularCustomerDiscount fill:#d4b8f0
  style FreeStandardDelivery fill:#d4b8f0
  style PointsPayment fill:#d4b8f0
```

**Facade.** `CheckoutFacade` is the only thing the controller talks to. It asks the catalog for a priced snapshot of the cart, the validator for the rules, the decorator chain for the price, the loyalty for the customer's status, the builder for the order and a payment strategy for the money. It decides the order of the steps; the rules themselves live in the subsystems. What happens after that, the payment and the lifecycle, belongs to `OrderingService`.

**Builder.** `Order.builder()` returns an `OrderBuilder`, and `build()` is where the invariants are checked — a delivery order needs an address, a pickup order must not have one, there has to be at least one line. The order's fields are readonly afterwards, and the status only moves through the state classes.

**State.** Each status is a class. `Placed.accept(...)` is the only `accept` that works; everything else inherits a method that throws `IllegalOrderTransitionError`, which the exception filter turns into 409. The admin board, the demo progression and the courier ride all go through the same classes, so no caller can invent a transition.

```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT : card
  [*] --> PLACED : cash
  PENDING_PAYMENT --> PLACED : the bank confirms
  PENDING_PAYMENT --> CANCELLED : not paid in time or cancelled
  PLACED --> ACCEPTED : restaurant accepts
  PLACED --> REJECTED : restaurant rejects
  PLACED --> CANCELLED : customer or admin
  ACCEPTED --> PREPARING : cooking starts
  ACCEPTED --> CANCELLED : customer or admin
  PREPARING --> READY : ready
  PREPARING --> CANCELLED : admin
  READY --> DELIVERING : courier takes it
  READY --> DELIVERED : collected (pickup)
  READY --> CANCELLED : admin
  DELIVERING --> DELIVERED : arrived
  DELIVERING --> CANCELLED : admin
  DELIVERED --> [*]
  CANCELLED --> [*]
  REJECTED --> [*]
```

**Strategy.** `DeliveryOption` answers the fee, the ETA and the surcharge; `Pickup` is free and never needs an address. `PaymentStrategy` decides what placing an order means: `CardOnlinePayment` opens a page of the bank and lets the order through only when the bank says it is paid, `CashOnDelivery` places it at once and has nothing to return. Both are chosen by the customer at checkout and do not change afterwards — that is what separates them from State.

**Decorator.** The price is built by wrapping the base calculator:

```ts
PointsPayment(FreeStandardDelivery(RegularCustomerDiscount(BasePriceCalculator)))
```

Each layer sees the result of the one inside it and adds a named line to the breakdown, which is what the order page and the summary show. The order matters for `PointsPayment`: points can only pay for what is left after the other two, and the 30% cap is counted on that amount.

## geo and payment: Adapter

```mermaid
classDiagram
  direction LR
  class Router {
    <<abstract>>
    +route(from, to) Route
  }
  class OsrmRouter
  class StraightLineRouter
  class RoutingService
  class PaymentGateway {
    <<abstract>>
    +open(request) PaymentPage
    +check(paymentRef) PaymentState
    +withdraw(paymentRef)
    +refund(paymentRef, amount)
  }
  class PaymentGateways {
    +current
    +byProvider(provider) PaymentGateway
  }
  class PaymentService
  class MonobankGatewayAdapter
  class MonobankApi {
    +createInvoice(request)
    +invoiceStatus(invoiceId)
    +removeInvoice(invoiceId)
    +cancelInvoice(invoiceId, amount)
  }
  class MockBankGatewayAdapter
  class MockBankApi

  RoutingService --> Router
  Router <|-- OsrmRouter
  Router <|-- StraightLineRouter
  PaymentService --> PaymentGateways
  PaymentGateways o-- PaymentGateway
  PaymentGateway <|-- MonobankGatewayAdapter
  PaymentGateway <|-- MockBankGatewayAdapter
  MonobankGatewayAdapter --> MonobankApi
  MockBankGatewayAdapter --> MockBankApi

  style Router fill:#fff2a8
  style OsrmRouter fill:#fff2a8
  style PaymentGateway fill:#fff2a8
  style MonobankGatewayAdapter fill:#fff2a8
  style MockBankGatewayAdapter fill:#fff2a8
  style MonobankApi fill:#fff2a8
  style MockBankApi fill:#fff2a8
```

`OsrmRouter` turns `[lng, lat]`, metres and seconds into a `Route` of `GeoPoint`s, kilometres and minutes, and gives up after 2.5 seconds. When `OSRM_URL` is empty or OSRM fails, `RoutingService` falls back to `StraightLineRouter`, which draws the straight line times 1.3 — the app runs with no external service at all. 

The banks are the plainest case for the pattern. monobank counts in kopecks, calls a payment an invoice and has its own list of statuses; `MonobankGatewayAdapter` turns all of it into `Money` and three answers: waiting, paid or closed. A refused card is still "waiting", because monobank lets the customer try again on the same invoice. `MockBankGatewayAdapter` does the same for the built-in test bank. The module takes monobank when `MONOBANK_TOKEN` is set and the test bank otherwise, and nothing above the port knows which one it is.

## events, notification and delivery: Observer and Factory Method

```mermaid
classDiagram
  direction LR
  class DomainEvents {
    +on(type, handler)
    +publish(event)
  }
  class OrderEvents {
    +statusChanged(order, restaurantName, previous)
  }
  class OrderNotifications
  class OrderProgress
  class OrderRewards
  class OrderPayments
  class OrderStream
  class DeliveryService
  class OrderNotificationFactory {
    <<abstract>>
    +status*
    +create(event)* Notification
    #notification(event, title, body) Notification
  }
  class OrderPlaced
  class OrderDelivering
  class OrderDelivered

  OrderEvents --> DomainEvents
  DomainEvents <-- OrderNotifications : subscribes
  DomainEvents <-- OrderProgress : subscribes
  DomainEvents <-- OrderRewards : subscribes
  DomainEvents <-- OrderPayments : subscribes
  DomainEvents <-- OrderStream : subscribes
  DomainEvents <-- DeliveryService : subscribes
  OrderNotifications --> OrderNotificationFactory
  OrderNotificationFactory <|-- OrderPlaced
  OrderNotificationFactory <|-- OrderDelivering
  OrderNotificationFactory <|-- OrderDelivered

  style DomainEvents fill:#b9e4b0
  style OrderNotifications fill:#b9e4b0
  style OrderProgress fill:#b9e4b0
  style OrderRewards fill:#b9e4b0
  style OrderPayments fill:#b9e4b0
  style OrderStream fill:#b9e4b0
  style DeliveryService fill:#b9e4b0
  style OrderNotificationFactory fill:#d7b899
  style OrderPlaced fill:#d7b899
  style OrderDelivering fill:#d7b899
  style OrderDelivered fill:#d7b899
```

**Observer.** `DomainEvents` is the subject: `on(type, handler)` subscribes, `publish(event)` calls every subscriber and logs the ones that throw instead of failing the request. Six subscribers listen to the same status change and know nothing about each other: when an order is cancelled, one writes the message, one gives the points back, one returns the money and one tells the open order page.

**Factory Method.** `OrderNotificationFactory.create(event)` is the abstract factory method. Each status has its own subclass that decides the title and the text, and the shared `notification(...)` fills the common fields. `NotificationFactories` picks the subclass by status, so adding one is a new class and a line in the map, with nothing else to touch.

## loyalty and review

Neither needs a GoF pattern of its own. `loyalty` is a small service over a ledger table, and the pattern that makes the prices work (Decorator) lives in `ordering`, which may import `loyalty` — not the other way round, so there is no cycle.
