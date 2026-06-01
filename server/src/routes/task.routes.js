const express = require('express');
const router = express.Router();
const taskController = require('../controllers/task.controller');
const authMiddleware = require('../middlewares/auth.middleware');

router.get(   '/',              authMiddleware, taskController.index.bind(taskController));
router.get(   '/ai-report',     authMiddleware, taskController.aiReport.bind(taskController));
router.get(   '/ai-schedule',   authMiddleware, taskController.aiSchedule.bind(taskController));
router.get(   '/:id',          authMiddleware, taskController.show.bind(taskController));
router.post(  '/',              authMiddleware, taskController.store.bind(taskController));
router.put(   '/:id',          authMiddleware, taskController.update.bind(taskController));
router.put(   '/:id/ai-analysis', authMiddleware, taskController.updateAiAnalysis.bind(taskController));
router.patch( '/:id/complete', authMiddleware, taskController.complete.bind(taskController));
router.delete('/:id',          authMiddleware, taskController.destroy.bind(taskController));

module.exports = router;