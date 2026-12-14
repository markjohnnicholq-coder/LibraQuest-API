# Diagrams (as built, SE1 v1.0.0)

| File | What it shows |
|---|---|
| `use-case.png` | The four actors (Player, Host, Admin, Library Game Hub) and what each can do with the API |
| `class.png` | The six models with their fields and associations, and the services that hold the game rules |
| `sequence.png` | One answer, `POST /sessions/:code/answers`, through every layer, the transaction and each error answer |
| `activity.png` | A whole game: lobby, start, each question, completed, close, and the Hub reading `/results` |
| `erd.png` | The six tables, their keys, UNIQUE and CHECK rules, and what happens on delete |
| `architecture.png` | The clients, the middleware and layers of the Render web service, and the PostgreSQL database |

Each PNG is drawn from a Mermaid source in `src/` with the same name. To change a diagram, edit its `.mmd` file and render it again, for example at https://mermaid.live or with the Mermaid CLI.
