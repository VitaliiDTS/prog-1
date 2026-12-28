# The class diagram of the whole system

Every class of the API on one picture: 127 classes in twelve modules, with the relations between them. Open the picture in its own tab to read the names and the methods.

[![The class diagram of the whole system](class-diagram.svg)](class-diagram.svg)

The colours are the [legend of the patterns](README.md#the-colour-legend-of-the-class-diagrams). A white class has no role in a pattern. `Order` has two colours because it has two roles: it is the context of the State pattern and the product of the Builder.

Left out on purpose:

- the Nest modules, DTOs, zod schemas, errors and exception filters: they hold no logic of their own;
- the use of `Clock`, `Money`, `GeoPoint` and `PrismaService`: almost every class has it, and the lines would cover the rest;
- the web app: it is written as React components and functions, not as classes.

## How to read it

Start at `CheckoutFacade` in the middle and follow one order:

1. `OrderingController` calls the **Facade**. It asks `CatalogService` for the dishes, where a combo meal is a **Composite** priced like any dish, and `LoyaltyService` for the status of the customer.
2. `OrderValidator` checks the rules. The price comes from `BasePriceCalculator`, which takes the delivery fee from a delivery **Strategy**, wrapped into up to three **Decorators**.
3. `OrderBuilder` (**Builder**) puts the order together and refuses to build a wrong one.
4. A payment **Strategy** settles the order: cash at once, a card through `PaymentService` and the **Adapter** of the bank.
5. The order moves on only through its **State** classes, whoever moves it: the customer, the admin, the timers or the courier.
6. Every move is published to `DomainEvents` (**Observer**). Six subscribers react to it, and one of them writes a notification with a **Factory Method**.

The same classes, one module at a time and with the reasons behind each pattern, are in [patterns.md](patterns.md).
