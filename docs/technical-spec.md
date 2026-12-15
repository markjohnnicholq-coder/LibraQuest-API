# Technical specification: LibraQuest API

Version 1.0.0, SE1 final build. Developer: Mark John Nichol R. Quezon (markjohnnicholq-coder), BSCS 3-2. Group: Team 5 (LibraQuest).

## 1. Purpose and scope

LibraQuest is a tournament game for the SorSU Bulan Campus library.
- A **host** prepares a question set about library knowledge (the Dewey Decimal classes, library rules, finding books), then runs a game from it.
- **Players** join from their phones with a six-digit join code and answer each question while it is on screen.
- The server measures every answer and gives stars for fast, correct answers. The leaderboard ranks the players by stars.
- When a game ends, the **Library Game Hub** reads its results (every player, who completed it, and the podium) from `GET /results` with its own key.

SE1 covers the backend only:
- the REST API (Express 5, Node.js 22) and its PostgreSQL database;
- accounts and roles, and the question bank;
- gameplay with server-side scoring;
- the Hub Contract endpoints and the API documentation;
- automated tests and the deployment on Render.

SE2 will add the frontend, using this API as it is: the player's phone screens, the host's dashboard and game screen, and the admin pages. See [se2-handoff.md](se2-handoff.md).

## 2. Architecture

![Architecture](diagrams/architecture.png)

A request goes through the middleware in a fixed order (`src/app.js`):
1. `trust proxy`, `morgan` (one log line), `helmet` (safe headers), `cors` (only the origins in `CORS_ORIGINS`) and `express.json`.
2. The open Hub endpoints (`/health`, `/game-info`, `/results` behind `X-Hub-Key`) and the docs (`/openapi.json`, `/docs/`) come first.
3. `currentUser` reads the Bearer token and loads the account fresh from the database into `req.user`.
4. A route runs its guard (`requireUser(...roles)`), its validation rules and `validate`, then its controller.
5. The controller calls one service function, and the service uses repositories to reach the database.
6. Anything thrown ends in `errorHandler`, which answers in one shape: `{ "error": { "code", "message" } }`.

| Layer | Folder | Responsibility | Never |
|---|---|---|---|
| Routes | `src/routes` | One line per endpoint: verb, path, guard, rules, `validate`, controller | Hold logic or touch the database |
| Validators | `src/validators` | The shape of a good request, read off the migrations: types, lengths, patterns, allowed values; `matchedData` keeps only checked fields | Ask the database |
| Controllers | `src/controllers` | Read the validated input, call one service function, choose the status code, turn rows into JSON (`toJson`) | Hold game rules or write SQL |
| Services | `src/services` | The rules of the game: who may do what, the order of checks, transactions, scoring (`pointsFor`), ranking. They say no by throwing an `AppError` | Touch `req` or `res` |
| Repositories | `src/repositories` | The only code that queries a table; it returns rows, counts or null | Decide that something is an error |
| Models | `src/models` | The Sequelize view of each table and the associations of the ERD; one shared connection pool | Hold column rules (those live in the migrations) |

## 3. Data

The database has six tables: `users`, `question_sets`, `questions`, `game_sessions`, `players` and `answers`. Every column is described in [data-dictionary.md](data-dictionary.md).

![ERD](diagrams/erd.png)

The database enforces these rules by itself, even if the code has a bug. `src/errors/constraint-map.js` turns each one a client can hit into a clear answer:

| Rule in the database | What it guarantees | The client hears |
|---|---|---|
| `users.school_id` UNIQUE | One account per school ID | 409 `SCHOOL_ID_TAKEN` |
| `users.email` UNIQUE | One account per email | 409 `EMAIL_TAKEN` |
| `game_sessions.join_code` UNIQUE + `ck_game_sessions_join_code_six_digits` | Every game has its own six-digit code | The server picks another code (no client error) |
| `ck_game_sessions_status_valid` | Status is only LOBBY, ACTIVE or CLOSED | (never reached: the service checks first) |
| `uq_players_one_seat_per_account` | One seat per account per game (rejoin gets the same seat) | 200 with the existing seat |
| `uq_players_nickname_per_session` | No two players share a nickname in a game | 409 `NICKNAME_TAKEN` |
| `uq_answers_one_per_question` | One answer per player per question, even for two requests at once | 409 `ALREADY_ANSWERED` |
| `ck_players_total_stars_not_negative`, `ck_answers_stars_earned_not_negative` | Stars are never negative | (never reached) |
| `game_sessions.question_set_id` ON DELETE RESTRICT | A set that a game used cannot be deleted | 409 `QUESTION_SET_IN_USE` |
| `players.user_id`, `question_sets.host_id`, `game_sessions.host_id` ON DELETE RESTRICT | Game history survives: an account with games cannot be deleted | 409 `CONFLICT` |
| `players.session_id`, `answers.*`, `questions.set_id` ON DELETE CASCADE | Seats, answers and questions go with their parent | (no error) |

## 4. Security

