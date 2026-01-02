const pool = require('../config/db');

// @desc    Obtenir les événements favoris de l'utilisateur
// @route   GET /api/favorites
// @access  Private
const getMyFavorites = async (req, res) => {
    try {
        const now = new Date();
        const [favoriteEvents] = await pool.execute(
            `SELECT e.id, e.title, e.start_date, e.end_date, e.location, e.image_url, e.category,
                    COUNT(DISTINCT f.event_id) as likes,
                    CASE WHEN uf.user_id IS NOT NULL THEN 1 ELSE 0 END as liked
             FROM events e
             JOIN user_favorites uf ON e.id = uf.event_id
             LEFT JOIN user_favorites f ON e.id = f.event_id
             WHERE uf.user_id = ?
               AND ((e.end_date IS NOT NULL AND e.end_date >= ?) OR (e.end_date IS NULL AND e.start_date >= ?))
             GROUP BY e.id
             ORDER BY e.start_date ASC`,
            [req.user.id, now, now]
        );
        res.status(200).json(favoriteEvents);
    } catch (error) {
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

// @desc    Ajouter un événement aux favoris
// @route   POST /api/favorites
// @access  Private
const addFavorite = async (req, res) => {
    const { event_id } = req.body;
    const user_id = req.user.id;

    if (!event_id) {
        return res.status(400).json({ message: req.__('eventIdRequired') });
    }

    try {
        // La clé primaire composite (user_id, event_id) empêche les doublons.
        // Une tentative d'insertion d'un doublon lèvera une erreur.
        await pool.execute(
            'INSERT INTO user_favorites (user_id, event_id) VALUES (?, ?)',
            [user_id, event_id]
        );
        res.status(201).json({ message: req.__('eventAddedToFavorites') });    } catch (error) {
        // Si c'est une erreur de doublon
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: req.__('eventAlreadyInFavorites') });
        }
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

// @desc    Retirer un événement des favoris
// @route   DELETE /api/favorites/:eventId
// @access  Private
const removeFavorite = async (req, res) => {
    const { eventId } = req.params;
    const user_id = req.user.id;

    try {
        const [result] = await pool.execute(
            'DELETE FROM user_favorites WHERE user_id = ? AND event_id = ?',
            [user_id, eventId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: req.__('favoriteDoesNotExist') });
        }

        res.status(200).json({ message: req.__('favoriteRemovedSuccessfully') });    } catch (error) {
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

module.exports = {
    getMyFavorites,
    addFavorite,
    removeFavorite
};
