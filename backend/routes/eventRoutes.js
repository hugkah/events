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
  getScannableEvents
} = require('../controllers/eventController');
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.route('/scannable')
    .get(protect, getScannableEvents);

router.route('/my')
  .get(protect, getMyEvents);

router.route('/')
  .get(getEvents)
  .post(protect, upload.single('image'), createEvent);

router.route('/:id')
  .get(getEventById)
  .put(protect, upload.single('image'), updateEvent)
  .delete(protect, deleteEvent);

router.route('/:id/authorize')
    .post(protect, authorizeUserForEvent);

router.route('/:id/deauthorize')
    .post(protect, deauthorizeUserFromEvent);

module.exports = router;
