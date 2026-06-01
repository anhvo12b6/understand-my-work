const express             = require('express');
const router              = express.Router();
const authMiddleware      = require('../middlewares/auth.middleware');
const notificationService = require('../services/notification.service');

router.get('/', authMiddleware, async (req, res) => {
    try {
        const notifs = await notificationService.getUnread(req.user.id);
        res.json(notifs);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

module.exports = router;