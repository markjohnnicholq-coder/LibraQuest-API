// The rules of LibraQuest question sets. Says no by throwing a kit error.
// Never touches req or res.
const fs = require('fs');
const path = require('path');
const questionSetRepository = require('../repositories/question-set.repository');
const { notFound, forbidden } = require('../errors/app-error');

const COVERS_DIR = path.join(__dirname, '..', '..', 'uploads', 'covers');

async function findOrFail(id, options) {
  const questionSet = await questionSetRepository.findById(id, options);
  if (!questionSet) {
    throw notFound('QUESTION_SET_NOT_FOUND', `There is no question set with the id ${id}.`);
  }
  return questionSet;
}

// The host who made a set owns it. An admin may manage every set.
function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id || user.role === 'ADMIN';
}

// Rule: a host lists only the sets they made. An admin lists every set.
// Week 13: one page at a time, with an optional search word and sort.
function list(user, { q, sort, order, page, limit } = {}) {
  const hostId = user.role === 'ADMIN' ? null : user.user_id;
  return questionSetRepository.findPage({ hostId, q, sort, order, page, limit });
}

// Rule: only the owner (or an admin) may open a set, so its answers stay hidden
// from other hosts until the game is played.
// Week 13: withQuestions loads the set and its questions in one query (?include=questions).
async function get(id, user, { withQuestions = false } = {}) {
  const questionSet = await findOrFail(id, { withQuestions });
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

// Week 13: the set, but only for its owner (or an admin). Used by the question
// service, so the questions of a set follow the same owner rule as the set.
async function findOwnedOrFail(id, user, message = 'Only the host who made this question set may change it.') {
  const questionSet = await findOrFail(id);
  if (!isOwner(questionSet, user)) throw forbidden(message);
  return questionSet;
}

// Week 13: the cover picture. multer has already saved the file under a name we
// chose; when the caller may not change this set, that file is deleted again.
async function setCover(id, file, user) {
  let questionSet;
  try {
    questionSet = await findOwnedOrFail(id, user, 'Only the host who made this question set may change its cover.');
  } catch (error) {
    await fs.promises.rm(file.path, { force: true });
    throw error;
  }
  const oldCover = questionSet.cover_url;
  const updated = await questionSetRepository.update(questionSet, { cover_url: `/uploads/covers/${file.filename}` });
  if (oldCover) await fs.promises.rm(path.join(COVERS_DIR, path.basename(oldCover)), { force: true });
  return updated;
}

module.exports = { list, get, create, update, remove, findOwnedOrFail, setCover };
