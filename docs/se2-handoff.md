# SE2 handoff: building the LibraQuest frontend

## Connection

| Item | Value |
|---|---|
| Base URL (production) | https://libraquest-api-quezon.onrender.com/api/v1 |
| Base URL (local) | http://localhost:3001/api/v1 |
| Contract | Hub Contract v1.3; Swagger UI at `/docs/`, `src/docs/openapi.yaml` (also `GET /openapi.json`); a printed list in [api-reference.md](api-reference.md) |
| CORS | The browser origin of the frontend must be listed in `CORS_ORIGINS`, separated by commas: `http://localhost:5173` (Vite) is there for development. For the deployed frontend, add its exact address (for example `https://libraquest-web.onrender.com`, no trailing slash) in the Render service's Environment tab, then Manual Deploy. Any other origin gets no `Access-Control-Allow-Origin`. |
| Login | `POST /auth/login` with `{ school_id, password }` answers `{ token, token_type: "Bearer", expires_in: "1h", user }`. Keep the token in memory (or `sessionStorage`) and send `Authorization: Bearer <token>` on every request. On any 401 (`INVALID_TOKEN` after 1 hour), clear the token and send the user to the login screen. The `user.role` (PLAYER, HOST, ADMIN) decides which screens to show. |
| First request | The free server sleeps after 15 minutes without requests. The first request can take about a minute: show a "waking the server" message and call `GET /health` when the app opens. |
| Errors | Always `{ "error": { "code", "message", "details"? } }`. Branch on `code`, show `message`; `details[].field` names the form field for a 400. |

## Screens and the endpoints they use

| Screen | Endpoints |
|---|---|
| Register | `POST /auth/register` (409 `SCHOOL_ID_TAKEN` / `EMAIL_TAKEN`, 400 with `details`) |
| Log in | `POST /auth/login`, then `GET /auth/me` on reload |
| Join a game (player) | `GET /sessions/{code}` to check the code, `POST /sessions/{code}/players` with a nickname (201 new seat, 200 rejoin with the same stars) |
| Lobby (player and host) | `GET /sessions/{code}` (poll `status`), `GET /sessions/{code}/players` |
| Game screen (player) | `GET /sessions/{code}/question` (poll; show `time_limit_sec` counting from `question_started_at`), `POST /sessions/{code}/answers` with `{ question_id, choice_id }`, then show `correct`, `points` and `score` |
| Leaderboard (everyone) | `GET /sessions/{code}/leaderboard?limit=10` |
| Host dashboard | `GET /question-sets?page=&limit=&q=&sort=&order=`, `POST /question-sets`, `DELETE /question-sets/{id}` |
| Question set editor (host) | `GET /question-sets/{id}?include=questions`, `PATCH /question-sets/{id}`, `POST`/`PATCH`/`DELETE /question-sets/{id}/questions/...`, `PUT /question-sets/{id}/cover` (form-data `cover`) |
| Run a game (host) | `POST /sessions`, `PATCH /sessions/{code}` with `{ status: "ACTIVE" }`, then `{ current_position: n + 1 }` per question, then `{ status: "CLOSED" }`; `GET /sessions/{code}/question` to show the question to the room |
| Admin: accounts | `GET /users`, `PATCH /users/{id}/role` |

## Known limits and the SE2 backlog

In priority order:
1. **No push updates.** Players and the lobby must poll (`/question`, `/sessions/{code}`, `/leaderboard`), every 1 to 2 seconds. Backlog: WebSockets or Server-Sent Events for "question changed" and "game closed".
2. **No automatic next question.** The host moves on by hand; a question does not end by itself when its time runs out (late answers simply earn 0). Backlog: an optional auto-advance after `time_limit_sec`.
3. **The free database expires** 30 days after 2026-12-14 (around 2027-01-13), and the service sleeps after 15 minutes. Backlog: a paid plan, or a new database and `DATABASE_URL` before the expiry.
4. **Uploaded covers vanish** on every restart (no persistent disk on the free plan). Backlog: object storage (for example Cloudinary or S3) and saving its URL in `cover_url`.
5. **Tokens last 1 hour with no refresh.** Backlog: a refresh token, or a longer `JWT_EXPIRES_IN` for the host's game screen.
6. **No password reset and no account deletion.** Backlog: `POST /auth/forgot-password` by email, and an admin "deactivate account" that keeps game history.
7. **A used question set is frozen.** Backlog: `POST /question-sets/{id}/copy` so a host can edit a copy.
8. **The leaderboard and the players list are public** to anyone who knows the code. Backlog: limit them to the game's players and host, if the library asks.
