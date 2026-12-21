# Sequences

## Checkout with a card, points and Leleka Plus

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  participant W as Web app
  participant API as OrderingController
  participant F as CheckoutFacade
  participant CAT as CatalogService
  participant GEO as RoutingService
  participant L as LoyaltyService
  participant P as PriceCalculator chain
  participant R as OrderRepository
  participant B as Mock bank
  participant E as DomainEvents

  C->>W: opens /checkout
  W->>API: POST /orders/quote
  API->>F: quote(request, customerId)
  F->>CAT: findForOrdering(restaurantId)
  CAT-->>F: restaurant, dishes, prices
  F->>GEO: route(restaurant, address)
  GEO-->>F: road km, minutes
  F->>L: statusFor(customerId)
  L-->>F: points, regular, plus
  F->>P: calculate(context) for each option
  P-->>F: price with its adjustments
  F-->>W: three options, the loyalty, the points that fit
  C->>W: picks express, card, spends points
  W->>API: POST /orders
  API->>F: placeOrder(customerId, request)
  F->>F: validate, price again from the database
  F->>R: create(order PENDING_PAYMENT)
  F->>L: spend(customerId, orderId, points)
  F-->>W: order id, needs payment
  W-->>C: /pay/[id]
  C->>W: approves on the test bank page
  W->>API: POST /orders/:id/payment
  API->>B: charge(reference, total)
  B-->>API: approved
  API->>R: updateStatus(PLACED)
  API->>E: publish(order.status-changed)
  E-->>C: a notification appears
```

The price is worked out twice on purpose: once for the quote the customer sees, and once from the database when the order is created, so a changed price in the browser cannot reach the order. A declined payment cancels the order and gives the points back.

## Live tracking

```mermaid
sequenceDiagram
  autonumber
  actor C as Customer
  participant W as Order page
  participant API as DeliveryController
  participant D as DeliveryService
  participant E as DomainEvents
  participant O as Order
  participant N as Notifications

  W->>API: GET /orders/:id/delivery
  API-->>W: restaurant, destination, route
  W->>W: MapLibre draws the route and the markers
  E-->>D: order.status-changed DELIVERING
  D->>D: starts a CourierRun along the route
  W->>API: GET /orders/:id/courier (SSE)
  loop every tick until the end
    D-->>W: the courier position
    W->>W: moves the green marker
  end
  D->>O: deliver(now)
  O-->>D: DELIVERED
  D->>E: publish(order.status-changed)
  E-->>N: writes "Delivered"
  E-->>C: the page swaps to "Delivered. Enjoy it!"
```

The ride is the one that finishes the order: the demo progression stops at `READY`, and `CourierRun.positionAt(now)` walks the polyline at 25 km/h compressed by `ORDER_MINUTE_SECONDS`, never faster than 15 seconds end to end so the map has something to show.
