// Reads the validated input, calls one service function, picks the status.
// No try/catch: Express 5 passes a thrown error to the error handler.
const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const { toJson } = require('../utils/question-json');
const { envelope } = require('../utils/paginate');

async function list(req, res) {
  const { id, page, limit } = matchedData(req);
  const { rows, count } = await questionService.list(id, { page, limit }, req.user);
  res.status(200).json(envelope(rows.map(toJson), count, { page, limit }));
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] }); // only fields that passed a rule: never "position"
  const question = await questionService.create(id, data, req.user);
  res.status(201).json(toJson(question));
}

async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const question = await questionService.update(id, questionId, changes, req.user);
  res.status(200).json(toJson(question));
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req);
  await questionService.remove(id, questionId, req.user);
  res.status(204).end();
}

module.exports = { list, create, update, remove };
