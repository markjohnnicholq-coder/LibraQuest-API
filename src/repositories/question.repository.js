// The only file that queries the questions table.
// It returns a row, a list or null. It never decides that something is an error.
const { Question, sequelize } = require('../models');
const { toOffset } = require('../utils/paginate');

// A question counts only inside its own set: /question-sets/1/questions/9 is
// "not found" when question 9 belongs to set 2.
function findInSet(setId, questionId, options = {}) {
  return Question.findOne({ where: { question_id: questionId, set_id: setId }, ...options });
}

function listBySet(setId, { page, limit }) {
  return Question.findAndCountAll({
    where: { set_id: setId },
    order: [['position', 'ASC'], ['question_id', 'ASC']],
    ...toOffset({ page, limit }),
  });
}

async function maxPosition(setId, { transaction }) {
  const max = await Question.max('position', { where: { set_id: setId }, transaction });
  return max || 0;
}

function create(data, { transaction }) {
  return Question.create(data, { transaction });
}

function update(question, changes, { transaction }) {
  return question.update(changes, { transaction });
}

function remove(question, { transaction }) {
  return question.destroy({ transaction });
}

// Numbers the questions of a set 1..n again (after a delete), keeping their order.
function renumber(setId, { transaction }) {
  return sequelize.query(
    `UPDATE questions AS q
        SET position = numbered.n
       FROM (SELECT question_id, ROW_NUMBER() OVER (ORDER BY position, question_id) AS n
               FROM questions
              WHERE set_id = :setId) AS numbered
      WHERE q.question_id = numbered.question_id`,
    { replacements: { setId }, transaction }
  );
}

// Week 13 (M3): how many questions a game will ask, and the one at a position.
function countBySet(setId, options = {}) {
  return Question.count({ where: { set_id: setId }, ...options });
}

function findAtPosition(setId, position) {
  return Question.findOne({ where: { set_id: setId, position } });
}

module.exports = { findInSet, listBySet, maxPosition, create, update, remove, renumber, countBySet, findAtPosition };
