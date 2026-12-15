# LibraQuest API

[![CS 313 check](https://github.com/markjohnnicholq-coder/LibraQuest-API/actions/workflows/check.yml/badge.svg)](https://github.com/markjohnnicholq-coder/LibraQuest-API/actions/workflows/check.yml)

Backend API for **LibraQuest**, a tournament game for the SorSU Bulan Campus library.
CS 313 Software Engineering 1, A.Y. 2026-2027.

Live API: https://libraquest-api-quezon.onrender.com/api/v1

API documentation (Swagger UI): [https://libraquest-api-quezon.onrender.com/api/v1/docs/](https://libraquest-api-quezon.onrender.com/api/v1/docs/). The OpenAPI document is at `/api/v1/openapi.json`. On your own computer, use `http://localhost:3001/api/v1/docs/`.

- Developer: Mark John Nichol R. Quezon (markjohnnicholq-coder), BSCS 3-2
- Group and game concept: LibraQuest

## Portfolio (SE1, v1.0.0)

- [Technical specification](docs/technical-spec.md): scope, architecture, data, security, quality, deployment and decisions
- [Data dictionary](docs/data-dictionary.md): every table and column
- [API reference](docs/api-reference.md): every endpoint, generated from the OpenAPI document
- [User guide](docs/user-guide.md): steps for players, hosts, admins and the Library Game Hub
- [SE2 handoff](docs/se2-handoff.md): connecting a frontend, screens and endpoints, the backlog
- [Diagrams](docs/diagrams/README.md): use case, class, sequence, activity, ERD and architecture
- [Test report](docs/test-report.pdf): the Week 17 report, proving the API works with eight tools
- [Changelog](CHANGELOG.md) and [development journey](docs/development-journey.md)

This is my own build of my group's game concept. Every commit in this repository was made by me, with Git, on my own computer or in my own Codespace.

## Tech stack

| Layer              | Tool                           |
| ------------------ | ------------------------------ |
| Runtime            | Node.js 22 LTS or newer        |
| Web framework      | Express 5                      |
| Database           | PostgreSQL 16 or newer         |
| ORM and migrations | Sequelize 6 with sequelize-cli |

## Setup

```
git clone https://github.com/markjohnnicholq-coder/LibraQuest-API.git
cd LibraQuest-API
npm install
```

Copy `.env.example` to `.env`, then put your own PostgreSQL password in `DB_PASSWORD`.

```
npm run db:create     (first time only)
npm run db:migrate
npm run db:seed
npm run db:check
npm run dev
```

## Environment variables

| Key         | Example        | Purpose                                                                                       |
| ----------- | -------------- | --------------------------------------------------------------------------------------------- |
| NODE_ENV    | development    | Which config block to use                                                                     |
| PORT        | 3001           | Port the API listens on (the library assigns the final port at deployment)                    |
| DB_HOST     | 127.0.0.1      | PostgreSQL host                                                                               |
| DB_PORT     | 5432           | PostgreSQL port                                                                               |
| DB_NAME     | your_game_slug | Database name: your game slug, with underscores                                               |
| DB_USER     | postgres       | Database user                                                                                 |
| DB_PASSWORD | (your own)     | Database password. Never commit this.                                                         |
| HUB_API_KEY | dev-hub-key    | Key the Library Game Hub sends to read results. The library gives the real one at deployment. |
| JWT_SECRET  | (64 random hex characters) | Signs every login token. Make it with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Never commit it. |
| JWT_EXPIRES_IN | 1h          | How long a login token stays valid                                                            |
| CORS_ORIGINS | http://localhost:5173 | The web addresses allowed to call this API from a browser, separated by commas. Any other browser address gets no permission |
| DATABASE_URL | (set by Render) | Server only: the whole database connection in one string. When it is set, the five DB_ keys are not needed |
| DB_SSL      | false          | Server only: `true` when the database accepts only SSL connections                            |
| ADMIN_SCHOOL_ID | (your choice) | Server only: the school ID of the first ADMIN, made by `scripts/create-admin.js`             |
| ADMIN_PASSWORD | (your choice) | Server only: that admin's password, at least 12 characters. Never commit it                  |

## Deployment (Render)

`render.yaml` is a Render Blueprint: one free web service (`libraquest-api-quezon`) and one free PostgreSQL database (`libraquest-api-quezon-db`). Render sets `DATABASE_URL` and makes `JWT_SECRET` itself. It asks once for `HUB_API_KEY`, `CORS_ORIGINS`, `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD`, and none of them is written in the file.

Render starts the API with `npm run start:render`:

1. `sequelize-cli db:migrate` builds or updates the tables.
2. `node scripts/create-admin.js` makes the first ADMIN from `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD`. It does nothing once that account exists.
3. `node src/server.js` starts the API.

No seeders run on the server. The demo accounts share a public password (`LibraQuest-2026`), which would open those accounts to anyone.

The API trusts Render's proxy (`trust proxy`), sends safe headers with helmet, and answers CORS only for the addresses in `CORS_ORIGINS`.

## Deploying to Render

The live API runs on Render's free plan from `render.yaml`.

1. On render.com, sign in with GitHub, then **New → Blueprint**, and choose this repository (branch `main`).
2. Type the four `sync: false` values:
   - `HUB_API_KEY`: a long random value, made with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
   - `CORS_ORIGINS`: the browser addresses allowed to call the API.
   - `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD`: the first admin; the password must be at least 12 characters.

   Keep the key and the password in your own notes, never in a file in this repository.
3. Click **Apply** and watch the logs: the migrations run, `create-admin` makes the admin, and the API starts.
4. Open `https://libraquest-api-quezon.onrender.com/api/v1/health`. It must show `"database": "up"`.
5. Every push to `main` deploys again.

To check the live API from Postman:
1. Import `postman/environments/Render.postman_environment.json`.
2. Type `adminSchoolId`, `adminPassword` and `hubKey` in that environment.
3. Run the **Live server** folder. It logs in as the admin, registers a host and two players, promotes the host, plays one short game, and reads `/results` with the Hub key.

Free plan limits:
- The service sleeps after 15 minutes without requests. The first request after that takes about a minute.
- The free PostgreSQL database expires 30 days after it was created. Mine was created on 2026-12-14, so it expires around 2027-01-13.
- The disk is not kept. Uploaded cover pictures vanish when the service restarts.
- Render gives the `PORT`, and the API reads it.

When something goes wrong, the deploy log usually says why:

| Deploy log says                          | Fix                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------- |
| Missing required .env keys: ...          | Add the value in the service's Environment tab, then Manual Deploy        |
| ECONNREFUSED 127.0.0.1:5432              | The config ignores DATABASE_URL (see `src/config/database.js`)           |
| sequelize-cli: not found                 | It must be in `dependencies`, not `devDependencies`                       |
| Check line N: no answer within 2 minutes | The service is asleep or crashed: open the Render logs, wake it, push again |

## Endpoints (Hub Contract v1.2)

Base URL: `http://localhost:3001/api/v1`

| Method | Path       | Who may call it                                    | Purpose                                                                    | Success                             |
| ------ | ---------- | -------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------- |
| GET    | /health    | Anyone                                             | Is the API up and can it reach the database?                               | 200 (503 when the database is down) |
| GET    | /game-info | Anyone                                             | Slug, name, group, developer, description, player limits, version          | 200                                 |
| GET    | /results   | The Library Game Hub (sends the `X-Hub-Key` header) | Finished games, every player, and the top 3. Optional `?since=`            | 200 (401 without the key)           |

## Demo accounts

Every demo account has the password **LibraQuest-2026** (set by the `demo-passwords` seeder). It is for development only.

| School ID | Name                 | Role   |
| --------- | -------------------- | ------ |
| 2099-0001 | Prof. Librario Host  | HOST   |
| 2099-0002 | Alex Rivera          | PLAYER |
| 2099-0003 | Bea Santos           | PLAYER |
| 2099-0004 | Carlo Dalisay        | PLAYER |
| 2099-0005 | Diana Prince         | PLAYER |
| 2099-0006 | Evan Cruz            | PLAYER |
| 2099-0007 | Prof. Shelfmark Host | HOST   |
| 2099-0008 | Library Admin        | ADMIN  |

## Endpoints (Week 12: accounts)

| Method | Path              | Who may call it | Purpose                                                                                    | Success |
| ------ | ----------------- | --------------- | ------------------------------------------------------------------------------------------ | ------- |
| POST   | /auth/register    | Anyone          | Make an account. It is always a PLAYER (409 when the school ID or email is taken)          | 201     |
| POST   | /auth/login       | Anyone          | Log in with school ID and password; answers a token (the same 401 for any failed login)    | 200     |
| GET    | /auth/me          | Any account     | The account that owns the token                                                            | 200     |
| GET    | /users            | An admin        | List every account                                                                         | 200     |
| PATCH  | /users/{id}/role  | An admin        | Change another account's role to PLAYER, HOST or ADMIN (409 for your own account)          | 200     |

## Endpoints (Week 11 modules)

Since Week 12 the caller says who they are with a login token: `Authorization: Bearer <token>` (the token comes from `POST /auth/login`). The Week 11 `X-Demo-User` header no longer works. Roles are `PLAYER`, `HOST` and `ADMIN`.

### Module 1: question sets

| Method | Path                | Who may call it                          | Purpose                                                       | Success |
| ------ | ------------------- | ---------------------------------------- | ------------------------------------------------------------- | ------- |
| GET    | /question-sets      | A host or an admin                       | List question sets, one page at a time: a host sees their own, an admin sees all | 200     |
| POST   | /question-sets      | A host or an admin                       | Create a question set; the caller becomes its owner           | 201     |
| GET    | /question-sets/{id} | The host who made it, or an admin        | Read one question set. Add `?include=questions` for its questions too | 200     |
| PATCH  | /question-sets/{id} | The host who made it, or an admin        | Change the fields that are sent                               | 200     |
| DELETE | /question-sets/{id} | The host who made it, or an admin        | Delete a question set (409 once a game has used it)           | 204     |

### Question bank (Week 13)

| Method | Path                                         | Who may call it                    | Purpose                                                                              | Success |
| ------ | -------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------ | ------- |
| GET    | /question-sets/{id}/questions                | The host who made the set, or an admin | List its questions in position order, one page at a time                          | 200     |
| POST   | /question-sets/{id}/questions                | The host who made the set, or an admin | Add a question with 2 to 6 choices, exactly one correct. The server sets the position | 201     |
| PATCH  | /question-sets/{id}/questions/{questionId}   | The host who made the set, or an admin | Change the text, the choices or the time limit                                    | 200     |
| DELETE | /question-sets/{id}/questions/{questionId}   | The host who made the set, or an admin | Delete a question; the others move up so positions stay 1..n                      | 204     |
| PUT    | /question-sets/{id}/cover                    | The host who made the set, or an admin | Upload the cover picture (form-data, key `cover`): one PNG or JPEG, at most 1 MB | 200     |

A question is sent as:

```json
{
  "question_text": "Which Dewey Decimal class holds books about religion?",
  "choices": [
    { "text": "200", "correct": true },
    { "text": "400", "correct": false }
  ],
  "time_limit_sec": 20
}
```

Rules:
- Two correct choices, or fewer than 2 choices, answer 400.
- Once a game has used a set, its questions are frozen: adding, changing or deleting one answers 409 `QUESTION_SET_IN_USE_FROZEN`.
- A question and its choices are saved together, in one transaction.

Cover uploads:
- A file that is not PNG or JPEG answers 400 `INVALID_FILE_TYPE`.
- A file over 1 MB answers 413 `FILE_TOO_LARGE`.
- The server chooses the file name, and the picture is served at the `cover_url` it answers, for example `/uploads/covers/set-3-<uuid>.png`.

### Lists

Every list answers in the same envelope, and an empty list is still 200:

```json
{ "data": [ ... ], "meta": { "page": 1, "limit": 10, "total": 23, "pages": 3 } }
```

| Query   | Meaning                                                         | Default |
| ------- | --------------------------------------------------------------- | ------- |
| page    | Which page, from 1                                              | 1       |
| limit   | Rows per page, 1 to 50                                          | 10      |
| q       | A search word in the title (question sets)                      | none    |
| sort    | `title`, `subject` or `created_at` (anything else answers 400) | set id  |
| order   | `asc` or `desc`                                                 | asc     |

### Module 2: sessions and joining

| Method | Path                     | Who may call it                                   | Purpose                                                                 | Success   |
| ------ | ------------------------ | ------------------------------------------------- | ----------------------------------------------------------------------- | --------- |
| POST   | /sessions                | A host (with their own question set) or an admin  | Start a game. The server makes the six-digit join code                  | 201       |
| GET    | /sessions/{code}         | Anyone                                            | Read one game by its join code                                          | 200       |
| PATCH  | /sessions/{code}         | The host of that game, or an admin                | Send `status` (LOBBY to ACTIVE or CLOSED, ACTIVE to CLOSED) or `current_position` (the next question, Week 13) | 200       |
| POST   | /sessions/{code}/players | Any account                                       | Join the game, or rejoin it (the same seat and stars come back)         | 201 / 200 |
| GET    | /sessions/{code}/players | Anyone                                            | List the players: nicknames and stars only                              | 200       |

### Gameplay (Week 13)

| Method | Path                         | Who may call it                                   | Purpose                                                                    | Success |
| ------ | ---------------------------- | ------------------------------------------------- | -------------------------------------------------------------------------- | ------- |
| PATCH  | /sessions/{code}             | The host of that game, or an admin                | `{ "current_position": n }` moves to the next question only                 | 200     |
| GET    | /sessions/{code}/question    | A player seated in the game, its host, or an admin | The question on screen now and its choices. Never says which one is correct | 200     |
| POST   | /sessions/{code}/answers     | A player seated in the game                       | Answer the current question: `{ "question_id": 12, "choice_id": 2 }`       | 201     |
| GET    | /sessions/{code}/leaderboard | Anyone                                            | Ranked players, `?limit=` 1 to 50 (default 10)                              | 200     |

How a game runs:
- `PATCH { "status": "ACTIVE" }` starts the game: `current_position` becomes 1 and the question's clock (`question_started_at`) starts.
- `PATCH { "current_position": n }` moves on. Only the next question is allowed: anything else answers 409 `NOT_NEXT_QUESTION`, and after the last question 409 `NO_MORE_QUESTIONS`. Each move restarts the clock.
- `PATCH { "status": "CLOSED" }` ends the game. `GET /results` then lists it.

`choice_id` is the choice's number in the list, counting from 1 (the first choice is 1). The server saves it as `answers.choice_index` (counting from 0).

An answer is checked in this order:

| Check                                        | Answer                        |
| -------------------------------------------- | ----------------------------- |
| The game is ACTIVE                           | 409 `SESSION_NOT_RUNNING`     |
| The caller has a seat in this game           | 403 `FORBIDDEN`               |
| `question_id` is the question on screen now  | 409 `NOT_CURRENT_QUESTION`    |
| `choice_id` belongs to that question         | 400 `INVALID_CHOICE`          |
| The player has not answered it yet           | 409 `ALREADY_ANSWERED`        |

The answer is saved, and the player's stars are added with `increment()`, in one transaction. The database's `UNIQUE (player_id, question_id)` rule makes sure two answers sent at once are never both counted.

The leaderboard ranks by stars. Equal stars share a rank: 1, 2, 2, 4.

## Scoring

The server decides the time and the score. An answer carries only `question_id` and `choice_id`; the server measures the time from `question_started_at` to the moment the answer arrives.

```
stars = round(100 × (1 − elapsed / (2 × time limit)))
```

- A correct answer at once earns 100 stars; a correct answer at the last moment earns 50. Example: limit 20 s, correct at 10 s = 75 stars.
- A wrong answer, or an answer after the time limit, earns 0 stars. It still counts as answered.
- The formula is `pointsFor(question, isCorrect, elapsedMs)` in `src/services/scoring.js`.

## What "completed" means in my game

A player completed the game when they have finished answering all questions in the active game session, even if some answers were incorrect or timed out.

In the database this is `players.finished_at`: it is filled in the moment a player answers the last question, and stays empty for a player who leaves early. `GET /results` reports `completed` as `finished_at IS NOT NULL`, and `score` as the player's `total_stars`.

## Tables

1. `users` - Player and host accounts, school IDs, full names, emails, and roles (Design Change Notice 01).
2. `question_sets` - Question sets and modules categorized by subject and grade level.
3. `questions` - Questions belonging to a question set, including choices, correct answers, and time limits.
4. `game_sessions` - Game sessions hosted by users with a unique 6-digit join code and status lifecycle.
5. `players` - One seat per account per game session: a nickname (up to 16 characters), total stars collected, and `finished_at`, set when the player has answered every question (that is "completed").
6. `answers` - One answer per player per question, recording the choice, response time, and stars earned.

## How to run the tests

```
npm test                 (every test, one file at a time)
npm run test:coverage    (the same, plus how many lines of src the tests ran)
```

- The tests need PostgreSQL running and a filled-in `.env`, the same as `npm run dev`. The API itself does not need to be running.
- Jest runs with `NODE_ENV=test`, so the tests use their own database, `<DB_NAME>_test` (for example `libraquest_db_test`). `tests/setup/global-setup.js` creates it if needed and rebuilds it from the migrations and the seed data before every run. Your development database is never touched.
- `tests/unit/` holds the unit tests, one file per service or rule: scoring, gameplay, login and the question rules. `jest.mock(...)` replaces the repositories, so they never reach the database and run in milliseconds.
- `tests/api/` holds the HTTP tests, one file per module: accounts, question sets, questions, sessions and gameplay. supertest sends real requests through every layer to the test database. Each test makes its own new rows, and each test checks `res.body.error.code`, not only the status.
- The coverage report is written to `coverage/`, which is not committed.

## Database scripts

| Command                   | What it does                                                         |
| ------------------------- | -------------------------------------------------------------------- |
| npm run db:migrate        | Runs migrations that have not run yet                                |
| npm run db:migrate:status | Lists every migration as up or down                                  |
| npm run db:seed           | Loads the seed data                                                  |
| npm run db:check          | Counts the rows in every table                                       |
| npm run db:reset          | Empties the database, rebuilds every table and reloads the seed data |
| npm run check             | Runs the same automatic check that GitHub runs after every push      |
