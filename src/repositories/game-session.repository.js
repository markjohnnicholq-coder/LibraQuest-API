// The only file that queries the game_sessions table.
// It returns a row or null. It never decides that something is an error.
const { GameSession } = require('../models');

function findByCode(code) {
  return GameSession.findOne({ where: { join_code: code } }); // a row, or null
}

function create(data) {
  return GameSession.create(data);
}

function update(gameSession, changes) {
  return gameSession.update(changes);
}

// Week 13: how many games used a question set. More than 0 = the set is frozen.
function countBySet(setId) {
  return GameSession.count({ where: { question_set_id: setId } });
}

module.exports = { findByCode, create, update, countBySet };
