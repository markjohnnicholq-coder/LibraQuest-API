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

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
