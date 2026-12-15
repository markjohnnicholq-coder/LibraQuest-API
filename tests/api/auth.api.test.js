// HTTP tests of accounts (Week 12) with supertest: real requests through the whole
// app to the TEST database (<DB_NAME>_test, rebuilt before every run).
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

// A new, unused account for each test: school IDs 2099-1000 to 2099-9999.
function newAccount() {
  const n = 1000 + Math.floor(Math.random() * 9000);
  return { school_id: `2099-${n}`, full_name: 'Test Reader', email: `reader${n}-${Date.now()}@test.local`, password: 'Shelf-Reader-42' };
}

describe('POST /auth/register', () => {
  test('a new account is made, always as a PLAYER, without its hash', async () => {
    const account = newAccount();
    const res = await request(app).post('/api/v1/auth/register').send({ ...account, role: 'ADMIN' });
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ school_id: account.school_id, role: 'PLAYER' });
    expect(JSON.stringify(res.body)).not.toMatch(/password/);
  });

  test('a school ID that is taken answers 409 SCHOOL_ID_TAKEN', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ ...newAccount(), school_id: '2099-0001' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SCHOOL_ID_TAKEN');
  });

  test('a weak password answers 400 VALIDATION_FAILED', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({ ...newAccount(), password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });
});

describe('POST /auth/login', () => {
  test('a demo account logs in and gets a Bearer token', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({ school_id: '2099-0001', password: 'LibraQuest-2026' });
    expect(res.status).toBe(200);
    expect(res.body.token_type).toBe('Bearer');
    expect(res.body.token.split('.')).toHaveLength(3);
  });

  test('a wrong password and an unknown school ID both answer 401 INVALID_CREDENTIALS', async () => {
    const wrong = await request(app).post('/api/v1/auth/login').send({ school_id: '2099-0001', password: 'Not-The-Password-1' });
    const unknown = await request(app).post('/api/v1/auth/login').send({ school_id: '2099-9998', password: 'Not-The-Password-1' });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknown.body).toEqual(wrong.body);
  });
});

describe('GET /auth/me', () => {
  test('with a token: the account that owns it', async () => {
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', await bearer('2099-0002'));
    expect(res.status).toBe(200);
    expect(res.body.user.school_id).toBe('2099-0002');
  });

  test('no token answers 401 AUTH_REQUIRED', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });

  test('a changed token answers 401 INVALID_TOKEN', async () => {
    const token = await bearer('2099-0002');
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `${token.slice(0, -2)}xx`);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });
});

describe('/users (admins only)', () => {
  test('a player is refused with 403 FORBIDDEN', async () => {
    const res = await request(app).get('/api/v1/users').set('Authorization', await bearer('2099-0002'));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  // Week 17 (test report, section 7): listing the accounts never ran in Jest.
  test('the admin lists every account, without password hashes', async () => {
    const res = await request(app).get('/api/v1/users').set('Authorization', await bearer('2099-0008'));
    expect(res.status).toBe(200);
    expect(res.body.map((u) => u.school_id)).toEqual(expect.arrayContaining(['2099-0001', '2099-0008']));
    expect(res.body.every((u) => u.password_hash === undefined)).toBe(true);
  });

  test('the admin makes a new account a HOST', async () => {
    const made = await request(app).post('/api/v1/auth/register').send(newAccount());
    const res = await request(app)
      .patch(`/api/v1/users/${made.body.user.user_id}/role`)
      .set('Authorization', await bearer('2099-0008'))
      .send({ role: 'HOST' });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('HOST');
  });

  test('an account that does not exist answers 404 USER_NOT_FOUND', async () => {
    const res = await request(app).patch('/api/v1/users/999999/role').set('Authorization', await bearer('2099-0008')).send({ role: 'HOST' });
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('USER_NOT_FOUND');
  });
});
