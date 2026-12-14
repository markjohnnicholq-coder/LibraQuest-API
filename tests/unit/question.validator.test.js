// UNIT tests of the question rules. "Exactly one correct choice" lives in the
// validator (src/validators/question.validator.js), so the rules run here on a
// fake request: no app, no database.
const { createRules } = require('../../src/validators/question.validator');
const validate = require('../../src/middlewares/validate');

async function check(body) {
  const req = { params: { id: '1' }, body, query: {}, headers: {}, cookies: {} };
  for (const rule of createRules) await rule.run(req);
  try {
    validate(req, {}, () => {});
    return null; // passed
  } catch (error) {
    return error;
  }
}

const choice = (text, correct) => ({ text, correct });

test('two correct choices answer 400 VALIDATION_FAILED', async () => {
  const error = await check({ question_text: 'Which class is 500?', choices: [choice('Science', true), choice('Arts', true)] });
  expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
  expect(error.message).toMatch(/exactly one choice must be correct/);
});

test('no correct choice answers 400', async () => {
  const error = await check({ question_text: 'Which class is 500?', choices: [choice('Science', false), choice('Arts', false)] });
  expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
});

test('only one choice answers 400', async () => {
  const error = await check({ question_text: 'Which class is 500?', choices: [choice('Science', true)] });
  expect(error).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
});

test('2 to 6 choices with exactly one correct pass', async () => {
  expect(await check({ question_text: 'Which class is 500?', choices: [choice('Science', true), choice('Arts', false)] })).toBeNull();
});
