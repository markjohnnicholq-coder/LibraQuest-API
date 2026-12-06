// The rules of LibraQuest question sets. Says no by throwing a kit error.
// Never touches req or res.
const questionSetRepository = require('../repositories/question-set.repository');
const { notFound, forbidden } = require('../errors/app-error');

async function findOrFail(id) {
  const questionSet = await questionSetRepository.findById(id);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `There is no question set with the id ${id}.`);
  }
  return questionSet;
}

// The host who made a set owns it. An admin may manage every set.
function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id || user.role === 'admin';
}

// Rule: a host lists only the sets they made. An admin lists every set.
function list(user) {
  return user.role === 'admin'
    ? questionSetRepository.findAll()
    : questionSetRepository.findAllByHost(user.user_id);
}

// Rule: only the owner (or an admin) may open a set, so its answers stay hidden
// from other hosts until the game is played.
async function get(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set was made by another host.');
  }
  return questionSet;
}

// Rule: the owner is always the host who creates the set. A client never chooses host_id.
function create(data, user) {
  return questionSetRepository.create({ ...data, host_id: user.user_id });
}

// Rule: only the owner (or an admin) may change a set.
async function update(id, changes, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) {
    throw forbidden('Only the host who made this question set may change it.');
  }
  return questionSetRepository.update(questionSet, changes);
}

// Rule: only the owner (or an admin) may delete a set. A set already used by a
// game session cannot be deleted: the database refuses, and the client gets 409.
async function remove(id, user) {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) {
    throw forbidden('Only the host who made this question set may delete it.');
  }
  await questionSetRepository.remove(questionSet);
}

module.exports = { list, get, create, update, remove };
