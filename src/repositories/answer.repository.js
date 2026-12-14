// The only file that queries the answers table.
// It returns a row or a number. It never decides that something is an error.
const { Answer } = require('../models');

function create(data, { transaction }) {
  return Answer.create(data, { transaction });
}

// How many questions this player has answered (one row per question: UNIQUE rule).
function countByPlayer(playerId, { transaction }) {
  return Answer.count({ where: { player_id: playerId }, transaction });
}

module.exports = { create, countByPlayer };
