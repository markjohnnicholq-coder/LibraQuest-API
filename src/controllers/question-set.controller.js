// Reads the validated input, calls one service function, picks the status.
// No try/catch: Express 5 passes a thrown error to the error handler.
const { matchedData } = require('express-validator');
const questionSetService = require('../services/question-set.service');
const { envelope } = require('../utils/paginate');
const { toJson: questionToJson } = require('../utils/question-json');

// What a client is allowed to see of a question set.
function toJson(questionSet) {
  return {
    id: questionSet.set_id,
    title: questionSet.title,
    description: questionSet.description,
    subject: questionSet.subject,
    grade_level: questionSet.grade_level,
    host_id: questionSet.host_id,
    cover_url: questionSet.cover_url,
    created_at: questionSet.created_at,
  };
}

// Week 13: every list answers { data: [...], meta: { page, limit, total, pages } }.
// An empty page is still 200.
async function list(req, res) {
  const { q, sort, order, page, limit } = matchedData(req);
  const { rows, count } = await questionSetService.list(req.user, { q, sort, order, page, limit });
  res.status(200).json(envelope(rows.map(toJson), count, { page, limit }));
}

// Week 13: ?include=questions adds the questions, in position order.
async function get(req, res) {
  const { id, include } = matchedData(req);
  const withQuestions = include === 'questions';
  const questionSet = await questionSetService.get(id, req.user, { withQuestions });
  const json = toJson(questionSet);
  if (withQuestions) json.questions = questionSet.questions.map(questionToJson);
  res.status(200).json(json);
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] }); // only fields that passed a rule
  const questionSet = await questionSetService.create(data, req.user);
  res.status(201).json(toJson(questionSet));
}

async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.update(id, changes, req.user);
  res.status(200).json(toJson(questionSet));
}

async function remove(req, res) {
  const { id } = matchedData(req);
  await questionSetService.remove(id, req.user);
  res.status(204).end();
}

// Week 13: the cover picture, already checked and saved by the uploadCover middleware.
async function uploadCover(req, res) {
  const { id } = matchedData(req);
  const questionSet = await questionSetService.setCover(id, req.file, req.user);
  res.status(200).json(toJson(questionSet));
}

module.exports = { list, get, create, update, remove, uploadCover };
