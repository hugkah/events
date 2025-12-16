const express = require('express');
const router = express.Router();
const { getDashboardSummary } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

// On protège toute la route du dashboard
router.get('/summary', protect, getDashboardSummary);

module.exports = router;
