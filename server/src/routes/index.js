const express = require('express');
const router  = express.Router();

const authRoutes = require('./auth.routes');
const taskRoutes = require('./task.routes');
const notificationRoutes = require('./notification.routes');

router.use('/auth',  authRoutes);
router.use('/tasks', taskRoutes);
router.use('/notifications', notificationRoutes);

module.exports = router;