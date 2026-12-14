# Development journey: LibraQuest API

Student: Mark John Nichol R. Quezon · Section: 3-2 · Group: Team 5 (LibraQuest)

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Dec 9 and Dec 11-12, 2026 · Time spent: about 1 hour (kit setup) + about 3 hours (build and tests)
- Goal: Replace the Week 11 X-Demo-User header with real accounts: hashed passwords, login tokens and roles that guard every route.
- What I built:
  - Setup (Dec 9): merged Week 11 into main (PR #3), made feature/auth, installed the kit, and added JWT_SECRET, JWT_EXPIRES_IN and CORS_ORIGINS.
  - Database: the add-password-to-users migration (password_hash STRING(60), allowNull true). Three seeders: uppercase-roles, demo-admin (2099-0008) and demo-passwords (one demo password, set only where password_hash is null).
  - Accounts: POST /auth/register (always a PLAYER), POST /auth/login (token, token_type, expires_in, user) and GET /auth/me. A toJson(user) never sends the hash.
  - Admin: GET /users and PATCH /users/:id/role, behind requireUser('ADMIN'). An admin who changes their own role gets 409.
  - Roles: every guard and service now uses PLAYER, HOST and ADMIN.
  - Constraint map: a taken school ID answers 409 SCHOOL_ID_TAKEN, and a taken email answers 409 EMAIL_TAKEN.
  - Postman: the Week 12 collection, with a "Log in (run this folder first)" folder that saves the tokens and an "Accounts" folder. Every Week 11 request now sends Authorization: Bearer instead of X-Demo-User.
- Evidence:
  - PR #4 (feature/auth into main).
  - Commits 157a7ed, ba45b2f, 0655ff8, 3e6189c, 9fb24f9 and 24ba647.
  - npm run check: every H line passes, and the collection runs 47 requests and 98 tests with 0 failed on a fresh database.
- Problem I hit:
  - My Week 10 and Week 11 seeders write roles in lower case, the check expects PLAYER, and the guide says not to edit the Week 10 seeder.
  - A migration could not fix the roles, because db:reset runs every migration before the seeders.
  - My commit for the admin routes left out the two service files that check for ADMIN.
- How I solved it:
  - I added an uppercase-roles seeder that runs after the old ones: UPDATE users SET role = UPPER(role).
  - git status showed the two service files still modified, so I committed them as a separate fix (24ba647).
- Decision I made and why: the login rules only check that school_id and password are there and are text, with no format rule. A format rule would answer 400 for some unknown school IDs and 401 for others, and that difference tells strangers something. Now every failed login gets the same 401 INVALID_CREDENTIALS.
- Changes to my design set: users has a new column, password_hash (STRING(60), can be empty). Roles are now PLAYER, HOST and ADMIN, and there is a demo ADMIN account.
- What I would explain to a classmate: Never tell a stranger which part of a login was wrong. A wrong password and an unknown school ID give the same 401. The kit compares against a dummy hash when the account does not exist, so both failures also take the same time.

## M2 · The question bank
- Dates worked: Dec 12, 2026 · Time spent: about 2 hours
- Goal: Turn my question sets into a real question bank: lists that page, search and sort, questions with their choices under their set, and a cover picture for each set.
- What I built:
  - Database: the add-cover-and-positions migration (question_sets.cover_url, questions.position) and a question-positions seeder that numbers the seeded questions 1..n. A new Question model, with QuestionSet.hasMany(Question, as 'questions').
  - Lists: GET /question-sets takes page, limit, q (title search with Op.iLike), sort (only title, subject or created_at) and order. It answers { data, meta: { page, limit, total, pages } }, and an empty list is still 200.
  - Questions: GET/POST /question-sets/:id/questions and PATCH/DELETE /question-sets/:id/questions/:questionId.
    - Only the owner or an admin may use them; a player gets 403.
    - Each question needs 2 to 6 choices with exactly one correct (400 otherwise).
    - The server sets the position.
    - A set that a game already used answers 409 QUESTION_SET_IN_USE_FROZEN.
    - GET /question-sets/:id?include=questions loads the set and its questions in one query.
  - Transactions: create, edit and delete run inside sequelize.transaction, with { transaction: t } on every call. Create locks the set's row before it picks the next position. Delete renumbers the remaining questions so the positions stay 1..n.
  - Upload: PUT /question-sets/:id/cover with the kit's uploadCover (one PNG or JPEG, at most 1 MB, a file name the server chooses). The upload is removed again when the caller is not the owner. /uploads is served with express.static.
  - Postman: the Week 13 collection, with a "Question bank" folder of 21 requests (68 in all). It covers paging, empty search, bad sort, include, two correct choices, a player adding a question, a set in use, and good, wrong-type and too-big uploads.
- Evidence:
  - PR #6 (feature/question-bank into main).
  - Commits 2b00732, 1b63d58, f447d02, af79ca6, 3a0dd6d and 59cc2be.
  - Actions check on the branch: 27 passed, 0 failed.
- Problem I hit:
  - My questions keep their choices inside the question, as a JSON array plus correct_index. The guide talks about "questions and their choices" in a transaction.
  - My Week 10 seeder inserts questions after every migration has run, so a migration could not give them positions.
- How I solved it:
  - I kept the JSON design as my game's equivalent. The API takes choices as [{ text, correct }], checks that exactly one is correct, and stores the texts plus correct_index. The transaction covers picking the position and saving the question with its choices.
  - The question-positions seeder runs after the old seeders and numbers only the questions that have no position yet.
- Decision I made and why: a set becomes frozen as soon as a game has used it. The answers of a finished game point at its questions, so changing those questions would change history.
- Changes to my design set: question_sets has a new column, cover_url (can be empty), and questions has a new column, position (1..n per set, set by the server).
- What I would explain to a classmate: A column name cannot be sent to the database as a bound parameter the way a search word can. That is why ?sort= must be one of a fixed list (anything else is 400), while ?q= is passed safely as a parameter.

## M3 · Gameplay
- Dates worked: Dec 14, 2026 · Time spent: about 2 hours
- Goal: Make LibraQuest playable from start to finish, with the server deciding the time and the score, so that a whole game can be played and then read by the Library Game Hub from /results.
- What I built:
  - Database: the add-gameplay-to-sessions migration (game_sessions.current_position and game_sessions.question_started_at, both nullable). A new Answer model for the answers table I made in Week 10.
  - Next question: PATCH /sessions/:code takes either status or current_position, never both (400).
    - Starting the game (status ACTIVE) sets current_position = 1 and question_started_at = now.
    - current_position may only be the next question: anything else answers 409 NOT_NEXT_QUESTION, and after the last question 409 NO_MORE_QUESTIONS. Each move restarts the clock.
  - GET /sessions/:code/question: the question on screen and its choices, numbered from 1. It never sends correct_index. Only a seated player, the host or an admin may read it (403 otherwise).
  - POST /sessions/:code/answers: the body is only { question_id, choice_id }. The checks run in the guide's order:
    - the game is ACTIVE (409 SESSION_NOT_RUNNING);
    - the caller has a seat (403);
    - it is the current question (409 NOT_CURRENT_QUESTION);
    - the choice belongs to it (400 INVALID_CHOICE).
  - Saving an answer: the server measures the time from question_started_at. One transaction inserts the answer, adds the stars with increment(), and sets finished_at once the player has answered every question.
  - Scoring: a pure pointsFor(question, isCorrect, elapsedMs) in src/services/scoring.js, stars = round(100 × (1 − elapsed / (2 × limit))). Wrong or late answers earn 0.
  - GET /sessions/:code/leaderboard?limit=10: players ranked by stars, where equal stars share a rank (1, 2, 2, 4). It answers { data, meta: { limit, total } }.
  - Postman: a "Play a whole game" folder of 33 requests (101 in all). It logs in, makes a set with 2 questions, creates a game, has two players join, and starts it. Then:
    - every answer case: a correct answer, a second answer (409), a wrong choice (400), not the current question (409), the host answering (403) and a wrong answer;
    - a skipped question (409), the next question, and next after the last (409);
    - the leaderboard, the close, an answer after the close (409), and /results?since= with the Hub key.
- Evidence:
  - PR #8 (feature/gameplay into main).
  - Commits e740432, d23cebf, be2fe69 and 866fc82.
  - Actions check on the branch: 27 passed, 0 failed.
- Problem I hit:
  - The guide calls a running game RUNNING, and step 2 sets current_position, but my game_sessions table had neither a RUNNING status nor a current_position column.
  - My choices have no ids: they are a JSON list inside each question, and the guide's answer body is { question_id, choice_id }.
- How I solved it:
  - My ACTIVE status is the guide's RUNNING; the Week 10 check constraint already allows LOBBY, ACTIVE and CLOSED, so I kept it. The migration adds current_position as well as question_started_at.
  - choice_id is the choice's number in the list, counting from 1. The server saves it as answers.choice_index (counting from 0), so the answers table did not change.
- Decision I made and why: the answer request carries no time at all. Anything a client sends can be edited, so the server keeps question_started_at and measures each answer itself. A late or wrong answer still counts as answered, so a player who answered every question completes the game even with mistakes.
- Changes to my design set:
  - game_sessions has two new columns: current_position and question_started_at.
  - Every endpoint in my README endpoint tables exists, and none was dropped.
  - PATCH /sessions/:code changed: it now also takes current_position.
  - Three endpoints are new: /question, /answers and /leaderboard under /sessions/:code.
- What I would explain to a classmate: Read the score from the database, not from memory. increment() runs total_stars = total_stars + n inside PostgreSQL, so two answers saved at the same moment cannot overwrite each other. The UNIQUE (player_id, question_id) rule makes the second of two identical answers fail, so it is never counted twice.

## M4 · Automated tests and server preparation
- Dates worked: Dec 14, 2026 · Time spent: about 2 hours
- Goal: Get the API ready for a real server (Render) and prove its rules with automated tests: fast unit tests for the rules, and HTTP tests for every module.
- What I built:
  - Server preparation (feature/deploy-prep):
    - app.js trusts Render's proxy (trust proxy 1) and sends safe headers with helmet. crossOriginResourcePolicy is cross-origin, so cover pictures still load on another site.
    - CORS allows only the addresses in CORS_ORIGINS. A request with no Origin header (curl, Postman, the Hub's server) is not a browser, so it is allowed.
    - env.js accepts DATABASE_URL: when it is set, the five DB_ keys are not required. DB_SSL=true turns on SSL. database.js passes use_env_variable to sequelize-cli, and models/index.js connects with the URL.
    - npm run start:render runs db:migrate, then scripts/create-admin.js, then the server. No seeders run on the server.
    - render.yaml names the web service libraquest-api-quezon and the database libraquest-api-quezon-db (databaseName libraquest_db). JWT_SECRET is generateValue: true, and HUB_API_KEY, CORS_ORIGINS, ADMIN_SCHOOL_ID and ADMIN_PASSWORD are sync: false.
    - The README has a Deployment (Render) section and rows for the new keys.
  - Tests (feature/tests):
    - Jest setup: npm test (jest --runInBand) and npm run test:coverage, plus the jest block with globalSetup and collectCoverageFrom. When NODE_ENV is test, env.js uses <DB_NAME>_test, and global-setup rebuilds that database before every run.
    - Unit tests in tests/unit, using jest.mock so they never reach the database:
      - scoring: 0 ms = 100, at the limit = 50, wrong = 0, 1 ms late = 0;
      - gameplay.service: an answer from a player with no seat is refused, with expect(answerRepository.create).not.toHaveBeenCalled(); also the other checks in order, the transaction, and ties 1, 2, 2, 4;
      - auth.service: an unknown school ID and a wrong password throw the same error;
      - question.validator: two correct choices answer 400.
    - HTTP tests in tests/api, one file per module (accounts, question sets, questions, sessions, gameplay). Each has a success case and the important 400, 401, 403, 404 and 409 failures. Each checks res.body.error.code, makes its own new rows, and ends with afterAll(() => sequelize.close()).
    - The README has a "How to run the tests" section.
- Evidence:
  - PR #10 (feature/deploy-prep into main) and PR #11 (feature/tests into main).
  - Commits df2c028, 16fd062, ccc00d1, c6cfdaf, c7b1cac, 1c2dca4, 86afa11 and 6f85629.
  - npm run test:coverage: 85 tests in 11 files, all passing; 90.96% of lines.
  - Local check with CHECK_WEEK=14: 44 passed, 0 failed, including K (tests) and L (CORS).
  - Actions check on the branch: passed.
- Production rehearsal: on my computer, with an empty database, DATABASE_URL and NODE_ENV=production, npm run start:render ran every migration, create-admin made the ADMIN 2099-0900 (user_id 1), and the server started.
  - /health answered with the database "up", and the admin logged in.
  - A demo account could not log in, which proves no seed data reached the "server".
  - A CORS preflight from http://localhost:5173 got Access-Control-Allow-Origin back.
- Problem I hit:
  - During the rehearsal, create-admin said "Skipped" and the server could not start (EADDRINUSE). Later the check failed with "db:reset is for development only".
  - The rule "two correct choices answer 400" lives in my question validator, not in a service, so a service unit test could not reach it.
- How I solved it:
  - $env: variables exist only in the PowerShell window where they are typed. I set them and ran start:render in the same window, after stopping the old server that held port 3001. Then I cleared NODE_ENV and DATABASE_URL before running the check, so it ran in development again. I also learned that the check starts its own API on port 3099, so npm run dev is not needed for it.
  - question.validator.test.js runs the createRules chain on a fake request and calls the validate middleware, which throws the 400 VALIDATION_FAILED error. This needs no app and no database.
- Decision I made and why: no seeders on the server. Every demo account shares the public password LibraQuest-2026, so seeding the live database would give anyone a working login. The only account on a fresh server is the admin from ADMIN_SCHOOL_ID and ADMIN_PASSWORD, which are typed into Render and never committed.
- Changes to my design set: none to the tables. Two new optional settings, DATABASE_URL and DB_SSL, and the test database <DB_NAME>_test.
- What I would explain to a classmate: CORS is a rule for browsers only. curl and Postman ignore it, so it does not protect /results: the X-Hub-Key does. A unit test with jest.mock proves a rule in milliseconds, and not.toHaveBeenCalled() proves that a refused request never reached the database.

## M5 · API documentation and deployment
- Dates worked: Dec 14, 2026 · Time spent: about 2 hours
- Goal: Document every endpoint in OpenAPI 3 with Swagger UI, put LibraQuest online on Render, and prove from Postman that the live API plays a whole game.
- What I built:
  - API documentation (feature/api-docs):
    - The kit's docs routes are mounted in src/routes/index.js next to the Hub endpoints, before currentUser. GET /api/v1/openapi.json serves the document, and Swagger UI is at /api/v1/docs/ (titled "LibraQuest API docs").
    - src/docs/openapi.yaml documents all 26 operations under 6 tags: Hub Contract, Accounts, Question sets, Questions, Sessions and Gameplay. Every CHANGE_ME and AklatArena example is replaced, and two broken lines of the starter are fixed.
    - Each main object has a schema with the same fields as its toJson: User, QuestionSet, Question, GameSession, JoinResult, PlayerRow, CurrentQuestion, AnswerResult and LeaderboardRow, plus input schemas and Error/Meta.
    - Every route has a summary, its security (bearerAuth or hubKey), parameters with my validator limits, a request body with an example, the success response, and every error response with its real code.
    - tests/api/docs.api.test.js is switched on: 88 tests in 12 files, all passing, with 92.48% of lines covered.
  - Deployment: a Blueprint on render.com from render.yaml made the database libraquest-api-quezon-db and the web service libraquest-api-quezon. I typed the four sync: false values there: HUB_API_KEY, CORS_ORIGINS, ADMIN_SCHOOL_ID and ADMIN_PASSWORD.
  - Live API: https://libraquest-api-quezon.onrender.com/api/v1. /health answers "database": "up", /game-info shows developer markjohnnicholq-coder, and /docs/ answers 200. The free database was created on Dec 14, 2026 and expires around Jan 13, 2027.
  - Postman (feature/deploy): a "Live server" folder of 19 requests (120 in the collection), and a "Render" environment with the live baseUrl.
    - Against Render, the folder logs in as the admin, registers a host and two players (new school IDs and passwords made at run time), promotes the host, and plays one short game. It then closes the game and reads /results with the Hub key.
    - Locally it uses the seeded admin, so the local check still passes.
    - The environment file keeps adminSchoolId, adminPassword and hubKey empty: they are typed only in Postman.
  - README: the check badge, the "Live API:" line, a link to /docs/, and a "Deploying to Render" section with the steps, the free-plan limits and the troubleshooting table.
- Evidence:
  - PR #13 (feature/api-docs into main) and PR #14 (feature/deploy into main).
  - Commits 5da0862, d42e844, 04f4030, 699f6d0 and 4f5d9f9.
  - The Live server folder on Render: 19 requests, 29 tests, 0 failed. Game 288726 was played, closed and listed by /results.
  - Actions check on main after PR #14: passed.
  - Local check with CHECK_WEEK=15: 50 passed, 0 failed.
    - M: openapi.json is OpenAPI 3, with 26 operations, each with a summary and responses, and /docs shows Swagger UI.
    - N: the README names the live API, its /health is "up", and it is my build.
    - I: 120 requests and 234 tests, 0 failed.
- Problem I hit:
  - My first live Postman run failed from the first request: the admin login answered 401, so every later request had no admin token.
  - The live database has no seed data, so the requests that log in demo accounts cannot work on Render.
- How I solved it:
  - The password I copied from my notes was not the one I had typed into Render: a small x had become a capital X, and ss had become 5s. I read the exact value from the service's Environment tab, and the run passed. A 401 at login never says which part is wrong, and that is on purpose.
  - The Live server folder makes its own accounts through the API, and the admin promotes the host, exactly as a real first day on the server would go. The rest of the collection stays for the seeded local database.
- Decision I made and why:
  - No secret is written in any file. JWT_SECRET is generated by Render, the four other values are typed in the dashboard, and the Postman environment leaves them empty.
  - The live test accounts get random passwords each run, so no account with a known password is left on the live server.
- Changes to my design set:
  - None to the tables.
  - Compared with my README endpoint tables, every endpoint exists and none was dropped.
  - New since then: GET /openapi.json and GET /docs/ (Week 15), and the three gameplay endpoints and PATCH current_position (M3).
- What I would explain to a classmate:
  - The free service sleeps after 15 minutes, so the first request can take about a minute. That is not a crash.
  - Uploaded cover pictures vanish when the service restarts, because the free plan keeps no disk.
  - The free database is deleted after 30 days, so write the date down.

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
