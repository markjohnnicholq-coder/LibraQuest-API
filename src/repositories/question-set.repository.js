// The only file that queries the question_sets table.
// It returns a row, a list or null. It never decides that something is an error.
const { Op } = require('sequelize');
const { QuestionSet, Question } = require('../models');
const { toOffset } = require('../utils/paginate');

function findAll() {
  return QuestionSet.findAll({ order: [['set_id', 'ASC']] });
}

function findAllByHost(hostId) {
  return QuestionSet.findAll({ where: { host_id: hostId }, order: [['set_id', 'ASC']] });
}

// Week 13: one page of sets, and how many there are in all.
// hostId null = every set (an admin). q is bound as a parameter by Sequelize, never pasted into SQL.
// sort was checked against a fixed list by the validator.
function findPage({ hostId = null, q, sort = 'set_id', order = 'asc', page, limit }) {
  const where = {};
  if (hostId !== null) where.host_id = hostId;
  if (q) where.title = { [Op.iLike]: `%${q}%` };
  return QuestionSet.findAndCountAll({
    where,
    order: [[sort, order.toUpperCase()], ['set_id', 'ASC']],
    ...toOffset({ page, limit }),
  });
}

// withQuestions: the set and its questions in ONE query (eager loading, no N+1).
function findById(id, { withQuestions = false } = {}) {
  if (!withQuestions) return QuestionSet.findByPk(id); // a row, or null
  return QuestionSet.findByPk(id, {
    include: [{ model: Question, as: 'questions' }],
    order: [[{ model: Question, as: 'questions' }, 'position', 'ASC']],
  });
}

// Week 13: locks the set's row until the transaction ends, so two questions
// added at the same moment cannot get the same position.
function lockById(id, { transaction }) {
  return QuestionSet.findByPk(id, { transaction, lock: transaction.LOCK.UPDATE });
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes) {
  return questionSet.update(changes);
}

function remove(questionSet) {
  return questionSet.destroy();
}

module.exports = { findAll, findAllByHost, findPage, findById, lockById, create, update, remove };
