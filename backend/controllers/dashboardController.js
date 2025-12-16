const pool = require('../config/db');

// @desc    Obtenir les données résumées pour le dashboard de l'utilisateur
// @route   GET /api/dashboard/summary
// @access  Private
const getDashboardSummary = async (req, res) => {
    const userId = req.user.id;

    try {
        // Compter le nombre d'événements que l'utilisateur a organisés
        const [eventsResult] = await pool.execute(
            'SELECT COUNT(id) as eventCount FROM events WHERE organizer_id = ?',
            [userId]
        );

        // Compter le nombre de billets que l'utilisateur possède
        const [ticketsResult] = await pool.execute(
            'SELECT COUNT(id) as ticketCount FROM tickets WHERE owner_id = ?',
            [userId]
        );
        
        // Compter le nombre d'événements mis en favori
        const [favoritesResult] = await pool.execute(
            'SELECT COUNT(event_id) as favoriteCount FROM user_favorites WHERE user_id = ?',
            [userId]
        );

        const summary = {
            organizedEvents: eventsResult[0].eventCount,
            ownedTickets: ticketsResult[0].ticketCount,
            favoriteEvents: favoritesResult[0].favoriteCount
        };

        res.status(200).json(summary);

    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

module.exports = {
    getDashboardSummary
};
