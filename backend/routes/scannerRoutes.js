const express = require('express');
const router = express.Router();

const {
    getEventScanners,
    addScanner,
    removeScanner
} = require('../controllers/scannerController');
const { protect } = require('../middleware/authMiddleware');

// Toutes les routes sont protégées et nécessitent d'être l'organisateur de l'événement
router.use(protect);

// Obtenir la liste des scanners pour un événement donné
router.get('/:eventId', getEventScanners);

// Ajouter un scanner
router.post('/', addScanner);

// Supprimer un scanner (on passe les ids dans le body pour plus de clarté)
router.delete('/', removeScanner);

module.exports = router;
