// The only file that queries the players table (the seats of a game session).
const { Player } = require('../models');

// The seat of one account in one game session, or null. This one query is the rejoin rule.
function findSeat(sessionId, userId) {
  return Player.findOne({ where: { session_id: sessionId, user_id: userId } });
}

function countBySession(sessionId) {
  return Player.count({ where: { session_id: sessionId } });
}

// Leaderboard order: most stars first, then whoever joined first.
function listBySession(sessionId) {
  return Player.findAll({
    where: { session_id: sessionId },
    order: [['total_stars', 'DESC'], ['joined_at', 'ASC']],
  });
}

function create(data) {
  return Player.create(data);
}

// Week 13 (M3): adds stars inside the database (total_stars = total_stars + n), so two
// answers saved at the same moment never overwrite each other's stars.
function addStars(playerId, stars, { transaction }) {
  return Player.increment('total_stars', { by: stars, where: { player_id: playerId }, transaction });
}

// The player has answered every question: that is "completed" (README).
function markFinished(playerId, { transaction }) {
  return Player.update(
    { finished_at: new Date() },
    { where: { player_id: playerId, finished_at: null }, transaction }
  );
}

function findById(playerId, { transaction }) {
  return Player.findByPk(playerId, { transaction });
}

module.exports = { findSeat, countBySession, listBySession, create, addStars, markFinished, findById };
