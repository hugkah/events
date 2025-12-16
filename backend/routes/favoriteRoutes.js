const express = require('express');
const router = express.Router();
const {
    getMyFavorites,
    addFavorite,
    removeFavorite
} = require('../controllers/favoriteController');
const { protect } = require('../middleware/authMiddleware');

// Toutes les routes sont protégées
router.use(protect);

router.route('/')
    .get(getMyFavorites)
    .post(addFavorite);

// On utilise l'ID de l'événement dans l'URL pour la suppression
router.route('/:eventId').delete(removeFavorite);

module.exports = router;
