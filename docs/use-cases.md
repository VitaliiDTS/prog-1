# Use cases

## The actors

| Actor | Who it is | What it can do |
| --- | --- | --- |
| Guest | anybody with the link | Browses restaurants, menus and reviews, filters and searches, picks a delivery address, fills a cart |
| Customer | a signed-in guest | Everything a guest can do, plus checkout, payment, live tracking, notifications, favourites, repeat order, reviews, points and Leleka Plus |
| Admin | the staff account | The board of every order and the steps it can take, adding and changing restaurants, menu sections, dishes and combo meals, opening hours, pausing a restaurant, dish availability, the people list |
| The system | timers and the courier simulation | Moves a demo order on, rides the courier along the route, writes notifications |
| Bank | monobank acquiring, or the built-in test bank when there is no token | Takes the card on its own page, says whether it was paid, returns the money |
| OSRM and Nominatim | public OpenStreetMap services | The road route and the address search; the app answers without them |

A courier is not an actor in this project: the ride is simulated, as the brief allows.

```mermaid
flowchart LR
  G([Guest]):::actor
  C([Customer]):::actor
  A([Admin]):::actor
  S([System: timers, courier simulation]):::actor

  subgraph CAT[Catalog]
    UC1(Browse restaurants, menus and reviews)
    UC2(Filter and search)
    UC3(Choose the delivery address)
  end
  subgraph ORD[Ordering and the account]
    UC4(Fill the cart)
    UC5(Price the cart and the ETA)
    UC6(Place the order)
    UC7(Pay on the page of the bank)
    UC8(Follow the courier on the map)
    UC9(Get notifications)
    UC10(Cancel the order)
    UC11(Repeat an order)
    UC12(Save a favourite)
    UC13(Review a delivered order)
    UC14(Spend points, buy Leleka Plus)
  end
  subgraph ADM[Admin]
    UC15(Move an order on)
    UC16(Opening hours, pause a restaurant)
    UC17(Dish availability)
    UC18(See the people)
    UC19(Add and change restaurants)
    UC20(Build the menu: sections, dishes, combos)
  end
  B([Bank]):::ext
  M([OSRM, Nominatim]):::ext

  C -. "a customer can do everything a guest can" .-> G
  G --- UC1
  G --- UC2
  G --- UC3
  G --- UC4
  C --- UC6
  C --- UC8
  C --- UC9
  C --- UC10
  C --- UC11
  C --- UC12
  C --- UC13
  C --- UC14
  UC6 -. include .-> UC5
  UC7 -. extend .-> UC6
  UC11 -. include .-> UC4
  A --- UC15
  A --- UC16
  A --- UC17
  A --- UC18
  A --- UC19
  A --- UC20
  S --- UC15
  S --- UC8
  UC7 --- B
  UC14 --- B
  UC8 --- M
  UC3 --- M
  UC19 --- M

  classDef actor fill:#ffffff,stroke:#141b34,stroke-width:1px
  classDef ext fill:#fff2a8,stroke:#141b34,stroke-width:1px
```

## Place an order

1. The customer fills the cart on a restaurant page and opens `/checkout`.
2. The web app asks `POST /orders/quote`. `CheckoutFacade` checks the restaurant is open, every dish is available, the address is inside the delivery radius and the cart reaches the minimum order, then prices all three delivery options and applies the customer's loyalty.
3. The customer picks a delivery option, a payment method and whether to spend points, and sends `POST /orders`.
4. The server prices the cart again from the database — it never trusts a price from the browser — builds the order through `Order.builder()`, writes it with its line and price snapshot, and spends the points.
5. Cash: the order is `PLACED` at once. Card: it waits in `PENDING_PAYMENT`, the customer pays on the page of the bank, and the order is `PLACED` once the bank confirms it to the server. An order that is not paid for within 15 minutes is cancelled and the points come back.
6. Every status change publishes a domain event, so a notification appears and the demo progression schedules the next step.

## Follow the delivery

1. The order page asks `GET /orders/:id/delivery` for the restaurant, the destination and the road route.
2. MapLibre draws the route with a marker at each end.
3. When the order reaches `DELIVERING`, `DeliveryService` starts a `CourierRun` and the page opens the SSE stream `GET /orders/:id/courier`; a green marker walks the line.
4. On arrival the courier finishes the order itself: the ride calls `order.deliver(...)`, which closes the order as `DELIVERED` and gives the customer their points.

## Review a delivered order

1. The customer opens a delivered order and sees the review form.
2. `POST /orders/:id/review` checks through `OrderingService.view` that the order is theirs, that it is `DELIVERED` and that it has no review yet — otherwise 409.
3. The restaurant's average and count change at once, on the card and on the restaurant page, because the catalog aggregates the reviews table.

## Add a restaurant

1. The admin opens `/admin/restaurants/new`, fills the form and finds the address through `GET /places`, so the restaurant gets real coordinates for the delivery radius, the ETA and the courier.
2. `POST /admin/restaurants` checks every field and the cuisines, and answers with the messages of the wrong fields next to them. The new restaurant is paused.
3. The admin adds sections, then dishes, then combo meals from those dishes. `MenuAdminService` checks that the section and the parts belong to this restaurant and asks `ComboMeal.canContain` before a combo takes another component.
4. The admin presses "Take orders" and customers can order.
