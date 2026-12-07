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

module.exports = { findSeat, countBySession, listBySession, create };
