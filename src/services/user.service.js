// The rules of managing accounts (admins only: the route guards that).
// Never touches req or res.
const userRepository = require('../repositories/user.repository');
const { notFound, conflict } = require('../errors/app-error');

function list() {
  return userRepository.findAll();
}

// Rule: an admin cannot change their own role, so the last admin can never
// lock everyone out by mistake.
async function changeRole(id, role, actor) {
  const user = await userRepository.findById(id);
  if (!user) throw notFound('USER_NOT_FOUND', `There is no account with the id ${id}.`);
  if (user.user_id === actor.user_id) {
    throw conflict('CANNOT_CHANGE_OWN_ROLE', 'You cannot change your own role. Ask another admin.');
  }
  return userRepository.update(user, { role });
}

module.exports = { list, changeRole };
