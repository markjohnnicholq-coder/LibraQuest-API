// The rules for taking a seat in a LibraQuest game (Design Change Notice 01: rejoin).
// Never touches req or res.
const gameSessionService = require('./game-session.service');
const playerRepository = require('../repositories/player.repository');
const gameInfo = require('../config/game-info');
const { constraintOf } = require('../errors/db-errors');
const { conflict } = require('../errors/app-error');

async function join(code, nickname, user) {
  const gameSession = await gameSessionService.findOrFail(code);

  // Rejoin: this account already has a seat in this game. Same seat, same stars,
  // even if the game has started and even if a different nickname was typed.
  const seat = await playerRepository.findSeat(gameSession.session_id, user.user_id);
  if (seat) return { gameSession, player: seat, created: false };

  // A new seat: only while the game is still in the lobby, and only if there is room.
  if (gameSession.status === 'CLOSED') {
    throw conflict('SESSION_ENDED', 'This LibraQuest game has already ended.');
  }
  if (gameSession.status !== 'LOBBY') {
    throw conflict('SESSION_NOT_JOINABLE', 'This LibraQuest game has already started. New players cannot join.');
  }
  const seatsTaken = await playerRepository.countBySession(gameSession.session_id);
  if (seatsTaken >= gameInfo.max_players) {
    throw conflict('SESSION_FULL', `This LibraQuest game already has ${gameInfo.max_players} players.`);
  }

  try {
    const player = await playerRepository.create({
      session_id: gameSession.session_id,
      user_id: user.user_id,
      nickname,
    });
    return { gameSession, player, created: true };
  } catch (error) {
    // The same account sent two join requests at the same moment and the other one won:
    // the one-seat rule stopped a second seat. Answer with the seat that exists.
    if (constraintOf(error) === 'uq_players_one_seat_per_account') {
      const existing = await playerRepository.findSeat(gameSession.session_id, user.user_id);
      return { gameSession, player: existing, created: false };
    }
    throw error; // a nickname already used in this game reaches the error handler as 409 (Step 6)
  }
}

// Rule: anyone may see who is playing, but only nicknames and stars.
async function list(code) {
  const gameSession = await gameSessionService.findOrFail(code);
  return playerRepository.listBySession(gameSession.session_id);
}

module.exports = { join, list };
