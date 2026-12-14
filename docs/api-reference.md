# API reference: LibraQuest API 1.0.0

Generated from `src/docs/openapi.yaml` by `npm run docs:api`. Base URL: `/api/v1`. Try every endpoint in Swagger UI at `/api/v1/docs/`.

Every error answers `{ "error": { "code": "...", "message": "..." } }`. "Login" means the header `Authorization: Bearer <token>`.

## Hub Contract

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/health` | Is the API up, and can it reach the database? | nothing | 200, 503 |
| GET | `/game-info` | What the Hub shows about this game | nothing | 200 |
| GET | `/results` | Finished games, every player, and the podium (rule 7) | X-Hub-Key | 200, 400, 401 |

## Accounts

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/auth/register` | Create a PLAYER account | nothing | 201, 400, 409 |
| POST | `/auth/login` | School ID and password in, a token out | nothing | 200, 400, 401 |
| GET | `/auth/me` | The account of the token | login | 200, 401 |
| GET | `/users` | List every account (admins only) | login | 200, 401, 403 |
| PATCH | `/users/{id}/role` | Change another account's role (admins only) | login | 200, 400, 401, 403, 404, 409 |

## Question sets

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets` | List question sets, one page at a time (a host sees their own, an admin sees all) | login | 200, 400, 401, 403 |
| POST | `/question-sets` | Create a question set; the caller becomes its owner | login | 201, 400, 401, 403 |
| GET | `/question-sets/{id}` | Read one question set (the host who made it, or an admin) | login | 200, 400, 401, 403, 404 |
| PATCH | `/question-sets/{id}` | Change the fields that are sent (at least one) | login | 200, 400, 401, 403, 404 |
| DELETE | `/question-sets/{id}` | Delete a question set | login | 204, 400, 401, 403, 404, 409 |
| PUT | `/question-sets/{id}/cover` | Upload the cover picture (one PNG or JPEG, at most 1 MB) | login | 200, 400, 401, 403, 404, 413 |

## Questions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/question-sets/{id}/questions` | List the questions of a set in position order (the owner, or an admin) | login | 200, 400, 401, 403, 404 |
| POST | `/question-sets/{id}/questions` | Add a question with 2 to 6 choices, exactly one correct; the server sets the position | login | 201, 400, 401, 403, 404, 409 |
| PATCH | `/question-sets/{id}/questions/{questionId}` | Change the text, the choices or the time limit (at least one) | login | 200, 400, 401, 403, 404, 409 |
| DELETE | `/question-sets/{id}/questions/{questionId}` | Delete a question; the others move up so positions stay 1..n | login | 204, 400, 401, 403, 404, 409 |

## Sessions

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| POST | `/sessions` | Start a game in the LOBBY; the server makes the six-digit join code | login | 201, 400, 401, 403, 404 |
| GET | `/sessions/{code}` | Read one game by its join code (anyone) | nothing | 200, 400, 404 |
| PATCH | `/sessions/{code}` | Start or end the game (status), or move to the next question (current_position) | login | 200, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/players` | List the players, nicknames and stars only (anyone) | nothing | 200, 400, 404 |
| POST | `/sessions/{code}/players` | Join the game, or rejoin it (the same seat and stars come back) | login | 200, 201, 400, 401, 404, 409 |

## Gameplay

| Method | Path | What it does | Needs | Answers |
|---|---|---|---|---|
| GET | `/sessions/{code}/question` | The question on screen now and its choices, never which one is correct | login | 200, 400, 401, 403, 404, 409 |
| POST | `/sessions/{code}/answers` | Answer the current question; the server measures the time and the stars | login | 201, 400, 401, 403, 404, 409 |
| GET | `/sessions/{code}/leaderboard` | Ranked players, most stars first (anyone) | nothing | 200, 400, 404 |

