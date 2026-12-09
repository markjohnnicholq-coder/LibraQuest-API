// The shape of a good question-set request. One chain per field, read off the
// question_sets migration. Never asks the database.
const { body, param } = require('express-validator');

const idParam = param('id')
  .isInt({ min: 1 }).withMessage('id must be a positive whole number')
  .toInt();

const title = () => body('title')                       // title VARCHAR(80) NOT NULL
  .exists().withMessage('title is required')
  .bail()
  .isString().withMessage('title must be text')
  .bail()
  .trim()
  .isLength({ min: 3, max: 80 }).withMessage('title must be 3 to 80 characters long');

const description = () => body('description')           // description TEXT, may be NULL
  .optional({ values: 'null' })
  .isString().withMessage('description must be text')
  .bail()
  .trim()
  .isLength({ max: 500 }).withMessage('description must be at most 500 characters long');

const subject = () => body('subject')                   // subject VARCHAR(50), may be NULL
  .optional({ values: 'null' })
  .isString().withMessage('subject must be text')
  .bail()
  .trim()
  .isLength({ max: 50 }).withMessage('subject must be at most 50 characters long');

const gradeLevel = () => body('grade_level')            // grade_level VARCHAR(20), may be NULL
  .optional({ values: 'null' })
  .isString().withMessage('grade_level must be text')
  .bail()
  .trim()
  .isLength({ max: 20 }).withMessage('grade_level must be at most 20 characters long');

const createRules = [title(), description(), subject(), gradeLevel()];

// PATCH changes only what is sent: every field is optional, but not all of them at once.
const UPDATABLE = ['title', 'description', 'subject', 'grade_level'];
const updateRules = [
  idParam,
  title().optional(),
  description(),
  subject(),
  gradeLevel(),
  body().custom((value) => {
    const sent = Object.keys(value || {});
    if (!sent.some((key) => UPDATABLE.includes(key))) {
      throw new Error(`send at least one of: ${UPDATABLE.join(', ')}`);
    }
    return true;
  }),
];

module.exports = { idParam, createRules, updateRules };
