# Changelog

All notable changes, newest first.

## Unreleased (Week 17): the test report and the tests it asked for
- `docs/test-report.pdf`: the CS313 Test Report, eight tools, from commit 74b89ad.
- Development journey: every Evidence line links its pull request.
- New HTTP tests for the gaps the report's coverage analysis found: another host may not read or delete a set; the cover upload (saved, replaced, and deleted again when another host sends it); `GET /game-info`; the admin account list. Jest: 95 tests in 13 files, 95.98% of lines.

## 1.0.0 (Weeks 15 to 16): API documentation, deployment and the SE1 portfolio
- OpenAPI 3 document for all 26 operations (`src/docs/openapi.yaml`), served as `GET /openapi.json`, with Swagger UI at `/docs/`.
- Live on Render: https://libraquest-api-quezon.onrender.com/api/v1, from the `render.yaml` Blueprint.
- Postman: a "Live server" folder (19 requests) and a "Render" environment; the collection has 120 requests.
- README: the check badge, the live API, the docs link and "Deploying to Render".
- SE1 portfolio in `docs/`: technical specification, data dictionary (`npm run docs:dictionary`), API reference (`npm run docs:api`), user guide, SE2 handoff and six diagrams as built.

## 0.4.0 (Week 14): automated tests and server preparation
- `trust proxy`, helmet and CORS from `CORS_ORIGINS`.
- Connects with `DATABASE_URL` (and `DB_SSL`) when it is set.
- `npm run start:render`: migrations, then `create-admin`, then the server, with no seeders. `render.yaml` names the service and database.
- Jest: unit tests with `jest.mock` and HTTP tests with supertest against `<DB_NAME>_test`; `npm test` and `npm run test:coverage` (85 tests, 90.96% of lines).

## 0.3.0 (Week 13): the question bank and gameplay
- Questions under their set: create, list, edit and delete, with 2 to 6 choices and exactly one correct. The server sets the positions, and a set a game used is frozen.
- Question-set lists page, search, sort and `?include=questions`, all in one `{ data, meta }` envelope.
- Cover pictures: `PUT /question-sets/{id}/cover` (PNG or JPEG, at most 1 MB), served from `/uploads`.
- Gameplay:
  - `PATCH /sessions/{code}` with `current_position` (only the next question);
  - `GET /sessions/{code}/question` (never the correct choice);
  - `POST /sessions/{code}/answers`, with the time and stars measured by the server, one answer per question, and stars added in one transaction;
  - `GET /sessions/{code}/leaderboard`, where ties share a rank.
- Postman: the "Question bank" and "Play a whole game" folders.

## 0.2.0 (Week 12): accounts, passwords and tokens
- `POST /auth/register` (always a PLAYER), `POST /auth/login` (a JWT) and `GET /auth/me`; passwords hashed with bcrypt.
- Roles PLAYER, HOST and ADMIN guard every route. The Week 11 `X-Demo-User` header is gone.
- Admins: `GET /users` and `PATCH /users/{id}/role`.
- Seeders: upper-case roles, a demo admin (`2099-0008`) and the demo password `LibraQuest-2026`.

## 0.1.0 (Weeks 10 to 11): foundation
- The Hub Contract: `GET /health`, `GET /game-info` and `GET /results` (with `X-Hub-Key`, `?since=`, ranks and the podium).
- Six tables by migration (users, question_sets, questions, game_sessions, players, answers) with their UNIQUE, CHECK and foreign-key rules, and seed data with a finished game.
- Module 1: question sets with owner rules. Module 2: game sessions with six-digit join codes, joining and rejoining.
- One error format, and database constraints translated into 409 answers.
- The first Postman collection.
