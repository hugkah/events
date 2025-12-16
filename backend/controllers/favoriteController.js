const pool = require('../config/db');

// @desc    Obtenir les événements favoris de l'utilisateur
// @route   GET /api/favorites
// @access  Private
const getMyFavorites = async (req, res) => {
    try {
        const [favoriteEvents] = await pool.execute(
            `SELECT e.id, e.title, e.event_date, e.location, e.image_url, e.category
             FROM events e
             JOIN user_favorites uf ON e.id = uf.event_id
             WHERE uf.user_id = ?
             ORDER BY e.event_date ASC`,
            [req.user.id]
        );
        res.status(200).json(favoriteEvents);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Ajouter un événement aux favoris
// @route   POST /api/favorites
// @access  Private
const addFavorite = async (req, res) => {
    const { event_id } = req.body;
    const user_id = req.user.id;

    if (!event_id) {
        return res.status(400).json({ message: "L'ID de l'événement est requis." });
    }

    try {
        // La clé primaire composite (user_id, event_id) empêche les doublons.
        // Une tentative d'insertion d'un doublon lèvera une erreur.
        await pool.execute(
            'INSERT INTO user_favorites (user_id, event_id) VALUES (?, ?)',
            [user_id, event_id]
        );
        res.status(201).json({ message: 'Événement ajouté aux favoris.' });
    } catch (error) {
        // Si c'est une erreur de doublon
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Cet événement est déjà dans vos favoris.' });
        }
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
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
            return res.status(404).json({ message: "Ce favori n'existe pas." });
        }

        res.status(200).json({ message: 'Favori supprimé avec succès.' });
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

module.exports = {
    getMyFavorites,
    addFavorite,
    removeFavorite
};
