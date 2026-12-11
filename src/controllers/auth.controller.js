// Reads the validated input, calls one service function, picks the status.
// No try/catch: Express 5 passes a thrown error to the error handler.
const { matchedData } = require('express-validator');
const authService = require('../services/auth.service');
const env = require('../config/env');
const { toJson } = require('../utils/user-json');

async function register(req, res) {
  const user = await authService.register(matchedData(req));
  res.status(201).json({ user: toJson(user) });
}

async function login(req, res) {
  const { school_id, password } = matchedData(req);
  const { user, token } = await authService.login(school_id, password);
  res.status(200).json({ token, token_type: 'Bearer', expires_in: env.jwt.expiresIn, user: toJson(user) });
}

// req.account is read fresh from the database by current-user.js.
async function me(req, res) {
  res.status(200).json({ user: toJson(req.account) });
}

module.exports = { register, login, me };
