// One line per endpoint: verb and path, guard, rules, validate, controller.
// Players are a part of a game session, so their URLs sit under it.
const { Router } = require('express');
const gameSessionController = require('../controllers/game-session.controller');
const playerController = require('../controllers/player.controller');
const rules = require('../validators/game-session.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

// Roles are lower case in LibraQuest.
router.post('/', requireUser('host', 'admin'), rules.createRules, validate, gameSessionController.create);
router.get('/:code', rules.codeParam, validate, gameSessionController.get);
router.patch('/:code', requireUser('host', 'admin'), rules.statusRules, validate, gameSessionController.changeStatus);

router.post('/:code/players', requireUser(), rules.joinRules, validate, playerController.join);
router.get('/:code/players', rules.codeParam, validate, playerController.list);

module.exports = router;
