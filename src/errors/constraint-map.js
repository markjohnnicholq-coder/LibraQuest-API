// A database rule was broken -> what the client should hear.
// The key is the constraint name from YOUR migration. PostgreSQL names a
// foreign key "<table>_<column>_fkey" when the migration does not name it.
// Write one entry for each constraint a client can hit. Example:
//
//   uq_player_nickname: {
//     status: 409,
//     code: 'NICKNAME_TAKEN',
//     message: 'That nickname is already used in this game.',
//   },
//
// A constraint that is not listed here still answers 409, with the code CONFLICT.
module.exports = {
  // users: school_id and email are UNIQUE (create-users migration; PostgreSQL names them <table>_<column>_key).
  users_school_id_key: {
    status: 409,
    code: 'SCHOOL_ID_TAKEN',
    message: 'An account with that school ID already exists.',
  },
  users_email_key: {
    status: 409,
    code: 'EMAIL_TAKEN',
    message: 'An account with that email already exists.',
  },
  // players: two players in one game cannot show the same nickname (create-players migration).
  uq_players_nickname_per_session: {
    status: 409,
    code: 'NICKNAME_TAKEN',
    message: 'That nickname is already used in this game.',
  },
  // answers: one answer per player per question (create-answers migration). Two answers
  // sent at the same moment: the second insert breaks this rule and nothing is counted twice.
  uq_answers_one_per_question: {
    status: 409,
    code: 'ALREADY_ANSWERED',
    message: 'You have already answered this question.',
  },
  // game_sessions.question_set_id is ON DELETE RESTRICT: a set a game used is history.
  game_sessions_question_set_id_fkey: {
    status: 409,
    code: 'QUESTION_SET_IN_USE',
    message: 'This question set was used in a game and cannot be deleted.',
  },
};
