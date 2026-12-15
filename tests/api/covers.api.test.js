// HTTP tests of the cover upload (PUT /question-sets/:id/cover), added in Week 17
// because the test report's coverage analysis found setCover never ran in Jest.
// multer saves the file before the service checks the owner, so these tests also
// look at the uploads folder: a refused upload must not leave its file behind.
const fs = require('fs');
const path = require('path');
const { app, request, bearer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

const COVERS_DIR = path.join(__dirname, '..', '..', 'uploads', 'covers');
const PNG = path.join(__dirname, '..', '..', 'postman', 'fixtures', 'cover.png');
const covers = () => fs.readdirSync(COVERS_DIR).filter((name) => !name.startsWith('.')).sort();

let host;       // 2099-0001
let otherHost;  // 2099-0007
let existing;   // the files that were there before: never touched by these tests

beforeAll(async () => {
  host = await bearer('2099-0001');
  otherHost = await bearer('2099-0007');
  existing = new Set(covers());
});

// Remove only the covers these tests saved. The test database reuses set ids
// (set 3 here is not set 3 of the dev database), so the file name alone cannot
// tell whose a file is: anything that was there before the run stays.
afterAll(async () => {
  for (const name of covers()) {
    if (!existing.has(name)) fs.rmSync(path.join(COVERS_DIR, name), { force: true });
  }
  await sequelize.close();
});

async function newSet() {
  const res = await request(app).post('/api/v1/question-sets').set('Authorization', host).send({ title: `Cover Test ${Date.now()}` });
  return res.body.id;
}

test('the owner uploads a PNG: 200, and the file is saved under the URL it answers', async () => {
  const id = await newSet();
  const res = await request(app).put(`/api/v1/question-sets/${id}/cover`).set('Authorization', host).attach('cover', PNG);
  expect(res.status).toBe(200);
  expect(res.body.cover_url).toMatch(new RegExp(`^/uploads/covers/set-${id}-.+\\.png$`));
  expect(covers()).toContain(path.basename(res.body.cover_url));
});

test('a second upload replaces the cover and deletes the old file', async () => {
  const id = await newSet();
  const first = await request(app).put(`/api/v1/question-sets/${id}/cover`).set('Authorization', host).attach('cover', PNG);
  const second = await request(app).put(`/api/v1/question-sets/${id}/cover`).set('Authorization', host).attach('cover', PNG);
  expect(second.status).toBe(200);
  expect(second.body.cover_url).not.toBe(first.body.cover_url);
  expect(covers()).toContain(path.basename(second.body.cover_url));
  expect(covers()).not.toContain(path.basename(first.body.cover_url));
});

test('another host may not change the cover: 403 FORBIDDEN, and the uploaded file is deleted', async () => {
  const id = await newSet();
  const before = covers();
  const res = await request(app).put(`/api/v1/question-sets/${id}/cover`).set('Authorization', otherHost).attach('cover', PNG);
  expect(res.status).toBe(403);
  expect(res.body.error.code).toBe('FORBIDDEN');
  expect(covers()).toEqual(before);
});
