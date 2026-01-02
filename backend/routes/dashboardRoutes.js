const express = require('express');
const router = express.Router();
const { getDashboardSummary, getEventStatistics } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

// On protège toute la route du dashboard
router.get('/summary', protect, getDashboardSummary);
router.get('/event-statistics/:eventId', protect, getEventStatistics);

module.exports = router;
