// HTTP tests of the question bank (Week 13): questions under their set.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let host;
let player;

beforeAll(async () => {
  host = await bearer('2099-0001');
  player = await bearer('2099-0002');
});

const goodQuestion = (text = 'Which Dewey class holds religion?') => ({
  question_text: text,
  choices: [{ text: '200', correct: true }, { text: '400', correct: false }, { text: '600', correct: false }],
  time_limit_sec: 20,
});

async function newSet() {
  const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: `Bank Test ${Date.now()}` });
  return res.body.id;
}

test('the owner adds a question; the server sets position 1', async () => {
  const setId = await newSet();
  const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send({ ...goodQuestion(), position: 99 });
  expect(res.status).toBe(201);
  expect(res.body.position).toBe(1);
  expect(res.body.choices.filter((c) => c.correct)).toHaveLength(1);
});

test('two correct choices answer 400 VALIDATION_FAILED', async () => {
  const setId = await newSet();
  const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host)
    .send({ question_text: 'Two right answers?', choices: [{ text: 'A', correct: true }, { text: 'B', correct: true }] });
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});

test('a player may not add a question: 403 FORBIDDEN', async () => {
  const setId = await newSet();
  const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', player).send(goodQuestion());
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
});

test('a question of another set answers 404 QUESTION_NOT_FOUND', async () => {
  const setA = await newSet();
  const setB = await newSet();
  const q = await request(app).post(`/api/v1/question-sets/${setA}/questions`).set('Authorization', host).send(goodQuestion());
  const res = await request(app).patch(`/api/v1/question-sets/${setB}/questions/${q.body.id}`).set('Authorization', host).send({ time_limit_sec: 30 });
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('QUESTION_NOT_FOUND');
});

test('deleting a question closes the gap in the positions', async () => {
  const setId = await newSet();
  const first = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send(goodQuestion('First question here'));
  await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send(goodQuestion('Second question here'));
  const del = await request(app).delete(`/api/v1/question-sets/${setId}/questions/${first.body.id}`).set('Authorization', host);
  expect(del.status).toBe(204);
  const list = await request(app).get(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host);
  expect(list.body.data.map((q) => [q.question_text, q.position])).toEqual([['Second question here', 1]]);
});

test('a set a game has used is frozen: 409 QUESTION_SET_IN_USE_FROZEN', async () => {
  const setId = await newSet();
  await request(app).post('/api/v1/sessions').set('Authorization', host).send({ question_set_id: setId });
  const res = await request(app).post(`/api/v1/question-sets/${setId}/questions`).set('Authorization', host).send(goodQuestion());
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('QUESTION_SET_IN_USE_FROZEN');
});
