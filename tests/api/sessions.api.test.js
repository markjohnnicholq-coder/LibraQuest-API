// HTTP tests of Module 2: game sessions and joining. Each test starts its own game.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let host;
let player;
let secondPlayer;

beforeAll(async () => {
  host = await bearer('2099-0001');
  player = await bearer('2099-0002');
  secondPlayer = await bearer('2099-0003');
});

async function newGame() {
  const set = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: `Game Set ${Date.now()}` });
  const game = await request(app).post('/api/v1/sessions').set('Authorization', host).send({ question_set_id: set.body.id });
  return game.body.code;
}

test('a host starts a game in the LOBBY with a six-digit code', async () => {
  const set = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: 'Lobby Set' });
  const res = await request(app).post('/api/v1/sessions').set('Authorization', host).send({ question_set_id: set.body.id });
  expect(res.status).toBe(201);
  expect(res.body.status).toBe('LOBBY');
  expect(res.body.code).toMatch(/^[1-9][0-9]{5}$/);
});

test('a player may not start a game: 403 FORBIDDEN', async () => {
  const res = await request(app).post('/api/v1/sessions').set('Authorization', player).send({ question_set_id: 1 });
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
});

test('a code that is not six digits answers 400', async () => {
  const res = await request(app).get('/api/v1/sessions/12345');
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('VALIDATION_FAILED');
});

test('a code no game uses answers 404 SESSION_NOT_FOUND', async () => {
  const res = await request(app).get('/api/v1/sessions/999999');
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('SESSION_NOT_FOUND');
});

test('joining needs a login: 401', async () => {
  const code = await newGame();
  const res = await request(app).post(`/api/v1/sessions/${code}/players`).send({ nickname: 'NoLogin' });
  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('AUTH_REQUIRED');
});

test('a player joins (201), and joining again gives the same seat back (200)', async () => {
  const code = await newGame();
  const first = await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', player).send({ nickname: 'ShelfHero' });
  const again = await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', player).send({ nickname: 'OtherName' });
  expect(first.status).toBe(201);
  expect(again.status).toBe(200);
  expect(again.body).toMatchObject({ player_id: first.body.player_id, nickname: 'ShelfHero', rejoined: true });
});

test('a nickname already used in the game answers 409 NICKNAME_TAKEN', async () => {
  const code = await newGame();
  await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', player).send({ nickname: 'SameName' });
  const res = await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', secondPlayer).send({ nickname: 'SameName' });
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('NICKNAME_TAKEN');
});

test('a new player cannot join a game that started: 409 SESSION_NOT_JOINABLE', async () => {
  const code = await newGame();
  await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'ACTIVE' });
  const res = await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', secondPlayer).send({ nickname: 'TooLate' });
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('SESSION_NOT_JOINABLE');
});

test('a closed game never reopens: 409 INVALID_STATUS_CHANGE', async () => {
  const code = await newGame();
  await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'CLOSED' });
  const res = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'ACTIVE' });
  expect(res.status).toBe(409);
  expect(res.body.error.code).toBe('INVALID_STATUS_CHANGE');
});

test('the players list shows nicknames and stars only', async () => {
  const code = await newGame();
  await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', player).send({ nickname: 'ListMe' });
  const res = await request(app).get(`/api/v1/sessions/${code}/players`);
  expect(res.status).toBe(200);
  expect(res.body).toEqual([{ nickname: 'ListMe', score: 0 }]);
});
