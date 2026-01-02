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
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};


// @desc    Obtenir les statistiques d'un événement spécifique
// @route   GET /api/dashboard/event-statistics/:eventId
// @access  Private (requiert authentification)
const getEventStatistics = async (req, res) => {
    const { eventId } = req.params;
    const userId = req.user.id; 
    console.log('Backend - getEventStatistics called for eventId:', eventId, 'by userId:', userId); // Ajoutez ce log

    try {
        // 1. Vérifier si l'événement existe et si l'utilisateur est l'organisateur
        const [eventCheck] = await pool.execute(
            'SELECT organizer_id, currency FROM events WHERE id = ?',
            [eventId]
        );
        console.log('Backend - eventCheck result:', eventCheck); // Ajoutez ce log

        if (eventCheck.length === 0) {
            console.log('Backend - Event not found for eventId:', eventId); // Ajoutez ce log
            return res.status(404).json({ message: req.__('eventNotFound') });
        }
        if (eventCheck[0].organizer_id !== userId) {
            console.log('Backend - Unauthorized access: event organizer_id:', eventCheck[0].organizer_id, 'vs userId:', userId); // Ajoutez ce log
            return res.status(403).json({ message: req.__('unauthorizedAccessStatistics') });
        }

        const eventCurrency = eventCheck[0].currency || 'USD'; // Supposons que la devise est dans la table events.

        // Obtenir le nombre de tickets scannés pour la première entrée
        const [firstEntryScansResult] = await pool.execute(
            'SELECT COUNT(id) as firstEntryScannedTickets FROM tickets WHERE event_id = ? AND entry_scan_time IS NOT NULL',
            [eventId]
        );
        const firstEntryScannedTickets = firstEntryScansResult[0].firstEntryScannedTickets || 0;

        // 5. Obtenir la liste des scanners autorisés pour cet événement
        const [scannersResult] = await pool.execute(
            'SELECT es.user_id as id, u.display_name as name FROM event_scanners es JOIN users u ON es.user_id = u.id WHERE es.event_id = ?',
            [eventId]
        );

        const scanners = scannersResult.map(scanner => ({
            id: scanner.id,
            name: scanner.name,
            scannedTickets: 0, // Nous ne pouvons pas déterminer cela avec le schéma actuel de la base de données
        }));

        // 2. Obtenir le nombre total de tickets disponibles (somme des quantités des catégories de tickets)
        const [totalTicketsResult] = await pool.execute(
            'SELECT SUM(quantity) as totalTickets FROM ticket_categories WHERE event_id = ?',
            [eventId]
        );
        const totalTickets = totalTicketsResult[0].totalTickets === null ? 0 : totalTicketsResult[0].totalTickets;

        // 3. Obtenir le nombre de tickets vendus et le revenu
        const [soldTicketsRevenueResult] = await pool.execute(
            'SELECT COUNT(t.id) as ticketsSold, COALESCE(SUM(t.price), 0) as revenue ' + // Utilise COALESCE pour gérer le cas où aucun ticket n'est vendu
            'FROM tickets t ' +
            'WHERE t.event_id = ?',
            [eventId]
        );
        const ticketsSold = soldTicketsRevenueResult[0].ticketsSold || 0;
        const revenue = soldTicketsRevenueResult[0].revenue || 0;

        // 4. Simuler les vues (non stockées dans la DB)
        // Pour une meilleure solution, une table 'event_views' ou une colonne 'views_count' dans 'events' serait nécessaire.
        const views = Math.max(ticketsSold * 5, 100); // Une estimation simple pour la démo

        // 5. Calculer les métriques additionnelles
        const conversionRate = totalTickets > 0 ? (ticketsSold / totalTickets) * 100 : 0;
        const averageTicketPrice = ticketsSold > 0 ? revenue / ticketsSold : 0;

        const statistics = {
            totalTickets,
            ticketsSold,
            revenue: parseFloat(Number(revenue).toFixed(2)),
            views,
            firstEntryScannedTickets,
            averageTicketPrice: parseFloat(averageTicketPrice.toFixed(2)),
            currency: eventCurrency,
            scanners,
        };

        res.status(200).json(statistics);

    } catch (error) {
        console.error('Backend - Error in getEventStatistics:', error); // Ajoutez ce log
        res.status(500).json({ message: req.__('serverErrorFetchingEventStatistics'), error: error.message });    }
};

module.exports = {
    getDashboardSummary,
    getEventStatistics // Exporter la nouvelle fonction
};
