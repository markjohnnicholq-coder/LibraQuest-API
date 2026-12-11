// The shape of a good account request, read off the users migration.
// Never asks the database.
const { body, param } = require('express-validator');

const ROLES = ['PLAYER', 'HOST', 'ADMIN'];

// No rule for "role": with matchedData, a "role" in the body never reaches the
// service, so every new account is a PLAYER.
const registerRules = [
  body('school_id')                                     // school_id VARCHAR(20) NOT NULL UNIQUE
    .exists().withMessage('school_id is required')
    .bail()
    .isString().withMessage('school_id must be text')
    .bail()
    .trim()
    .matches(/^\d{4}-\d{4}$/).withMessage('school_id must look like 2099-0001'),
  body('full_name')                                     // full_name VARCHAR(100) NOT NULL
    .exists().withMessage('full_name is required')
    .bail()
    .isString().withMessage('full_name must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('full_name must be 2 to 100 characters long'),
  body('email')                                         // email VARCHAR(100) NOT NULL UNIQUE
    .exists().withMessage('email is required')
    .bail()
    .isString().withMessage('email must be text')
    .bail()
    .trim()
    .isEmail().withMessage('email must be a valid email address')
    .bail()
    .isLength({ max: 100 }).withMessage('email must be at most 100 characters long'),
  body('password')                                      // bcrypt reads only 72 bytes
    .exists().withMessage('password is required')
    .bail()
    .isString().withMessage('password must be text')
    .bail()
    .isLength({ min: 8, max: 72 }).withMessage('password must be 8 to 72 characters long')
    .bail()
    .matches(/[A-Za-z]/).withMessage('password must contain a letter')
    .bail()
    .matches(/[0-9]/).withMessage('password must contain a number'),
];

// Only "is it there and is it text": a format rule here would answer 400 for an
// unknown school ID, and that would tell strangers something.
const loginRules = [
  body('school_id')
    .exists().withMessage('school_id is required')
    .bail()
    .isString().withMessage('school_id must be text'),
  body('password')
    .exists().withMessage('password is required')
    .bail()
    .isString().withMessage('password must be text'),
];

const roleRules = [
  param('id')
    .isInt({ min: 1 }).withMessage('id must be a positive whole number')
    .toInt(),
  body('role')
    .exists().withMessage('role is required')
    .bail()
    .isIn(ROLES).withMessage('role must be PLAYER, HOST or ADMIN'),
];

module.exports = { registerRules, loginRules, roleRules };
