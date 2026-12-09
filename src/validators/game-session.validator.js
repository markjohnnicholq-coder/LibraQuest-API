// The shape of a good game-session request, read off the game_sessions and
// players migrations. Never asks the database.
const { body, param } = require('express-validator');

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

// A client may only ask to start (ACTIVE) or end (CLOSED) a game. LOBBY is where every game begins.
const statusRules = [
  codeParam,
  body('status')
    .exists().withMessage('status is required')
    .bail()
    .isIn(['ACTIVE', 'CLOSED']).withMessage('status must be ACTIVE or CLOSED'),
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

module.exports = { codeParam, createRules, statusRules, joinRules };
