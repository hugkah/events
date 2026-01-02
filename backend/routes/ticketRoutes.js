const express = require('express');
const router = express.Router();
const {
    createTicket,
    getAllTickets,
    getMyTickets,
    getTicketById,
    deleteTicket,
    shareTicket, // Import the new shareTicket function
    validateTicket // Import the new validateTicket function
} = require('../controllers/ticketController');
const { protect } = require('../middleware/authMiddleware');

// Toutes les routes ici sont protégées car elles concernent des données utilisateur
router.use(protect);

router.route('/')
    .get(getAllTickets) // Devrait être réservé aux admins
    .post(createTicket);

router.post('/validate', validateTicket); // New route for validating tickets

router.get('/mytickets', getMyTickets);

router.route('/:id')
    .get(getTicketById)
    .delete(deleteTicket);

router.post('/:id/share', shareTicket); // New route for sharing tickets

module.exports = router;
