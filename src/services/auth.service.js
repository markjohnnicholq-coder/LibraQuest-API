// The rules of accounts and logging in. Says no by throwing a kit error.
// Never touches req or res.
const userRepository = require('../repositories/user.repository');
const password = require('../security/password');
const token = require('../security/token');
const { unauthorized } = require('../errors/app-error');

// Rule: a new account is always a PLAYER. Only an admin can give another role.
// A taken school ID or email is refused by the database (409, see constraint-map.js).
async function register({ school_id, full_name, email, password: plain }) {
  const passwordHash = await password.hash(plain);
  return userRepository.create({ school_id, full_name, email, password_hash: passwordHash, role: 'PLAYER' });
}

// Rule: a wrong password and an unknown school ID get the SAME answer, and take
// the same time (the kit compares against a dummy hash), so the login cannot be
// used to find out which accounts exist.
async function login(schoolId, plain) {
  const user = await userRepository.findForLogin(schoolId);
  const ok = await password.matches(plain, user ? user.password_hash : null);
  if (!ok) throw unauthorized('The school ID or the password is wrong.', 'INVALID_CREDENTIALS');
  return { user, token: token.issue(user) };
}

module.exports = { register, login };
