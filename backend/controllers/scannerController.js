const pool = require('../config/db');

// Helper pour vérifier si un utilisateur est l'organisateur de l'événement
const isOrganizer = async (userId, eventId) => {
    const [event] = await pool.execute('SELECT organizer_id FROM events WHERE id = ?', [eventId]);
    if (event.length === 0) {
        return false; // L'événement n'existe pas
    }
    return event[0].organizer_id === userId;
};


// @desc    Obtenir la liste des scanners pour un événement
// @route   GET /api/scanners/:eventId
// @access  Private (Organizer only)
const getEventScanners = async (req, res) => {
    const { eventId } = req.params;
    const requesterId = req.user.id;

    try {
        if (!await isOrganizer(requesterId, eventId)) {
            return res.status(403).json({ message: 'Action non autorisée. Seul l\'organisateur peut voir la liste des scanners.' });
        }

        const [scanners] = await pool.execute(
            `SELECT u.id, u.display_name, u.email 
             FROM users u
             JOIN event_scanners es ON u.id = es.user_id
             WHERE es.event_id = ?`,
            [eventId]
        );

        res.status(200).json(scanners);

    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Ajouter un scanner à un événement
// @route   POST /api/scanners
// @access  Private (Organizer only)
const addScanner = async (req, res) => {
    const { event_id, scanner_user_id } = req.body;
    const requesterId = req.user.id;

    if (!event_id || !scanner_user_id) {
        return res.status(400).json({ message: "L'ID de l'événement et l'ID de l'utilisateur à ajouter sont requis." });
    }

    try {
        if (!await isOrganizer(requesterId, event_id)) {
            return res.status(403).json({ message: 'Action non autorisée. Seul l\'organisateur peut ajouter un scanner.' });
        }
        
        // Vérifier que l'utilisateur à ajouter existe
        const [userExists] = await pool.execute('SELECT id FROM users WHERE id = ?', [scanner_user_id]);
        if(userExists.length === 0) {
            return res.status(404).json({ message: "L'utilisateur que vous essayez d'ajouter n'existe pas."});
        }

        await pool.execute(
            'INSERT INTO event_scanners (event_id, user_id) VALUES (?, ?)',
            [event_id, scanner_user_id]
        );

        res.status(201).json({ message: 'Scanner ajouté avec succès.' });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Cet utilisateur est déjà un scanner pour cet événement.' });
        }
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Supprimer un scanner d'un événement
// @route   DELETE /api/scanners
// @access  Private (Organizer only)
const removeScanner = async (req, res) => {
    const { event_id, scanner_user_id } = req.body;
    const requesterId = req.user.id;
    
    if (!event_id || !scanner_user_id) {
        return res.status(400).json({ message: "L'ID de l'événement et l'ID de l'utilisateur à supprimer sont requis." });
    }

    try {
        if (!await isOrganizer(requesterId, event_id)) {
            return res.status(403).json({ message: 'Action non autorisée. Seul l\'organisateur peut supprimer un scanner.' });
        }
        
        if (requesterId === parseInt(scanner_user_id, 10)) {
            return res.status(400).json({ message: "L'organisateur ne peut pas se retirer lui-même de la liste des scanners." });
        }

        const [result] = await pool.execute(
            'DELETE FROM event_scanners WHERE event_id = ? AND user_id = ?',
            [event_id, scanner_user_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: "Cet utilisateur n'était pas un scanner pour cet événement." });
        }

        res.status(200).json({ message: 'Scanner supprimé avec succès.' });

    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};


module.exports = {
    getEventScanners,
    addScanner,
    removeScanner
};
