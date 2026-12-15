// HTTP tests of Module 1: question sets. Every test makes its own new set,
// so no test depends on another one.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let host;       // 2099-0001
let otherHost;  // 2099-0007
let player;     // 2099-0002

beforeAll(async () => {
  host = await bearer('2099-0001');
  otherHost = await bearer('2099-0007');
  player = await bearer('2099-0002');
});

async function newSet(title = `Shelf Test ${Date.now()}`) {
  const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title, subject: 'Library Science' });
  return res.body;
}

test('a host creates a set and becomes its owner', async () => {
  const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: 'Catalog Basics', subject: 'Library Science' });
  expect(res.status).toBe(201);
  expect(res.body).toMatchObject({ id: expect.any(Number), title: 'Catalog Basics' });
});

test('a title that is too short answers 400 VALIDATION_FAILED', async () => {
  const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: 'ab' });
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});

test('a body that is not JSON answers 400 INVALID_JSON', async () => {
  const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).set('Content-Type', 'application/json').send('{"title": ');
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('INVALID_JSON');
});

test('no token answers 401 AUTH_REQUIRED', async () => {
  const res = await request(app).get('/api/v1/question-sets');
  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('AUTH_REQUIRED');
});

test('a player answers 403 FORBIDDEN', async () => {
  const res = await request(app).get('/api/v1/question-sets').set('Authorization', player);
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
});

test('the list pages: { data, meta }', async () => {
  await newSet();
  const res = await request(app).get('/api/v1/question-sets?page=1&limit=1').set('Authorization', host);
  expect(res.status).toBe(200);
  expect(res.body.data).toHaveLength(1);
  expect(res.body.meta).toMatchObject({ page: 1, limit: 1, total: expect.any(Number) });
});

test('a sort column that is not allowed answers 400', async () => {
  const res = await request(app).get('/api/v1/question-sets?sort=password_hash').set('Authorization', host);
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});

test('a set that does not exist answers 404 QUESTION_SET_NOT_FOUND', async () => {
  const res = await request(app).get('/api/v1/question-sets/999999').set('Authorization', host);
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('the owner changes the title', async () => {
  const set = await newSet();
  const res = await request(app).patch(`/api/v1/question-sets/${set.id}`).set('Authorization', host).send({ title: 'Renamed Set' });
  expect(res.status).toBe(200);
  expect(res.body.title).toBe('Renamed Set');
});

test('another host may not change it: 403 FORBIDDEN', async () => {
  const set = await newSet();
  const res = await request(app).patch(`/api/v1/question-sets/${set.id}`).set('Authorization', otherHost).send({ title: 'Not Mine' });
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
});

// Week 17 (test report, section 7): the owner rule on reading and deleting never ran in Jest.
test('another host may not read it: 403 FORBIDDEN', async () => {
  const set = await newSet();
  const res = await request(app).get(`/api/v1/question-sets/${set.id}`).set('Authorization', otherHost);
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
});

test('another host may not delete it: 403 FORBIDDEN, and the set is still there', async () => {
  const set = await newSet();
  const del = await request(app).delete(`/api/v1/question-sets/${set.id}`).set('Authorization', otherHost);
  expect(del.status).toBe(403);
  expect(del.body.error.code).toBe('FORBIDDEN');
  const still = await request(app).get(`/api/v1/question-sets/${set.id}`).set('Authorization', host);
  expect(still.status).toBe(200);
});

test('the owner deletes an unused set: 204, then 404', async () => {
  const set = await newSet();
  const del = await request(app).delete(`/api/v1/question-sets/${set.id}`).set('Authorization', host);
  expect(del.status).toBe(204);
  const again = await request(app).get(`/api/v1/question-sets/${set.id}`).set('Authorization', host);
  expect(again.status).toBe(404);
});

test('a set a game has used cannot be deleted: 409 QUESTION_SET_IN_USE', async () => {
  const set = await newSet();
  await request(app).post('/api/v1/sessions').set('Authorization', host).send({ question_set_id: set.id });
  const res = await request(app).delete(`/api/v1/question-sets/${set.id}`).set('Authorization', host);
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('QUESTION_SET_IN_USE');
});