| Concern | Decision |
|---|---|
| Passwords | Hashed with bcrypt (bcryptjs, cost 10). `password_hash` is left out of every query by the model's default scope, and `toJson` never sends it. A password must be 8 to 72 characters, with a letter and a number. |
| Login and tokens | `POST /auth/login` answers a JWT (HS256, signed with `JWT_SECRET`, valid 1 hour). A wrong password and an unknown school ID get the same 401 `INVALID_CREDENTIALS`, and take the same time: an unknown ID is compared against a dummy hash. A forged, damaged or expired token is 401 `INVALID_TOKEN`. |
| Roles | PLAYER, HOST and ADMIN. Registering always makes a PLAYER; only an admin changes roles (`PATCH /users/{id}/role`), and never their own. The role is read fresh from the database on every request, so a change counts at once. Hosts may touch only their own sets and games; admins may touch all. |
| Input | Every body, path and query value passes express-validator rules first. Only checked fields reach the service (`matchedData`), so a client cannot set `role`, `position` or `host_id`. `?sort=` must be a listed column, because a column name cannot be a bound parameter. Uploads: one PNG or JPEG, at most 1 MB, with a file name the server chooses. |
| Your game's trust boundary | The server decides the time and the score. An answer carries only `question_id` and `choice_id`. The server stores `question_started_at`, measures the answer when it arrives, and computes the stars itself, so a client cannot claim a faster time or more stars. The current question is sent without the correct choice. |
| Browsers (CORS) | Only the origins listed in `CORS_ORIGINS` get `Access-Control-Allow-Origin`; never `*`. helmet adds the safe headers (CSP, nosniff, HSTS); covers are `cross-origin` so another site can show them. |
| The Hub | `GET /results` needs the `X-Hub-Key` header, compared in constant time with `HUB_API_KEY` (401 `HUB_KEY_REQUIRED` otherwise). CORS does not protect it, because curl ignores CORS; the key does. |

## 5. Quality

- **Jest:** 95 tests in 13 files, all passing; they run 95.98% of the lines in `src` (`npm run test:coverage`). The Week 17 test report found the gaps (another host reading or deleting a set, the cover upload, `/game-info`, the admin account list), and tests were added for each.
  - Unit tests (`tests/unit`) use `jest.mock` and need no database. They cover scoring (`pointsFor` at 0 ms, at the limit, wrong, 1 ms late), the gameplay rules in their order (an answer without a seat is refused and nothing is saved), the same login error for both failures, and the "exactly one correct choice" rule.
  - HTTP tests (`tests/api`, supertest) send real requests to the test database `libraquest_db_test`, one file per module plus the Hub and docs. Each checks `res.body.error.code`.
- **Postman:** one collection, "LibraQuest API - Week 13", with 120 requests and 234 tests, and 0 failures on a fresh database. Its folders cover every module, a whole game, and a "Live server" folder that also runs on Render (19 requests, 29 tests, 0 failed).
- **The automatic check:** all lines A to O pass locally (Week 15: 50 passed, 0 failed), and GitHub Actions runs it after every push.

## 6. Deployment

- **Render:** the Blueprint in `render.yaml` makes a free web service (`libraquest-api-quezon`, region Singapore) and a free PostgreSQL 16 database (`libraquest-api-quezon-db`). Render sets `DATABASE_URL` and generates `JWT_SECRET`; `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` are typed in the dashboard, never in a file.
- **Start:** `npm run start:render` runs `sequelize-cli db:migrate`, then `scripts/create-admin.js` (the first admin, once), then `node src/server.js`. No seeders run on the server.
- **Live API:** https://libraquest-api-quezon.onrender.com/api/v1, with Swagger UI at `/api/v1/docs/`. Every push to `main` deploys again.
- **Free-plan limits:**
  - The service sleeps after 15 minutes without requests, and the first request after that takes about a minute.
  - The database expires 30 days after it was created (created 2026-12-14).
  - The disk is not kept, so uploaded covers vanish on a restart.

## 7. Decisions and their reasons

| Decision | Reason | Cost accepted (alternative not taken) |
|---|---|---|
| The server measures the time and computes the stars: `round(100 × (1 − elapsed / (2 × limit)))`; wrong or late = 0 | Anything a client sends can be edited, so a client must never send its own time or score | Network delay counts against the player. Not taken: the client's timer |
| A choice list is JSON inside `questions` (`choices` + `correct_index`); the API takes `[{ text, correct }]` and `choice_id` counts from 1 | A question and its 2 to 6 choices are always read and written together, and the Week 10 table already stored them this way | The database cannot check "exactly one correct" by itself, so the validator does. Not taken: a separate `choices` table with its own ids |
| A question set is frozen (409) once any game has used it | The answers of a finished game point at its questions; changing them would rewrite history | A host must copy a set to change it. Not taken: versioned questions |
| "Completed" = the player answered every question, even wrongly or late (`players.finished_at`) | It is a clear, fair rule the Hub can trust, and it rewards staying to the end | A player who misses one question while away does not complete. Not taken: "joined and the game closed" |
| One `PATCH /sessions/{code}` takes either `status` or `current_position`, and only the next question | One endpoint for everything the host does to a game; no skipping keeps every answer's clock honest | A host cannot go back or skip. Not taken: separate `/start`, `/next`, `/close` endpoints |
| No seeders on the server; the first admin comes from `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` | Every demo account shares a public password, so seeding the live database would give anyone a login | The live server starts empty, so live tests register their own accounts. Not taken: seeding demo data |
| Database rules (UNIQUE, CHECK, foreign keys) back up the service checks, and `constraint-map.js` translates them | Two requests at the same moment can both pass a service check; only the database sees both | Every new constraint needs a map entry. Not taken: checks in code only |
| Stars are added with `increment()` inside the answer's transaction | `total_stars = total_stars + n` runs in PostgreSQL, so two answers saved at once never overwrite each other | A transaction per answer. Not taken: read, add and save in JavaScript |
| `/results` and the docs stay open to every origin, guarded by the Hub key, not CORS | The Hub calls from a server, where CORS does not apply | The key must be kept secret and rotated if shared. Not taken: an IP allow list |
