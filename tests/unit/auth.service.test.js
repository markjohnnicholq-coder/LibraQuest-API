// UNIT tests of the login rule (src/services/auth.service.js), with the database
// and bcrypt replaced by jest.mock fakes.
jest.mock('../../src/repositories/user.repository');
jest.mock('../../src/security/password');
jest.mock('../../src/security/token');

const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');
const authService = require('../../src/services/auth.service');

beforeEach(() => jest.resetAllMocks());

async function failureOf(promise) {
  try {
    await promise;
  } catch (error) {
    return { status: error.status, code: error.code, message: error.message };
  }
  throw new Error('the login did not fail');
}

test('an unknown school ID and a wrong password fail with the very same error', async () => {
  userRepository.findForLogin.mockResolvedValueOnce(null);
  password.matches.mockResolvedValueOnce(false);
  const unknown = await failureOf(authService.login('2099-9999', 'LibraQuest-2026'));

  userRepository.findForLogin.mockResolvedValueOnce({ user_id: 1, password_hash: '$2b$10$x' });
  password.matches.mockResolvedValueOnce(false);
  const wrong = await failureOf(authService.login('2099-0001', 'not-the-password1'));

  expect(unknown).toEqual({ status: 401, code: 'INVALID_CREDENTIALS', message: expect.any(String) });
  expect(wrong).toEqual(unknown);
  expect(token.issue).not.toHaveBeenCalled();
});

test('an unknown school ID is still compared (against the dummy hash), so it takes as long', async () => {
  userRepository.findForLogin.mockResolvedValue(null);
  password.matches.mockResolvedValue(false);
  await failureOf(authService.login('2099-9999', 'LibraQuest-2026'));
  expect(password.matches).toHaveBeenCalledWith('LibraQuest-2026', null);
});

test('the right password gives a token', async () => {
  const user = { user_id: 1, role: 'HOST', password_hash: '$2b$10$x' };
  userRepository.findForLogin.mockResolvedValue(user);
  password.matches.mockResolvedValue(true);
  token.issue.mockReturnValue('a.b.c');
  await expect(authService.login('2099-0001', 'LibraQuest-2026')).resolves.toEqual({ user, token: 'a.b.c' });
});

test('a new account is always a PLAYER, and only the hash is stored', async () => {
  password.hash.mockResolvedValue('$2b$10$hash');
  userRepository.create.mockImplementation(async (row) => row);
  const row = await authService.register({ school_id: '2099-0500', full_name: 'New One', email: 'n@x.test', password: 'Secret123', role: 'ADMIN' });
  expect(row).toEqual({ school_id: '2099-0500', full_name: 'New One', email: 'n@x.test', password_hash: '$2b$10$hash', role: 'PLAYER' });
});
