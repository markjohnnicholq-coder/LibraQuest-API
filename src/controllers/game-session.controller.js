// Reads the validated input, calls one service function, picks the status.
const { matchedData } = require('express-validator');
const gameSessionService = require('../services/game-session.service');

// What a client is allowed to see of a game session.
function toJson(gameSession) {
  return {
    code: gameSession.join_code,
    status: gameSession.status,
    question_set_id: gameSession.question_set_id,
    started_at: gameSession.started_at,
    ended_at: gameSession.ended_at,
    created_at: gameSession.created_at,
  };
}

async function create(req, res) {
  const { question_set_id: questionSetId } = matchedData(req, { locations: ['body'] });
  const gameSession = await gameSessionService.create(questionSetId, req.user);
  res.status(201).json(toJson(gameSession));
}

async function get(req, res) {
  const { code } = matchedData(req);
  const gameSession = await gameSessionService.get(code);
  res.status(200).json(toJson(gameSession));
}

async function changeStatus(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { status } = matchedData(req, { locations: ['body'] });
  const gameSession = await gameSessionService.changeStatus(code, status, req.user);
  res.status(200).json(toJson(gameSession));
}

module.exports = { create, get, changeStatus };
