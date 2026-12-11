// One line per endpoint: verb and path, rules, validate, controller.
const { Router } = require('express');
const controller = require('../controllers/question-set.controller');
const questionController = require('../controllers/question.controller');
const rules = require('../validators/question-set.validator');
const questionRules = require('../validators/question.validator');
const uploadCover = require('../middlewares/upload-cover');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

router.use(requireUser('HOST', 'ADMIN')); // every endpoint in this file is for hosts (roles are PLAYER, HOST and ADMIN since Week 12)

router.get('/', rules.listRules, validate, controller.list);
router.post('/', rules.createRules, validate, controller.create);
router.get('/:id', rules.getRules, validate, controller.get);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.delete('/:id', rules.idParam, validate, controller.remove);
router.put('/:id/cover', rules.idParam, validate, uploadCover, controller.uploadCover);

// Week 13: the questions of a set live under the set's URL.
router.get('/:id/questions', questionRules.listRules, validate, questionController.list);
router.post('/:id/questions', questionRules.createRules, validate, questionController.create);
router.patch('/:id/questions/:questionId', questionRules.updateRules, validate, questionController.update);
router.delete('/:id/questions/:questionId', questionRules.removeRules, validate, questionController.remove);

module.exports = router;
