// The rules of the questions in a question set. Says no by throwing a kit error.
// Never touches req or res.
const { sequelize } = require('../models');
const questionRepository = require('../repositories/question.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const gameSessionRepository = require('../repositories/game-session.repository');
const questionSetService = require('./question-set.service');
const { notFound, conflict } = require('../errors/app-error');

// Rule: once a game has used a set, its questions are history: the results of
// that game must keep pointing at the questions that were really asked.
async function assertNotFrozen(setId) {
  if ((await gameSessionRepository.countBySet(setId)) > 0) {
    throw conflict('QUESTION_SET_IN_USE_FROZEN', 'A game already used this question set, so its questions can no longer change.');
  }
}

async function findOrFail(setId, questionId, options) {
  const question = await questionRepository.findInSet(setId, questionId, options);
  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', `Question set ${setId} has no question with the id ${questionId}.`);
  }
  return question;
}

// The client sends [{ text, correct }]; the table keeps the texts and the index of the right one.
function toRow({ question_text, choices, time_limit_sec }) {
  const row = {};
  if (question_text !== undefined) row.question_text = question_text;
  if (time_limit_sec !== undefined) row.time_limit_sec = time_limit_sec;
  if (choices !== undefined) {
    row.choices = choices.map((choice) => choice.text.trim());
    row.correct_index = choices.findIndex((choice) => choice.correct);
  }
  return row;
}

// Rule: only the owner (or an admin) may read the questions, so the answers stay hidden.
async function list(setId, { page, limit }, user) {
  await questionSetService.findOwnedOrFail(setId, user, 'Only the host who made this question set may read its questions.');
  return questionRepository.listBySet(setId, { page, limit });
}

// Rule: the server sets the position (the next free one), never the client.
// The question and its choices are saved all-or-nothing, in one transaction.
async function create(setId, data, user) {
  await questionSetService.findOwnedOrFail(setId, user);
  await assertNotFrozen(setId);
  return sequelize.transaction(async (t) => {
    await questionSetRepository.lockById(setId, { transaction: t });
    const position = (await questionRepository.maxPosition(setId, { transaction: t })) + 1;
    return questionRepository.create({ ...toRow(data), set_id: setId, position }, { transaction: t });
  });
}

async function update(setId, questionId, changes, user) {
  await questionSetService.findOwnedOrFail(setId, user);
  await assertNotFrozen(setId);
  return sequelize.transaction(async (t) => {
    const question = await findOrFail(setId, questionId, { transaction: t });
    return questionRepository.update(question, toRow(changes), { transaction: t });
  });
}

// Rule: after a delete the positions stay 1..n with no gap. The delete and the
// renumbering happen together or not at all.
async function remove(setId, questionId, user) {
  await questionSetService.findOwnedOrFail(setId, user);
  await assertNotFrozen(setId);
  await sequelize.transaction(async (t) => {
    await questionSetRepository.lockById(setId, { transaction: t });
    const question = await findOrFail(setId, questionId, { transaction: t });
    await questionRepository.remove(question, { transaction: t });
    await questionRepository.renumber(setId, { transaction: t });
  });
}

module.exports = { list, create, update, remove };
