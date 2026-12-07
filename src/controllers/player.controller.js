// Reads the validated input, calls one service function, picks the status.
const { matchedData } = require('express-validator');
const playerService = require('../services/player.service');

async function join(req, res) {
  const { code, nickname } = matchedData(req);
  const { gameSession, player, created } = await playerService.join(code, nickname, req.user);

  // 201 Created for a new seat, 200 OK when the account already had one (rejoin).
  // The reply carries what the game screen needs to continue: stars and where the game is.
  res.status(created ? 201 : 200).json({
    player_id: player.player_id,
    nickname: player.nickname,
    score: player.total_stars,
    completed: player.finished_at !== null && player.finished_at !== undefined,
    rejoined: !created,
    game_session: {
      code: gameSession.join_code,
      status: gameSession.status,
    },
  });
}

// Nicknames and stars only: never a school ID, a full name or an email.
async function list(req, res) {
  const { code } = matchedData(req);
  const players = await playerService.list(code);
  res.status(200).json(players.map((player) => ({ nickname: player.nickname, score: player.total_stars })));
}

module.exports = { join, list };
