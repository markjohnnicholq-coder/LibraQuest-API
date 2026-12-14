// Reads the validated input, calls one service function, picks the status.
const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');

// The question on screen. choice ids count from 1; the correct one is never sent.
async function currentQuestion(req, res) {
  const { code } = matchedData(req);
  const { gameSession, question, total } = await gameplayService.currentQuestion(code, req.user);
  res.status(200).json({
    position: gameSession.current_position,
    total_questions: total,
    question_id: question.question_id,
    question_text: question.question_text,
    time_limit_sec: question.time_limit_sec,
    question_started_at: gameSession.question_started_at,
    choices: (question.choices || []).map((text, i) => ({ id: i + 1, text })),
  });
}

async function answer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const body = matchedData(req, { locations: ['body'] });
  const result = await gameplayService.answer(code, body, req.user);
  res.status(201).json(result);
}

async function leaderboard(req, res) {
  const { code, limit } = matchedData(req);
  const { rows, total, limit: used } = await gameplayService.leaderboard(code, limit);
  res.status(200).json({ data: rows, meta: { limit: used, total } });
}

module.exports = { currentQuestion, answer, leaderboard };
