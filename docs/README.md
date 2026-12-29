# Leleka documentation

Design notes for the course project. The class diagram of the whole system is an SVG; every other diagram is Mermaid, so GitHub renders it in the browser.

| Document | What is inside |
| --- | --- |
| [use-cases.md](use-cases.md) | The actors, the use case diagram and three key scenarios |
| [architecture.md](architecture.md) | The modular monolith, the layers inside a module and the rules a build step enforces |
| [class-diagram.md](class-diagram.md) | The class diagram of the whole system, with the patterns in colour |
| [patterns.md](patterns.md) | The nine GoF patterns: a class diagram per module, the problem each one solves and where it lives |
| [sequences.md](sequences.md) | Checkout, the refund and live tracking, step by step |
| [database.md](database.md) | The ER diagram and the tables |
| [principles.md](principles.md) | GRASP, SOLID, DRY, KISS and YAGNI against concrete classes |
| [deploy.md](deploy.md) | Putting the database, the API and the web app on Railway |
| [screenshots/](screenshots) | The screens of the running app |

The two READMEs cover running the project: [the API](../README.md) and [the web app](https://github.com/VitaliiDTS/prog-1-front#readme).

## The colour legend of the class diagrams

One pattern, one colour; a class with no pattern role stays white.

| Pattern | Colour | HEX |
| --- | --- | --- |
| Factory Method | brown | `#d7b899` |
| Observer | green | `#b9e4b0` |
| Builder | orange | `#ffcc99` |
| State | red | `#ff9999` |
| Strategy | blue | `#a8c8f0` |
| Decorator | purple | `#d4b8f0` |
| Composite | turquoise | `#a8e6e0` |
| Facade | grey | `#d9d9d9` |
| Adapter | yellow | `#fff2a8` |
