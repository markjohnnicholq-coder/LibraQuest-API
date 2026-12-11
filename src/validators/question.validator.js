// The shape of a good question request, read off the questions migration.
// Never asks the database. There is no rule for "position": the server sets it.
const { body, param } = require('express-validator');
const { pageRules } = require('./list.validator');

const setIdParam = param('id')
  .isInt({ min: 1 }).withMessage('id must be a positive whole number')
  .toInt();

const questionIdParam = param('questionId')
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

const questionText = () => body('question_text')        // question_text TEXT NOT NULL
  .exists().withMessage('question_text is required')
  .bail()
  .isString().withMessage('question_text must be text')
  .bail()
  .trim()
  .isLength({ min: 5, max: 500 }).withMessage('question_text must be 5 to 500 characters long');

// choices JSON NOT NULL + correct_index INTEGER NOT NULL.
// The client sends [{ "text": "...", "correct": true }, ...]: 2 to 6 choices, exactly one correct.
const choices = () => body('choices')
  .exists().withMessage('choices is required')
  .bail()
  .isArray({ min: 2, max: 6 }).withMessage('choices must be a list of 2 to 6 choices')
  .bail()
  .custom((list) => {
    list.forEach((choice, i) => {
      if (!choice || typeof choice !== 'object' || Array.isArray(choice)) {
        throw new Error(`choices[${i}] must be an object with "text" and "correct"`);
      }
      if (typeof choice.text !== 'string' || choice.text.trim().length < 1 || choice.text.trim().length > 100) {
        throw new Error(`choices[${i}].text must be text of 1 to 100 characters`);
      }
      if (typeof choice.correct !== 'boolean') {
        throw new Error(`choices[${i}].correct must be true or false`);
      }
    });
    const correct = list.filter((choice) => choice.correct).length;
    if (correct !== 1) throw new Error(`exactly one choice must be correct (found ${correct})`);
    return true;
  });

const timeLimit = () => body('time_limit_sec')           // time_limit_sec INTEGER NOT NULL DEFAULT 30
  .optional()
  .isInt({ min: 5, max: 120 }).withMessage('time_limit_sec must be a whole number from 5 to 120')
  .toInt();

const listRules = [setIdParam, ...pageRules];

const createRules = [setIdParam, questionText(), choices(), timeLimit()];

// PATCH changes only what is sent: every field is optional, but not all of them at once.
// When choices is sent, the whole list is sent and checked again.
const UPDATABLE = ['question_text', 'choices', 'time_limit_sec'];
const updateRules = [
  setIdParam,
  questionIdParam,
  questionText().optional(),
  choices().optional(),
  timeLimit(),
  body().custom((value) => {
    const sent = Object.keys(value || {});
    if (!sent.some((key) => UPDATABLE.includes(key))) {
      throw new Error(`send at least one of: ${UPDATABLE.join(', ')}`);
    }
    return true;
  }),
];

const removeRules = [setIdParam, questionIdParam];

module.exports = { listRules, createRules, updateRules, removeRules };
