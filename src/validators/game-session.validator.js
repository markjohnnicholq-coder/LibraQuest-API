// The shape of a good game-session request, read off the game_sessions and
// players migrations. Never asks the database.
const { body, param, query } = require('express-validator');

// Hub Contract rule 5: a join code is six digits and does not start with 0.
const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/).withMessage('code must be six digits and must not start with 0');

const createRules = [
  body('question_set_id')                               // question_set_id INTEGER NOT NULL
    .exists().withMessage('question_set_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_set_id must be a positive whole number')
    .toInt(),
];

// One PATCH does one thing: start (ACTIVE) or end (CLOSED) the game, or move it to the
// next question (current_position). LOBBY is where every game begins.
const updateRules = [
  codeParam,
  body().custom((value) => {
    const sent = ['status', 'current_position'].filter((key) => value && value[key] !== undefined);
    if (sent.length !== 1) throw new Error('send either status or current_position, not both and not neither');
    return true;
  }),
  body('status')
    .optional()
    .isIn(['ACTIVE', 'CLOSED']).withMessage('status must be ACTIVE or CLOSED'),
  body('current_position')                              // game_sessions.current_position INTEGER
    .optional()
    .isInt({ min: 1 }).withMessage('current_position must be a whole number from 1')
    .toInt(),
];

// Week 13 (M3): an answer names the question and one of its choices. The server measures the time.
const answerRules = [
  codeParam,
  body('question_id')                                   // answers.question_id INTEGER NOT NULL
    .exists().withMessage('question_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_id must be a positive whole number')
    .toInt(),
  body('choice_id')                                     // saved as answers.choice_index = choice_id - 1
    .exists().withMessage('choice_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('choice_id must be a whole number from 1')
    .toInt(),
];

const joinRules = [
  codeParam,
  body('nickname')                                      // nickname VARCHAR(16) NOT NULL
    .exists().withMessage('nickname is required')
    .bail()
    .isString().withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 16 }).withMessage('nickname must be 2 to 16 characters long'),
];

// ?limit=10: how many rows of the leaderboard, 1 to 50 (the same limit as every list).
const leaderboardRules = [
  codeParam,
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit must be 1 to 50').toInt(),
];

module.exports = { codeParam, createRules, updateRules, answerRules, joinRules, leaderboardRules };
