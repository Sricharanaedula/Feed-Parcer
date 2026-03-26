const express = require('express');
const router = express.Router();
const feedController = require('../controllers/feedController');
const authMiddleware = require('../middleware/auth');

// Note: Ensure auth middleware is applied where requested in requirements:
// "Protect routes using middleware (only logged-in users can access feeds)"

router.get('/feeds', authMiddleware, feedController.getFeeds);
router.post('/filter', authMiddleware, feedController.getFeeds); // as per requirements POST /api/filter
router.get('/news', authMiddleware, feedController.getNews); // as per requirements GET /api/news
router.get('/reddit', authMiddleware, feedController.getReddit); // as per requirements GET /api/reddit
router.get('/sync', authMiddleware, feedController.syncFeeds);
router.get('/trending', authMiddleware, feedController.getTrending);

module.exports = router;
