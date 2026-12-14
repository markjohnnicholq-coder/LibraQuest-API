// HTTP tests of gameplay (Week 13, M3). Each test sets up its own game:
// a new set with 2 questions, two seated players, and (usually) a started game.
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

let host;
let alex;    // 2099-0002
let bea;     // 2099-0003
let carlo;   // 2099-0004, never seated

beforeAll(async () => {
  host = await bearer('2099-0001');
  alex = await bearer('2099-0002');
  bea = await bearer('2099-0003');
  carlo = await bearer('2099-0004');
});

const question = (text, correctIndex) => ({
  question_text: text,
  choices: ['A', 'B', 'C'].map((t, i) => ({ text: t, correct: i === correctIndex })),
  time_limit_sec: 20,
});

// Returns the join code and the two question ids. Choice 1 is right for q1, choice 2 for q2.
async function newGame({ start = true } = {}) {
  const set = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: `Play Set ${Date.now()}` });
  const q1 = await request(app).post(`/api/v1/question-sets/${set.body.id}/questions`).set('Authorization', host).send(question('First question?', 0));
  const q2 = await request(app).post(`/api/v1/question-sets/${set.body.id}/questions`).set('Authorization', host).send(question('Second question?', 1));
  const game = await request(app).post('/api/v1/sessions').set('Authorization', host).send({ question_set_id: set.body.id });
  const code = game.body.code;
  await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', alex).send({ nickname: 'Alex' });
  await request(app).post(`/api/v1/sessions/${code}/players`).set('Authorization', bea).send({ nickname: 'Bea' });
  if (start) await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'ACTIVE' });
  return { code, q1: q1.body.id, q2: q2.body.id };
}

const answer = (code, token, body) => request(app).post(`/api/v1/sessions/${code}/answers`).set('Authorization', token).send(body);
const next = (code, token, position) => request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', token).send({ current_position: position });

describe('GET /sessions/:code/question', () => {
  test('a seated player sees question 1, its choices from 1, and never the right one', async () => {
    const { code, q1 } = await newGame();
    const res = await request(app).get(`/api/v1/sessions/${code}/question`).set('Authorization', alex);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ position: 1, total_questions: 2, question_id: q1 });
    expect(res.body.choices).toEqual([{ id: 1, text: 'A' }, { id: 2, text: 'B' }, { id: 3, text: 'C' }]);
    expect(JSON.stringify(res.body)).not.toMatch(/correct/);
  });

  test('before the game starts: 409 SESSION_NOT_RUNNING', async () => {
    const { code } = await newGame({ start: false });
    const res = await request(app).get(`/api/v1/sessions/${code}/question`).set('Authorization', alex);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SESSION_NOT_RUNNING');
  });

  test('someone without a seat: 403 FORBIDDEN', async () => {
    const { code } = await newGame();
    const res = await request(app).get(`/api/v1/sessions/${code}/question`).set('Authorization', carlo);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });
});

