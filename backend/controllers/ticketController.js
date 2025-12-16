const pool = require('../config/db');
const { randomUUID } = require('crypto'); // Pour générer un QR code unique

// @desc    Créer un nouveau billet (simule un achat)
// @route   POST /api/tickets
// @access  Private
const createTicket = async (req, res) => {
    let { event_id, ticket_type } = req.body; 
    const owner_id = req.user?.id || null; 

    console.log('createTicket - Request Body:', req.body);
    console.log('createTicket - req.user:', req.user);

    if (typeof ticket_type === 'string') {
        ticket_type = ticket_type.trim();
    }

    if (!event_id || !ticket_type) {
        return res.status(400).json({ message: 'Veuillez spécifier un événement et un type de billet.' });
    }
    if (owner_id === null) {
        return res.status(401).json({ message: 'Utilisateur non authentifié.' });
    }

    try {
        const [eventExists] = await pool.execute('SELECT id FROM events WHERE id = ?', [event_id]);
        if (eventExists.length === 0) {
            return res.status(404).json({ message: "Cet événement n'existe pas." });
        }

        // Find the ticket category ID and price based on event_id and ticket_type (name)
        const [ticketCategories] = await pool.execute(
            'SELECT id, price FROM ticket_categories WHERE event_id = ? AND name = ?',
            [event_id, ticket_type]
        );

        if (ticketCategories.length === 0) {
            return res.status(404).json({ message: `Catégorie de billet "${ticket_type}" non trouvée pour cet événement.` });
        }
        const { id: category_id, price } = ticketCategories[0];

        const qr_code = randomUUID();

        // Insert ticket using category_id and price
        const [result] = await pool.execute(
            'INSERT INTO tickets (event_id, owner_id, category_id, qr_code, price) VALUES (?, ?, ?, ?, ?)',
            [event_id, owner_id, category_id, qr_code, price]
        );

        const [newTicket] = await pool.execute('SELECT * FROM tickets WHERE id = ?', [result.insertId]);
        res.status(201).json(newTicket[0]);

    } catch (error) {
        console.error("Error creating ticket:", error);
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Obtenir tous les billets (pour admin)
// @route   GET /api/tickets
// @access  Private (Admin only)
const getAllTickets = async (req, res) => {
    // NOTE: Idéalement, il faudrait vérifier si req.user est un admin
    try {
        const [tickets] = await pool.execute('SELECT * FROM tickets');
        res.status(200).json(tickets);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Obtenir les billets de l'utilisateur connecté
// @route   GET /api/tickets/mytickets
// @access  Private
const getMyTickets = async (req, res) => {
    try {
        console.log('Fetching tickets for user ID:', req.user.id);
        const [myTickets] = await pool.execute(
            `SELECT t.id, tc.name as ticket_type, t.purchase_date, t.qr_code, t.is_validated, 
                    e.id as event_id, e.title, e.start_date as event_date, e.location, e.image_url,
                    tc.model_id as ticket_model_id, tc.name as category_name
             FROM tickets t 
             JOIN events e ON t.event_id = e.id 
             JOIN ticket_categories tc ON t.category_id = tc.id
             WHERE t.owner_id = ? 
             ORDER BY e.start_date ASC`,
            [req.user.id]
        );
        res.status(200).json(myTickets);
    } catch (error) {
        console.error("Error fetching user tickets:", error);
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Obtenir un billet par son ID
// @route   GET /api/tickets/:id
// @access  Private
const getTicketById = async (req, res) => {
    try {
        const [ticket] = await pool.execute('SELECT * FROM tickets WHERE id = ?', [req.params.id]);
        
        if (ticket.length === 0) {
            return res.status(404).json({ message: 'Billet non trouvé' });
        }

        // Vérifier que l'utilisateur est le propriétaire du billet
        // NOTE: On pourrait aussi autoriser l'organisateur de l'événement ou un scanner
        if (ticket[0].owner_id !== req.user.id) {
            return res.status(403).json({ message: 'Action non autorisée' });
        }

        res.status(200).json(ticket[0]);
    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Supprimer un billet
// @route   DELETE /api/tickets/:id
// @access  Private (Owner only)
const deleteTicket = async (req, res) => {
    try {
        const [ticket] = await pool.execute('SELECT owner_id FROM tickets WHERE id = ?', [req.params.id]);

        if (ticket.length === 0) {
            return res.status(404).json({ message: 'Billet non trouvé' });
        }

        if (ticket[0].owner_id !== req.user.id) {
            return res.status(403).json({ message: 'Action non autorisée' });
        }

        await pool.execute('DELETE FROM tickets WHERE id = ?', [req.params.id]);
        res.status(200).json({ message: 'Billet supprimé', id: req.params.id });

    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};


// @desc    Partager un billet avec un autre utilisateur
// @route   POST /api/tickets/:id/share
// @access  Private (Owner only)
const shareTicket = async (req, res) => {
    const { id: ticketId } = req.params;
    const { recipientUserId } = req.body;
    const sharerId = req.user.id; // L'utilisateur qui partage

    if (!recipientUserId) {
        return res.status(400).json({ message: 'L\'ID de l\'utilisateur destinataire est requis.' });
    }

    // Ne pas permettre de partager avec soi-même
    if (sharerId == recipientUserId) {
        return res.status(400).json({ message: 'Vous ne pouvez pas partager un billet avec vous-même.' });
    }

    try {
        // 1. Récupérer le ticket original
        const [originalTicketResult] = await pool.execute('SELECT * FROM tickets WHERE id = ?', [ticketId]);
        if (originalTicketResult.length === 0) {
            return res.status(404).json({ message: 'Billet non trouvé.' });
        }
        const originalTicket = originalTicketResult[0];

        // 2. Vérifier que l'utilisateur actuel est bien le propriétaire
        if (originalTicket.owner_id !== sharerId) {
            return res.status(403).json({ message: 'Action non autorisée. Vous n\'êtes pas le propriétaire de ce billet.' });
        }

        // 3. Vérifier que l'utilisateur destinataire existe
        const [recipientUserResult] = await pool.execute('SELECT id FROM users WHERE id = ?', [recipientUserId]);
        if (recipientUserResult.length === 0) {
            return res.status(404).json({ message: 'Utilisateur destinataire non trouvé.' });
        }

        // 4. Mettre à jour le ticket original pour transférer la propriété
        const newQrCode = randomUUID(); // Générer un nouveau QR code pour le ticket transféré

        await pool.execute(
            'UPDATE tickets SET owner_id = ?, qr_code = ?, purchase_date = NOW() WHERE id = ?',
            [recipientUserId, newQrCode, ticketId]
        );

        // TODO: Implémenter la notification pour le destinataire
        // Dans une vraie application, vous enverriez une push notification, un email, etc.
        console.log(`Notification: Ticket ${ticketId} transféré de ${sharerId} à ${recipientUserId}`);


        res.status(200).json({ message: 'Billet partagé avec succès. La propriété a été transférée.' });

    } catch (error) {
        console.error('Error sharing ticket:', error);
        res.status(500).json({ message: 'Erreur serveur lors du partage du billet', error: error.message });
    }
};

module.exports = {
    createTicket,
    getAllTickets,
    getMyTickets,
    getTicketById,
    deleteTicket,
    shareTicket // Export the new shareTicket function
};
