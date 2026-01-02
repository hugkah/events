const pool = require('../config/db');
const { randomUUID } = require('crypto'); // Pour générer un QR code unique
const { sendPushNotification } = require('../utils/notificationUtils'); // Import the notification utility

// Helper to check if a user is an authorized scanner for an event
const isScannerAuthorizedForEvent = async (userId, eventId) => {
    // Check if the user is the organizer of the event
    const [event] = await pool.execute('SELECT organizer_id FROM events WHERE id = ?', [eventId]);
    if (event.length > 0 && event[0].organizer_id === userId) {
        return true; // Organizer is always authorized
    }

    // Check if the user is explicitly authorized as a scanner
    const [scanner] = await pool.execute('SELECT * FROM event_scanners WHERE event_id = ? AND user_id = ?', [eventId, userId]);
    return scanner.length > 0;
};


// @desc    Créer un nouveau billet (simule un achat)
// @route   POST /api/tickets
// @access  Private
const createTicket = async (req, res) => {
    let { event_id, ticket_type } = req.body;
    const owner_id = req.user?.id || null;




    if (typeof ticket_type === 'string') {
        ticket_type = ticket_type.trim();
    }

    if (!event_id || !ticket_type) {
        return res.status(400).json({ message: req.__('specifyEventAndTicketType') });
    }
    if (owner_id === null) {
        return res.status(401).json({ message: req.__('unauthenticatedUser') });
    }

    const connection = await pool.getConnection(); // Get a connection for the transaction
    try {
        await connection.beginTransaction();

        const [eventExists] = await connection.execute('SELECT id FROM events WHERE id = ?', [event_id]);
        if (eventExists.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: req.__('eventNotFound') });
        }

        // Find the ticket category ID, price, and current quantity
        const [ticketCategories] = await connection.execute(
            'SELECT id, price, quantity FROM ticket_categories WHERE event_id = ? AND name = ? FOR UPDATE', // FOR UPDATE locks the row
            [event_id, ticket_type]
        );

        if (ticketCategories.length === 0) {
            await connection.rollback();
            return res.status(404).json({ message: req.__('ticketCategoryNotFoundForEvent', { ticket_type: ticket_type }) });
        }

        const { id: category_id, price, quantity } = ticketCategories[0];

        // Check if tickets are still available
        if (quantity <= 0) {
            await connection.rollback();
            return res.status(400).json({ message: req.__('noTicketsAvailableForCategory') });
        }

        const qr_code = randomUUID();

        // Insert ticket
        const [result] = await connection.execute(
            'INSERT INTO tickets (event_id, owner_id, category_id, qr_code, price) VALUES (?, ?, ?, ?, ?)',
            [event_id, owner_id, category_id, qr_code, price]
        );

        // Decrement ticket category quantity
        await connection.execute(
            'UPDATE ticket_categories SET quantity = quantity - 1 WHERE id = ?',
            [category_id]
        );

        await connection.commit(); // Commit the transaction

        const [newTicket] = await connection.execute('SELECT * FROM tickets WHERE id = ?', [result.insertId]);
        
        // Fetch event title for notification
        const [eventResult] = await pool.execute('SELECT title FROM events WHERE id = ?', [event_id]);
        const eventTitle = eventResult.length > 0 ? eventResult[0].title : 'un événement';

        // Send ticket purchase notification
        if (owner_id) { // Only send if there's a valid owner
            await sendPushNotification(
                req, // Pass the req object which contains the i18n instance
                owner_id,
                'ticketPurchaseConfirmed', // messageKey
                { eventName: eventTitle },
                { type: 'ticket_purchase', screen: '(drawer)/notifications', eventId: event_id, ticketId: newTicket[0].id }
            );
        }

        res.status(201).json(newTicket[0]);

    } catch (error) {
        await connection.rollback(); // Rollback on error
        console.error('Erreur lors de la création du billet:', error); // Log the full error
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    } finally {
        connection.release(); // Release the connection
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
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

// @desc    Obtenir les billets de l'utilisateur connecté
// @route   GET /api/tickets/mytickets
// @access  Private
const getMyTickets = async (req, res) => {
    try {
    
        const { status } = req.query; // Get status from query parameters
        const userId = req.user.id;
        const now = new Date();

        let whereClauses = ['t.owner_id = ?'];
        let queryParams = [userId];

        if (status === 'past') {
            whereClauses.push('(e.end_date IS NOT NULL AND e.end_date < ?) OR (e.end_date IS NULL AND e.start_date < ?)');
            queryParams.push(now, now);
        } else if (status === 'upcoming' || !status) { // Default to upcoming if status is not provided
            whereClauses.push('(e.end_date IS NOT NULL AND e.end_date >= ?) OR (e.end_date IS NULL AND e.start_date >= ?)');
            queryParams.push(now, now);
        }
        // If status is 'all', no date clause is added.

        const query = `
            SELECT t.id, tc.name as ticket_type, t.purchase_date, t.qr_code, t.is_validated, 
                    e.id as event_id, e.title, e.start_date as event_date, e.end_date, e.location, e.image_url,
                    tc.model_id as ticket_model_id, tc.name as category_name
             FROM tickets t 
             JOIN events e ON t.event_id = e.id 
             JOIN ticket_categories tc ON t.category_id = tc.id
             WHERE ${whereClauses.join(' AND ')}
             ORDER BY e.start_date ${status === 'past' ? 'DESC' : 'ASC'}
        `;
            
        const [myTickets] = await pool.execute(query, queryParams);
        res.status(200).json(myTickets);
    } catch (error) {
    
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

// @desc    Obtenir un billet par son ID
// @route   GET /api/tickets/:id
// @access  Private
const getTicketById = async (req, res) => {
    try {
        const [ticket] = await pool.execute('SELECT * FROM tickets WHERE id = ?', [req.params.id]);
        
        if (ticket.length === 0) {
            return res.status(404).json({ message: req.__('ticketNotFound') });
        }

        if (ticket[0].owner_id !== req.user.id) {
            return res.status(403).json({ message: req.__('unauthorizedAction') });
        }

        res.status(200).json(ticket[0]);
        } catch (error) {
            res.status(500).json({ message: req.__('serverError'), error: error.message });
        }
    };
    
    // @desc    Obtenir un billet par son ID
    // @route   GET /api/tickets/:id
    // @access  Private
const deleteTicket = async (req, res) => {
    try {
        const [ticket] = await pool.execute('SELECT owner_id FROM tickets WHERE id = ?', [req.params.id]);

        if (ticket.length === 0) {
            return res.status(404).json({ message: req.__('ticketNotFound') });
        }

        if (ticket[0].owner_id !== req.user.id) {
            return res.status(403).json({ message: req.__('unauthorizedAction') });
        }

        await pool.execute('DELETE FROM tickets WHERE id = ?', [req.params.id]);
        res.status(200).json({ message: req.__('ticketDeleted'), id: req.params.id });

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
        return res.status(400).json({ message: req.__('recipientUserIdRequired') });
    }

    // Ne pas permettre de partager avec soi-même
    if (sharerId == recipientUserId) {
        return res.status(400).json({ message: req.__('cannotShareWithSelf') });
    }

    try {
        // 1. Récupérer le ticket original
        const [originalTicketResult] = await pool.execute('SELECT * FROM tickets WHERE id = ?', [ticketId]);
        if (originalTicketResult.length === 0) {
            return res.status(404).json({ message: req.__('ticketNotFound') });
        }
        const originalTicket = originalTicketResult[0];

        // 2. Vérifier que l'utilisateur actuel est bien le propriétaire
        if (originalTicket.owner_id !== sharerId) {
            return res.status(403).json({ message: req.__('unauthorizedNotTicketOwner') });
        }

        // 3. Vérifier que l'utilisateur destinataire existe
        const [recipientUserResult] = await pool.execute('SELECT id FROM users WHERE id = ?', [recipientUserId]);
        if (recipientUserResult.length === 0) {
            return res.status(404).json({ message: req.__('recipientUserNotFound') });
        }

        // 4. Mettre à jour le ticket original pour transférer la propriété
        const newQrCode = randomUUID(); // Générer un nouveau QR code pour le ticket transféré

        await pool.execute(
            'UPDATE tickets SET owner_id = ?, qr_code = ?, purchase_date = NOW() WHERE id = ?',
            [recipientUserId, newQrCode, ticketId]
        );

        // TODO: Implémenter la notification pour le destinataire
        // Dans une vraie application, vous enverriez une push notification, un email, etc.
    


        res.status(200).json({ message: req.__('ticketSharedSuccessfully') });

    } catch (error) {
    
        res.status(500).json({ message: req.__('serverErrorSharingTicket'), error: error.message });
    }
};


// @desc    Valider un billet scanné
// @route   POST /api/tickets/validate
// @access  Private (Authorized scanner or organizer only)
const validateTicket = async (req, res) => {
    const { qr_code, eventId, scanType } = req.body;
    const scannerId = req.user.id;
    const currentTime = new Date();

    if (!qr_code || !eventId || !scanType) {
        return res.status(400).json({ message: req.__('qrCodeEventIdScanTypeRequired'), status: 'error' });
    }

    if (!['entry', 'exit'].includes(scanType)) {
        return res.status(400).json({ message: req.__('invalidScanType'), status: 'error' });
    }

    try {
        // 1. Vérifier si l'utilisateur est autorisé à scanner pour cet événement
        if (!await isScannerAuthorizedForEvent(scannerId, eventId)) {
            return res.status(403).json({ message: req.__('unauthorizedNotScanner') });
        }

        // 2. Trouver le billet par QR code et eventId
        const [tickets] = await pool.execute(
            'SELECT t.id, t.is_validated, t.owner_id, t.entry_scan_time, t.exit_scan_time, t.current_status, tc.name as category_name, e.title as event_title, e.start_date, e.end_date FROM tickets t JOIN ticket_categories tc ON t.category_id = tc.id JOIN events e ON t.event_id = e.id WHERE t.qr_code = ? AND t.event_id = ?',
            [qr_code, eventId]
        );

        if (tickets.length === 0) {
            return res.status(404).json({
                message: req.__('ticketNotFoundForEvent'),
                status: 'invalid'
            });
        }

        const ticket = tickets[0];
        const eventStartDate = new Date(ticket.start_date);
        const eventEndDate = new Date(ticket.end_date);

        if (currentTime < eventStartDate) {
            return res.status(400).json({
                message: req.__('eventNotStarted', { eventTitle: ticket.event_title, eventStartDate: eventStartDate.toLocaleString(req.locale) }),
                status: 'event_not_started'
            });
        }

        if (currentTime > eventEndDate) {
            return res.status(400).json({
                message: req.__('eventEnded', { eventTitle: ticket.event_title, eventEndDate: eventEndDate.toLocaleString(req.locale) }),
                status: 'event_ended'
            });
        }
        const currentStatus = ticket.current_status || 'pending'; // Default to 'pending' if null

        let responseStatus = '';
        let responseMessage = '';
        let updateQuery = '';
        let updateParams = [];

        if (scanType === 'entry') {
            if (currentStatus === 'entered') {
                responseStatus = 'already_entered';
                responseMessage = req.__('ticketAlreadyScannedEntry');
            } else if (currentStatus === 'exited') {
                // Allow re-entry if current time is within event period
                // This check is already done above, so if we reach here, it's within the period
                // We just need to reset the status to entered
                updateQuery = 'UPDATE tickets SET entry_scan_time = ?, exit_scan_time = NULL, current_status = ?, is_validated = TRUE WHERE id = ?';
                updateParams = [currentTime, 'entered', ticket.id];
                responseStatus = 'valid_re_entry';
                responseMessage = req.__('ticketScannedEntryReEntry');
            }
            else {
                // Allow entry if 'pending'
                updateQuery = 'UPDATE tickets SET entry_scan_time = ?, current_status = ?, is_validated = TRUE WHERE id = ?';
                updateParams = [currentTime, 'entered', ticket.id];
                responseStatus = 'valid_entry';
                responseMessage = req.__('ticketScannedEntrySuccess');
            }
        } else if (scanType === 'exit') {
            if (currentStatus === 'pending') {
                responseStatus = 'invalid_exit_not_entered';
                responseMessage = req.__('ticketNotEnteredCannotExit');
            } else if (currentStatus === 'exited') {
                responseStatus = 'already_exited';
                responseMessage = req.__('ticketAlreadyScannedExit');
            } else { // currentStatus === 'entered'
                updateQuery = 'UPDATE tickets SET exit_scan_time = ?, current_status = ? WHERE id = ?';
                updateParams = [currentTime, 'exited', ticket.id];
                responseStatus = 'valid_exit';
                responseMessage = req.__('ticketScannedExitSuccess');
            }
        }

        if (updateQuery) {
            await pool.execute(updateQuery, updateParams);
        }

        res.status(200).json({
            message: responseMessage,
            status: responseStatus,
            ticket_details: {
                ticketId: ticket.id,
                categoryName: ticket.category_name,
                eventTitle: ticket.event_title,
                ownerId: ticket.owner_id,
                currentStatus: (updateParams.length > 0 && updateParams[1] !== undefined) ? updateParams[1] : currentStatus, // Return the new status if updated, else current
                entryScanTime: ticket.entry_scan_time || (scanType === 'entry' ? currentTime : null),
                exitScanTime: ticket.exit_scan_time || (scanType === 'exit' ? currentTime : null),
            }
        });

    } catch (error) {
    
        res.status(500).json({ message: req.__('serverErrorValidatingTicket'), error: error.message, status: 'error' });
    }
};

module.exports = {
    createTicket,
    getAllTickets,
    getMyTickets,
    getTicketById,
    deleteTicket,
    shareTicket, // Export the new shareTicket function
    validateTicket // Export the new validateTicket function
};
