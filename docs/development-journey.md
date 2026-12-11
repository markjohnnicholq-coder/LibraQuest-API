# Development journey: LibraQuest API

Student: Mark John Nichol R. Quezon · Section: 3-2 · Group: Team 5 (LibraQuest)

One entry per milestone, written the week you did it. Newest at the bottom.

## M1 · Accounts, passwords and tokens
- Dates worked: Dec 9, 2026 (setup so far; M1 still in progress) · Time spent: about 1 hour
- Goal: Install the Weeks 12-18 kit on top of my finished Week 11 code, so I can start building login.
- What I built: Merged Week 11 into main (PR #3), made the feature/auth branch, copied in the kit (security, tests, docs, check script), added JWT_SECRET, JWT_EXPIRES_IN and CORS_ORIGINS to .env.example and src/config/env.js, and updated .gitignore.
- Evidence: PR #3 (Week 11 into main) · commit 0047b98 "chore: install the Weeks 12-18 kit" · Actions check: 26 passed, 0 failed
- Problem I hit: Week 11 was only in develop, not in main. My JWT_SECRET was the placeholder text instead of a real secret, sequelize-cli stayed in devDependencies, and my first push failed with "Could not resolve host: github.com".
- How I solved it: I merged PR #3 before making feature/auth, generated a real 64-character secret with the crypto command, ran npm install --save-prod sequelize-cli, and pushed again once my connection came back.
- Decision I made and why: I kept my roles in lower case (player, host, admin) for now, because my Week 11 code and seeds use them. The cost: the new check expects PLAYER, so I must change them during M1.
- Changes to my design set: none yet (users gets password_hash later in M1)
- What I would explain to a classmate: The secret signs every login token, so it must be long and random, it stays only in .env, and it is never committed.

## M2 · The question bank

## M3 · Gameplay

## M4 · Automated tests and server preparation

## M5 · API documentation and deployment

## M6 · The SE1 portfolio and the release

## M7 · The Test Report
