// The single place that maps URLs to route files.
const { Router } = require('express');
const currentUser = require('../middlewares/current-user');

const router = Router();

// Hub Contract endpoints: open to everyone, so they come before currentUser.
router.use('/health', require('./health.routes'));
router.use('/game-info', require('./game-info.routes'));
router.use('/results', require('./results.routes')); // kept from Week 10: guarded by X-Hub-Key, not by an account
router.use(require('./docs.routes'));               // Week 15: /openapi.json and Swagger UI at /docs/

// From here on, req.user says who is calling (or null).
router.use(currentUser);

router.use('/auth', require('./auth.routes'));     // Week 12: register, login, me
router.use('/users', require('./user.routes'));   // Week 12: admins only
router.use('/question-sets', require('./question-set.routes'));
router.use('/sessions', require('./game-session.routes'));

module.exports = router;
