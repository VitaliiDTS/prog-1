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
  participant L as LoyaltyService
  participant P as PriceCalculator chain
  participant R as OrderRepository
  participant B as Bank
  participant E as DomainEvents

  C->>W: opens /checkout
  W->>API: POST /orders/quote
  API->>F: quote(request, customerId)
  F->>CAT: findForOrdering(restaurantId)
  CAT-->>F: restaurant, dishes, prices
  F->>F: estimates the road, straight line x 1.3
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
  W->>API: POST /orders/:id/payment
  API->>B: open(purpose, total, return address)
  B-->>API: payment reference, page address
  API-->>W: the page of the bank
  W-->>C: sends the browser there
  C->>B: types the card and confirms
  B-->>C: back to /pay/return/:id
  C->>W: GET /pay/return/:id
  W->>API: POST /orders/:id/payment/check
  API->>B: check(payment reference)
  B-->>API: paid
  API->>R: updateStatus(PLACED)
  API->>E: publish(order.status-changed)
  E-->>C: a notification appears
```

The price uses an estimate of the road on purpose: it is fast, it needs no outside service, and the customer pays the same whether OSRM answers or not. The real road from OSRM is only for the map.

The price is worked out twice on purpose: once for the quote the customer sees, and once from the database when the order is created, so a changed price in the browser cannot reach the order.

The return to the site proves nothing by itself: the order is placed only after the server has asked the bank. The same question is asked every few seconds by `PaymentWatcher`, so the order also moves on when the customer closes the page of the bank.

## The money goes back

```mermaid
sequenceDiagram
  autonumber
  actor A as Customer or admin
  participant S as OrderingService
  participant E as DomainEvents
  participant R as OrderRewards
  participant P as OrderPayments
  participant PS as PaymentService
  participant W as PaymentWatcher
  participant B as Bank

  A->>S: cancels or rejects a paid order
  S->>E: publish(order.status-changed)
  E-->>R: CANCELLED or REJECTED
  R->>R: gives the spent points back
  E-->>P: CANCELLED or REJECTED
  P->>S: returnMoney(orderId)
  S->>PS: giveBack(order)
  PS->>B: refund(payment reference, amount)
  alt the bank answers
    B-->>PS: done
    PS->>PS: the payment is REFUNDED
  else the bank does not answer
    P->>W: watch(refund of the order)
    loop until it succeeds, also after a restart
      W->>S: returnMoney(orderId)
    end
  end
```

An order that was never paid for takes the same path: the open payment is withdrawn at the bank, so nobody can pay for a cancelled order. If the customer manages to pay at that very moment, the next attempt sees a paid payment and returns it.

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