describe('POST /sessions/:code/answers', () => {
  test('a correct answer earns stars measured by the server', async () => {
    const { code, q1 } = await newGame();
    const res = await answer(code, alex, { question_id: q1, choice_id: 1 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ question_id: q1, choice_id: 1, correct: true, completed: false });
    expect(res.body.points).toBeGreaterThanOrEqual(50);
    expect(res.body.score).toBe(res.body.points);
  });

  test('a wrong answer earns 0', async () => {
    const { code, q1 } = await newGame();
    const res = await answer(code, bea, { question_id: q1, choice_id: 3 });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ correct: false, points: 0, score: 0 });
  });

  test('a second answer to the same question: 409 ALREADY_ANSWERED, and the score stays', async () => {
    const { code, q1 } = await newGame();
    const first = await answer(code, alex, { question_id: q1, choice_id: 1 });
    const again = await answer(code, alex, { question_id: q1, choice_id: 1 });
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('ALREADY_ANSWERED');
    const board = await request(app).get(`/api/v1/sessions/${code}/leaderboard`);
    expect(board.body.data[0]).toMatchObject({ nickname: 'Alex', score: first.body.points });
  });

  test('without a seat: 403 FORBIDDEN', async () => {
    const { code, q1 } = await newGame();
    const res = await answer(code, carlo, { question_id: q1, choice_id: 1 });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('not the question on screen: 409 NOT_CURRENT_QUESTION', async () => {
    const { code, q2 } = await newGame();
    const res = await answer(code, alex, { question_id: q2, choice_id: 2 });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_CURRENT_QUESTION');
  });

  test('a choice the question does not have: 400 INVALID_CHOICE', async () => {
    const { code, q1 } = await newGame();
    const res = await answer(code, alex, { question_id: q1, choice_id: 9 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_CHOICE');
  });

  test('a body without choice_id: 400 VALIDATION_FAILED', async () => {
    const { code, q1 } = await newGame();
    const res = await answer(code, alex, { question_id: q1 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('no login: 401 AUTH_REQUIRED', async () => {
    const { code, q1 } = await newGame();
    const res = await request(app).post(`/api/v1/sessions/${code}/answers`).send({ question_id: q1, choice_id: 1 });
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
});

describe('PATCH /sessions/:code with current_position', () => {
  test('only the next question: skipping answers 409 NOT_NEXT_QUESTION', async () => {
    const { code } = await newGame();
    const res = await next(code, host, 3);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_NEXT_QUESTION');
  });

  test('after the last question: 409 NO_MORE_QUESTIONS', async () => {
    const { code } = await newGame();
    expect((await next(code, host, 2)).body.current_position).toBe(2);
    const res = await next(code, host, 3);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NO_MORE_QUESTIONS');
  });

  test('a player may not move the game on: 403 FORBIDDEN', async () => {
    const { code } = await newGame();
    const res = await next(code, alex, 2);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('status and current_position together: 400 VALIDATION_FAILED', async () => {
    const { code } = await newGame();
    const res = await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'CLOSED', current_position: 2 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });
});

describe('a whole game', () => {
  test('both players answer everything, the host closes, and /results lists the game', async () => {
    const since = new Date(Date.now() - 1000).toISOString();
    const { code, q1, q2 } = await newGame();
    await answer(code, alex, { question_id: q1, choice_id: 1 });   // right
    await answer(code, bea, { question_id: q1, choice_id: 3 });    // wrong
    await next(code, host, 2);
    const last = await answer(code, alex, { question_id: q2, choice_id: 2 });
    await answer(code, bea, { question_id: q2, choice_id: 2 });
    expect(last.body.completed).toBe(true);

    const board = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=10`);
    expect(board.status).toBe(200);
    expect(board.body.data.map((r) => [r.rank, r.nickname, r.completed])).toEqual([[1, 'Alex', true], [2, 'Bea', true]]);
    expect(board.body.meta).toEqual({ limit: 10, total: 2 });

    expect((await request(app).patch(`/api/v1/sessions/${code}`).set('Authorization', host).send({ status: 'CLOSED' })).status).toBe(200);
    const closed = await answer(code, bea, { question_id: q2, choice_id: 1 });
    expect(closed.status).toBe(409);
    expect(closed.body.error.code).toBe('SESSION_NOT_RUNNING');

    const results = await request(app).get(`/api/v1/results?since=${since}`).set('X-Hub-Key', process.env.HUB_API_KEY);
    const game = results.body.results.find((g) => g.session_code === code);
    expect(game.players.filter((p) => p.completed)).toHaveLength(2);
    expect(game.podium[0]).toMatchObject({ rank: 1, nickname: 'Alex' });
  });

  test('a leaderboard limit over 50 answers 400', async () => {
    const { code } = await newGame({ start: false });
    const res = await request(app).get(`/api/v1/sessions/${code}/leaderboard?limit=51`);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });

  test('a leaderboard of a game that does not exist answers 404', async () => {
    const res = await request(app).get('/api/v1/sessions/999999/leaderboard');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('SESSION_NOT_FOUND');
  });
});
