# User guide: LibraQuest API

How each kind of user works with the API. Base URL: https://libraquest-api-quezon.onrender.com/api/v1. Every endpoint can be tried in Swagger UI at `/docs/`: log in, click **Authorize**, and paste the token.

After login, every request sends the header `Authorization: Bearer <token>`. A token lasts 1 hour; after that, log in again.

## Players

1. **Create an account:** `POST /auth/register` with `school_id` (like `2099-0001`), `full_name`, `email` and `password` (8 to 72 characters, with a letter and a number).
   - It answers 201, and the account is always a PLAYER.
   - A school ID or email that is already used answers 409 `SCHOOL_ID_TAKEN` / `EMAIL_TAKEN`.
   - A weak password answers 400 `VALIDATION_FAILED`.
2. **Log in and keep the token:** `POST /auth/login` with `school_id` and `password`. It answers 200 with `token`.
   - A wrong school ID or password answers 401 `INVALID_CREDENTIALS`; the answer never says which one was wrong.
   - `GET /auth/me` shows your account.
3. **Join a game:** the host shows a six-digit code. Send `POST /sessions/{code}/players` with a `nickname` of 2 to 16 characters.
   - A new seat answers 201.
   - If you drop out and join again, you get **the same seat and stars back** (200, `rejoined: true`), even after the game has started.
   - A nickname already used in that game answers 409 `NICKNAME_TAKEN`.
   - New players cannot join a game that has started (409 `SESSION_NOT_JOINABLE`) or ended (409 `SESSION_ENDED`).
   - A code that does not exist answers 404 `SESSION_NOT_FOUND`.
4. **Play:** when the host starts the game, read the question on screen with `GET /sessions/{code}/question`. It shows `question_id`, the text, the time limit and the choices numbered from 1. It never shows which choice is right.
   - Answer once with `POST /sessions/{code}/answers` and `{ "question_id": 4, "choice_id": 2 }`.
   - The server measures your time: a correct answer at once earns 100 stars, and at the last second 50. A wrong or late answer earns 0 but still counts as answered.
   - The reply says `correct`, `points`, your total `score` and `completed`.
   - Before the game starts or after it ends: 409 `SESSION_NOT_RUNNING`. Without a seat in that game: 403 `FORBIDDEN`.
   - A question that is no longer on screen: 409 `NOT_CURRENT_QUESTION`. A `choice_id` the question does not have: 400 `INVALID_CHOICE`. Answering twice: 409 `ALREADY_ANSWERED`.
5. **The leaderboard:** `GET /sessions/{code}/leaderboard?limit=10` (no login needed) ranks players by stars. Equal stars share a rank (1, 2, 2, 4). `GET /sessions/{code}/players` lists nicknames and stars.

A player **completed** a game when they answered every question of it, even if some answers were wrong or late. That is the moment `completed` becomes true, and it is what the Library Game Hub sees.

## Hosts

An admin first makes your account a HOST.

1. **Prepare the content of a game:**
   - `POST /question-sets` with a `title` (3 to 80 characters), and optionally `subject`, `grade_level` and `description`.
   - Add questions with `POST /question-sets/{id}/questions`: `question_text`, 2 to 6 `choices` as `{ text, correct }` with **exactly one** correct (400 otherwise), and `time_limit_sec` from 5 to 120 (default 30). The server numbers the questions 1..n.
   - Change them with `PATCH /question-sets/{id}/questions/{questionId}`, delete with `DELETE` (the others move up), and list them with `GET`.
   - Upload a cover with `PUT /question-sets/{id}/cover` (form-data key `cover`, one PNG or JPEG of at most 1 MB). A wrong type answers 400 `INVALID_FILE_TYPE`; a file that is too big answers 413 `FILE_TOO_LARGE`.
   - List your sets with `GET /question-sets?page=1&limit=10&q=dewey&sort=title&order=asc`.
   - Only you (and admins) can see or change your sets: another host gets 403 `FORBIDDEN`, and a set that does not exist gets 404 `QUESTION_SET_NOT_FOUND`.
   - Once a game has used a set, its questions are frozen (409 `QUESTION_SET_IN_USE_FROZEN`), and the set cannot be deleted (409 `QUESTION_SET_IN_USE`).
