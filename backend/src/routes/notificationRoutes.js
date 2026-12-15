const express = require('express');
const { protect } = require('../middleware/auth');
const { getMyNotifications, markAllRead } = require('../controllers/notificationController');

const router = express.Router();

router.use(protect);
router.get('/', getMyNotifications);
router.patch('/read-all', markAllRead);

module.exports = router;