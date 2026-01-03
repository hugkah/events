const express = require('express');
const router = express.Router();
const {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getMyEvents, // Import getMyEvents
  authorizeUserForEvent,
  deauthorizeUserFromEvent,
  getScannableEvents,
  getEventStatistics // Import getEventStatistics
} = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

const { optionalAuth } = require('../middleware/optionalAuthMiddleware');

router.route('/scannable')
    .get(protect, getScannableEvents);

router.route('/my')
  .get(protect, getMyEvents);

router.route('/')
  .get(optionalAuth, getEvents)
  .post(protect, upload.single('image'), (req, res, next) => {
    console.log('req.body after Multer (POST /api/events):', req.body);
    next();
  }, createEvent);

router.route('/:id/statistics') // New route for event statistics
  .get(protect, getEventStatistics);

router.route('/:id')
  .get(getEventById)
  .put(protect, upload.single('image'), (req, res, next) => {
    console.log('req.body after Multer (PUT /api/events/:id):', req.body);
    next();
  }, updateEvent)
  .delete(protect, deleteEvent);

router.route('/:id/authorize')
    .post(protect, authorizeUserForEvent);

router.route('/:id/deauthorize')
    .post(protect, deauthorizeUserFromEvent);

module.exports = router;