2. **Start a game and show the code:** `POST /sessions` with `{ "question_set_id": 3 }` answers 201 with a six-digit `code`, and the game waits in the `LOBBY`.
   - Show the code to the players, and watch them arrive with `GET /sessions/{code}/players`.
3. **Run the game to the end:**
   - `PATCH /sessions/{code}` with `{ "status": "ACTIVE" }` starts it on question 1, and the clock starts.
   - When everyone has answered, `{ "current_position": 2 }` moves to the next question and restarts the clock. Only the next one is allowed (409 `NOT_NEXT_QUESTION`), and after the last there are no more (409 `NO_MORE_QUESTIONS`).
   - Show the leaderboard, then end with `{ "status": "CLOSED" }`. A closed game never reopens (409 `INVALID_STATUS_CHANGE`).
   - Only the host of that game (or an admin) may change it (403 `FORBIDDEN`).

## Admins

- `GET /users` lists every account.
- `PATCH /users/{id}/role` with `{ "role": "HOST" }` changes another account's role to PLAYER, HOST or ADMIN. An admin cannot change their own role (409 `CANNOT_CHANGE_OWN_ROLE`), so the last admin can never lock everyone out. An unknown id answers 404 `USER_NOT_FOUND`.
- Admins may also read, change and run every host's question sets and games.

**The first admin on a new server:** the server has no seed data. On every start, `scripts/create-admin.js` creates an ADMIN from the `ADMIN_SCHOOL_ID` and `ADMIN_PASSWORD` settings typed in the Render dashboard (the password must be at least 12 characters), and does nothing once that account exists. On a local, seeded database, the demo admin is `2099-0008` with the password `LibraQuest-2026`.

## The Library Game Hub

- `GET /health` says whether the API and its database are up (200, or 503 when the database is down).
- `GET /game-info` describes the game: slug `libraquest-api`, name, team, developer, player limits and version.
- `GET /results` needs the header `X-Hub-Key: <the library's key>`; without it, or with a wrong key, it answers 401 `HUB_KEY_REQUIRED`. Add `?since=2026-12-01T00:00:00Z` to get only games that ended after that moment; a value that is not a date answers 400 `INVALID_SINCE`.
- Each finished (CLOSED) game lists its `session_code`, `started_at` and `ended_at`, and every player with `school_id`, `nickname`, `score` (stars), `completed` and `rank`. The `podium` holds the top 3 completed players. Equal scores share a rank, and a player who did not complete has no rank.

## When something goes wrong

Every error answers in the same shape, with a code for programs and a message for people:

```json
{ "error": { "code": "VALIDATION_FAILED", "message": "nickname must be 2 to 16 characters long", "details": [ { "field": "nickname", "message": "..." } ] } }
```

| Status | Codes you are most likely to meet | What to do |
|---|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_JSON`, `INVALID_CHOICE`, `INVALID_FILE_TYPE` | Fix the field named in the message and send again |
| 401 | `AUTH_REQUIRED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS`, `HUB_KEY_REQUIRED` | Log in again (a token lasts 1 hour), or check the key |
| 403 | `FORBIDDEN` | Your role or seat does not allow this (for example, a player creating a game, or answering without joining) |
| 404 | `SESSION_NOT_FOUND`, `QUESTION_SET_NOT_FOUND`, `QUESTION_NOT_FOUND`, `USER_NOT_FOUND` | Check the code or id |
| 409 | `ALREADY_ANSWERED`, `NOT_CURRENT_QUESTION`, `SESSION_NOT_RUNNING`, `SESSION_NOT_JOINABLE`, `NICKNAME_TAKEN`, `NOT_NEXT_QUESTION`, `NO_MORE_QUESTIONS`, `QUESTION_SET_IN_USE_FROZEN` | The request is fine, but the game is not in a state that allows it |
| 413 | `FILE_TOO_LARGE` | Send a picture of at most 1 MB |
| 500 | `INTERNAL_ERROR` | A bug on the server; tell the developer the time it happened |

The free server sleeps after 15 minutes without requests: the first request can take about a minute. That is not an error.
