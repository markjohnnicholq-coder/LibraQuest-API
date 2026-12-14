# Data dictionary

Generated from the database by `npm run docs:dictionary` on 2026-12-14, then described by hand.

### `answers`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `answer_id` | integer | no | auto number | PK | Number of the answer, given by the database |
| `player_id` | integer | no |  | FK REFERENCES players(player_id) ON DELETE CASCADE; UNIQUE (uq_answers_one_per_question) | The seat that answered; together with question_id, one answer per player per question (409 ALREADY_ANSWERED) |
| `question_id` | integer | no |  | FK REFERENCES questions(question_id) ON DELETE CASCADE; UNIQUE (uq_answers_one_per_question) | The question answered; it must be the question on screen when the answer arrives |
| `choice_index` | integer | no |  |  | The choice picked, counted from 0 (the API sends choice_id = choice_index + 1) |
| `time_taken` | double precision | yes |  |  | Seconds from question_started_at to the moment the server received the answer, measured by the server |
| `correct` | boolean | no | `false` |  | True when choice_index equals the question's correct_index |
| `stars_earned` | integer | no | `0` | CHECK (ck_answers_stars_earned_not_negative) | Stars for this answer: round(100 × (1 − elapsed / (2 × time limit))) when correct and in time, otherwise 0 |
| `created_at` | timestamp with time zone | no | `now()` |  | When the answer was saved |

### `game_sessions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `session_id` | integer | no | auto number | PK | Number of the game, given by the database |
| `host_id` | integer | no |  | FK REFERENCES users(user_id) ON DELETE RESTRICT | The HOST or ADMIN account that created and runs the game |
| `question_set_id` | integer | no |  | FK REFERENCES question_sets(set_id) ON DELETE RESTRICT | The question set the game is played from; the set cannot be deleted while a game uses it |
| `join_code` | character varying(6) | no |  | UNIQUE (game_sessions_join_code_key); CHECK (ck_game_sessions_join_code_six_digits) | Six-digit code players type to join; unique, chosen at random by the server |
| `status` | character varying(20) | no | `'LOBBY'` | CHECK (ck_game_sessions_status_valid) | LOBBY (waiting for players), ACTIVE (questions running) or CLOSED (ended, never reopens); the API always writes upper case |
| `started_at` | timestamp with time zone | yes |  |  | When the host set the status to ACTIVE |
| `ended_at` | timestamp with time zone | yes |  |  | When the host set the status to CLOSED; GET /results lists only games with this set |
| `created_at` | timestamp with time zone | no | `now()` |  | When the game was created |
| `current_position` | integer | yes |  |  | Position of the question on screen (1..n); empty in the LOBBY |
| `question_started_at` | timestamp with time zone | yes |  |  | When the current question was shown; the server measures every answer from this moment |

### `players`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `player_id` | integer | no | auto number | PK | Number of the seat, given by the database |
| `session_id` | integer | no |  | FK REFERENCES game_sessions(session_id) ON DELETE CASCADE; UNIQUE (uq_players_one_seat_per_account); UNIQUE (uq_players_nickname_per_session) | The game this seat belongs to; the seat is deleted with the game |
| `user_id` | integer | no |  | FK REFERENCES users(user_id) ON DELETE RESTRICT; UNIQUE (uq_players_one_seat_per_account) | The account in the seat; one seat per account per game, so rejoining gives the same seat back |
| `nickname` | character varying(16) | no |  | UNIQUE (uq_players_nickname_per_session) | Name shown on the leaderboard, 2 to 16 characters, unique within the game |
| `total_stars` | integer | no | `0` | CHECK (ck_players_total_stars_not_negative) | Sum of stars_earned of this seat's answers, added in the same transaction as each answer |
| `finished_at` | timestamp with time zone | yes |  |  | When the player had answered every question of the set; set means "completed" for the Hub |
| `joined_at` | timestamp with time zone | no | `now()` |  | When the player first joined the game |

### `question_sets`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `set_id` | integer | no | auto number | PK | Number of the question set, given by the database |
| `title` | character varying(80) | no |  |  | Name of the set shown to hosts, 3 to 80 characters |
| `description` | text | yes |  |  | Optional longer text about the set, up to 500 characters |
| `subject` | character varying(50) | yes |  |  | Optional subject, for example "Dewey Decimal", up to 50 characters |
| `grade_level` | character varying(20) | yes |  |  | Optional level of the players, for example "College", up to 20 characters |
| `created_at` | timestamp with time zone | no | `now()` |  | When the set was created |
| `host_id` | integer | yes |  | FK REFERENCES users(user_id) ON DELETE RESTRICT | The account that owns the set; only that host or an admin may change it. Empty for sets from the seed data without an owner |
| `cover_url` | character varying(255) | yes |  |  | Path of the uploaded cover picture under /uploads, or empty when there is none |

### `questions`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `question_id` | integer | no | auto number | PK | Number of the question, given by the database |
| `set_id` | integer | no |  | FK REFERENCES question_sets(set_id) ON DELETE CASCADE | The question set it belongs to; questions are deleted with their set |
| `question_text` | text | no |  |  | The question shown to the players, 5 to 500 characters |
| `type` | character varying(20) | no | `'multiple_choice'` |  | Kind of question; only multiple_choice is used |
| `choices` | json | no |  |  | List of 2 to 6 choice texts, in the order shown |
| `correct_index` | integer | no |  |  | Index (from 0) of the one correct choice in choices; never sent to players |
| `time_limit_sec` | integer | no | `30` |  | Seconds the players have to answer, 5 to 120 |
| `created_at` | timestamp with time zone | no | `now()` |  | When the question was created |
| `position` | integer | yes |  |  | Order of the question in its set, 1..n, set by the server; questions move up when one is deleted |

### `users`

| Column | Type | Null | Default | Keys and rules | Description |
|---|---|---|---|---|---|
| `user_id` | integer | no | auto number | PK | Number of the account, given by the database |
| `school_id` | character varying(20) | no |  | UNIQUE (users_school_id_key) | School ID such as 2099-0001, used to log in; unique (409 SCHOOL_ID_TAKEN) |
| `full_name` | character varying(100) | no |  |  | Full name of the person, 2 to 100 characters |
| `email` | character varying(100) | no |  | UNIQUE (users_email_key) | Email address; unique (409 EMAIL_TAKEN) |
| `role` | character varying(20) | no | `'player'` |  | PLAYER, HOST or ADMIN; registering always makes a PLAYER and only an admin changes it (the API writes upper case) |
| `created_at` | timestamp with time zone | no | `now()` |  | When the account was created |
| `password_hash` | character varying(60) | yes |  |  | bcrypt hash of the password (cost 10), never sent by the API; empty for old seed accounts without a password |

