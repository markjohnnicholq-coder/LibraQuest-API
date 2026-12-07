// The rules of a LibraQuest game session. Says no by throwing a kit error.
// Never touches req or res.
const gameSessionRepository = require('../repositories/game-session.repository');
const questionSetService = require('./question-set.service');
const { constraintOf } = require('../errors/db-errors');
const { notFound, forbidden, conflict } = require('../errors/app-error');

// Hub Contract rule 5: six digits. 100000 to 999999 never starts with 0.
function randomCode() {
  return String(100000 + Math.floor(Math.random() * 900000));
}

async function findOrFail(code) {
  const gameSession = await gameSessionRepository.findByCode(code);
  if (!gameSession) {
    throw notFound('SESSION_NOT_FOUND', `No LibraQuest game uses the join code ${code}.`);
  }
  return gameSession;
}

// Rule: a host starts a game only with a question set they made (an admin with any set).
// questionSetService.get answers 404 for a missing set and 403 for another host's set.
async function create(questionSetId, user) {
  await questionSetService.get(questionSetId, user);

  // The server makes the join code. A random code may already be in use: the UNIQUE
  // rule on join_code tells us, and we try again with a new one.
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await gameSessionRepository.create({
        host_id: user.user_id,
        question_set_id: questionSetId,
        join_code: randomCode(),
      });
    } catch (error) {
      if (constraintOf(error) !== 'game_sessions_join_code_key') throw error;
    }
  }
  throw new Error('No free join code was found after 5 attempts.');
}

// Rule: anyone may look up a game by its join code.
function get(code) {
  return findOrFail(code);
}

// Rule: which status may follow which. A closed game is history and never reopens.
const NEXT_STATUS = {
  LOBBY: ['ACTIVE', 'CLOSED'],
  ACTIVE: ['CLOSED'],
  CLOSED: [],
};

// Rule: only the host of this game (or an admin) may start or end it.
async function changeStatus(code, status, user) {
  const gameSession = await findOrFail(code);
  if (gameSession.host_id !== user.user_id && user.role !== 'admin') {
    throw forbidden('Only the host who started this game may change its status.');
  }
  if (!NEXT_STATUS[gameSession.status].includes(status)) {
    throw conflict('INVALID_STATUS_CHANGE', `A ${gameSession.status} game cannot become ${status}.`);
  }
  const changes = { status };
  if (status === 'ACTIVE') changes.started_at = new Date();
  if (status === 'CLOSED') changes.ended_at = new Date();
  return gameSessionRepository.update(gameSession, changes);
}

module.exports = { findOrFail, create, get, changeStatus };
