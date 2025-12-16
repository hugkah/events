const pool = require('../config/db');
const fs = require('fs');
const path = require('path');

// @desc    Obtenir tous les événements
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res) => {
  try {
    let query = `
      SELECT e.*, e.start_date as event_date, u.display_name as organizer_name
      FROM events e
      JOIN users u ON e.organizer_id = u.id
    `;
    const queryParams = [];

    if (req.query.organizer_id) {
      query += ` WHERE e.organizer_id = ?`;
      queryParams.push(req.query.organizer_id);
    }

    query += ` ORDER BY e.start_date DESC`;

    const [events] = await pool.execute(query, queryParams);

    const [categories] = await pool.execute('SELECT * FROM ticket_categories');

    const eventsWithCategories = events.map(event => ({
      ...event,
      payment_methods: event.payment_methods ? JSON.parse(event.payment_methods) : [],
      payment_details: event.payment_details ? JSON.parse(event.payment_details) : {},
      ticket_categories: categories.filter(c => c.event_id === event.id)
    }));

    res.status(200).json(eventsWithCategories);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// @desc    Obtenir un événement par ID
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res) => {
  try {
    const [event] = await pool.execute('SELECT * FROM events WHERE id = ?', [req.params.id]);
    if (event.length === 0) {
      return res.status(404).json({ message: 'Événement non trouvé' });
    }

    const [ticket_categories] = await pool.execute('SELECT * FROM ticket_categories WHERE event_id = ?', [req.params.id]);
    
    const eventWithCategories = {
      ...event[0],
      payment_methods: event[0].payment_methods ? JSON.parse(event[0].payment_methods) : [],
      payment_details: event[0].payment_details ? JSON.parse(event[0].payment_details) : {},
      ticket_categories
    };

    res.status(200).json(eventWithCategories);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// @desc    Créer un nouvel événement
// @route   POST /api/events
// @access  Private
const createEvent = async (req, res) => {
  console.log('--- Create Event Request ---');
  console.log('Body:', req.body);
  console.log('File:', req.file);
  console.log('--------------------------');

  const { 
    title, 
    description, 
    start_date,
    end_date,
    location, 
    category, 
    currency,
    ticketCategories, 
    payment_methods, 
    payment_details 
  } = req.body;

  if (!title || !start_date || !location || !category) {
    return res.status(400).json({ message: 'Veuillez remplir les champs obligatoires' });
  }
  
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    let imageUrl = null;
    if (req.file) {
      imageUrl = `/uploads/images/${req.file.filename}`;
    }

    const [result] = await connection.execute(
      'INSERT INTO events (title, description, start_date, end_date, location, category, currency, organizer_id, image_url, payment_methods, payment_details) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        title, 
        description, 
        start_date, 
        end_date || null,
        location, 
        category,
        currency || 'XOF',
        req.user.id, 
        imageUrl,
        payment_methods,
        payment_details
      ]
    );
    const eventId = result.insertId;

    if (ticketCategories) {
      const categories = JSON.parse(ticketCategories);
      if (Array.isArray(categories) && categories.length > 0) {
        const categoryValues = categories.map(cat => [eventId, cat.name, cat.price, cat.quantity, cat.modelId]);
        await connection.query(
          'INSERT INTO ticket_categories (event_id, name, price, quantity, model_id) VALUES ?',
          [categoryValues]
        );
      }
    }
    
    await connection.commit();

    const [newEvent] = await connection.execute('SELECT * FROM events WHERE id = ?', [eventId]);
    const [newCategories] = await connection.execute('SELECT * FROM ticket_categories WHERE event_id = ?', [eventId]);

    res.status(201).json({
      ...newEvent[0],
      payment_methods: newEvent[0].payment_methods ? JSON.parse(newEvent[0].payment_methods) : [],
      payment_details: newEvent[0].payment_details ? JSON.parse(newEvent[0].payment_details) : {},
      ticket_categories: newCategories
    });

  } catch (error) {
    await connection.rollback();
    console.error('Create event error:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  } finally {
    connection.release();
  }
};


// @desc    Mettre à jour un événement
// @route   PUT /api/events/:id
// @access  Private
const updateEvent = async (req, res) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const eventId = req.params.id;

    const [event] = await connection.execute('SELECT * FROM events WHERE id = ?', [eventId]);
    if (event.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Événement non trouvé' });
    }
    
    if (event[0].organizer_id !== req.user.id) {
      await connection.rollback();
      connection.release();
      return res.status(403).json({ message: 'Action non autorisée' });
    }

    const { 
      title, 
      description, 
      start_date,
      end_date,
      location, 
      category, 
      currency,
      ticketCategories, 
      payment_methods, 
      payment_details 
    } = req.body;
    
    let imageUrl = event[0].image_url;
    if (req.file) {
      if (imageUrl) {
        const oldImagePath = path.join(__dirname, '..', 'public', imageUrl);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      imageUrl = `/uploads/images/${req.file.filename}`;
    }

    await connection.execute(
      'UPDATE events SET title = ?, description = ?, start_date = ?, end_date = ?, location = ?, category = ?, currency = ?, image_url = ?, payment_methods = ?, payment_details = ? WHERE id = ?',
      [
        title || event[0].title,
        description || event[0].description,
        start_date || event[0].start_date,
        end_date || event[0].end_date,
        location || event[0].location,
        category || event[0].category,
        currency || event[0].currency,
        imageUrl,
        payment_methods,
        payment_details,
        eventId
      ]
    );

    if (ticketCategories) {
      const catsFromRequestRaw = JSON.parse(ticketCategories);
      
      // Deduplicate based on name to protect against client-side bugs
      const seenNames = new Set();
      const catsFromRequest = catsFromRequestRaw.filter(cat => {
          if (seenNames.has(cat.name)) {
              return false;
          } else {
              seenNames.add(cat.name);
              return true;
          }
      });

      const [existingCats] = await connection.execute('SELECT * FROM ticket_categories WHERE event_id = ?', [eventId]);
      const existingCatsStillPresent = new Set();

      // Loop 1: Upsert
      for (const cat of catsFromRequest) {
        let existing = null;
        if (cat.id != null) {
          existing = existingCats.find(c => c.id == cat.id);
        } else {
          // No ID, try to match by name.
          existing = existingCats.find(c => c.name === cat.name && !existingCatsStillPresent.has(c.id));
        }

        if (existing) {
          // UPDATE
          await connection.execute(
            'UPDATE ticket_categories SET name = ?, price = ?, quantity = ?, model_id = ? WHERE id = ?',
            [cat.name, cat.price, cat.quantity, cat.modelId, existing.id]
          );
          existingCatsStillPresent.add(existing.id);
        } else {
          // INSERT
          await connection.execute(
            'INSERT INTO ticket_categories (event_id, name, price, quantity, model_id) VALUES (?, ?, ?, ?, ?)',
            [eventId, cat.name, cat.price, cat.quantity, cat.modelId]
          );
        }
      }

      // Loop 2: Delete
      for (const existingCat of existingCats) {
        if (!existingCatsStillPresent.has(existingCat.id)) {
          // This category was not in the request, so we can consider deleting it.
          const [tickets] = await connection.execute('SELECT id FROM tickets WHERE category_id = ? LIMIT 1', [existingCat.id]);
          if (tickets.length === 0) {
            await connection.execute('DELETE FROM ticket_categories WHERE id = ?', [existingCat.id]);
          }
        }
      }
    }
    
    await connection.commit();
    
    const [updatedEvent] = await connection.execute('SELECT * FROM events WHERE id = ?', [eventId]);
    const [updatedCategories] = await connection.execute('SELECT * FROM ticket_categories WHERE event_id = ?', [eventId]);

    res.status(200).json({
      ...updatedEvent[0],
      payment_methods: updatedEvent[0].payment_methods ? JSON.parse(updatedEvent[0].payment_methods) : [],
      payment_details: updatedEvent[0].payment_details ? JSON.parse(updatedEvent[0].payment_details) : {},
      ticket_categories: updatedCategories
    });

  } catch (error) {
    await connection.rollback();
    console.error('Update event error:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  } finally {
    connection.release();
  }
};

// @desc    Supprimer un événement
// @route   DELETE /api/events/:id
// @access  Private
const deleteEvent = async (req, res) => {
    try {
        const [event] = await pool.execute('SELECT organizer_id, image_url FROM events WHERE id = ?', [req.params.id]);

        if (event.length === 0) {
            return res.status(404).json({ message: 'Événement non trouvé' });
        }

        if (event[0].organizer_id !== req.user.id) {
            return res.status(403).json({ message: 'Action non autorisée' });
        }

        if (event[0].image_url) {
          const imagePath = path.join(__dirname, '../public', event[0].image_url);
          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
          }
        }

        await pool.execute('DELETE FROM events WHERE id = ?', [req.params.id]);
        res.status(200).json({ message: 'Événement supprimé avec succès', id: req.params.id });

    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Obtenir les événements où l'utilisateur est scanner
// @route   GET /api/events/scannable
// @access  Private
const getScannableEvents = async (req, res) => {
  try {
    const [events] = await pool.execute(`
      SELECT e.*, u.display_name as organizer_name
      FROM events e
      JOIN event_scanners es ON e.id = es.event_id
      JOIN users u ON e.organizer_id = u.id
      WHERE es.user_id = ?
      ORDER BY e.start_date DESC
    `, [req.user.id]);

    if (events.length === 0) {
      return res.status(200).json([]);
    }

    const eventIds = events.map(e => e.id);
    const [categories] = await pool.query(
        'SELECT * FROM ticket_categories WHERE event_id IN (?)', 
        [eventIds]
    );

    const eventsWithCategories = events.map(event => ({
      ...event,
      payment_methods: event.payment_methods ? JSON.parse(event.payment_methods) : [],
      payment_details: event.payment_details ? JSON.parse(event.payment_details) : {},
      ticket_categories: categories.filter(c => c.event_id === event.id)
    }));

    res.status(200).json(eventsWithCategories);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// @desc    Obtenir les événements de l'utilisateur authentifié
// @route   GET /api/events/my
// @access  Private
const getMyEvents = async (req, res) => {
  try {
    const [events] = await pool.execute(`
      SELECT e.*, u.display_name as organizer_name
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      WHERE e.organizer_id = ?
      ORDER BY e.start_date DESC
    `, [req.user.id]);

    const [categories] = await pool.execute('SELECT * FROM ticket_categories');

    const eventsWithCategories = events.map(event => ({
      ...event,
      payment_methods: event.payment_methods ? JSON.parse(event.payment_methods) : [],
      payment_details: event.payment_details ? JSON.parse(event.payment_details) : {},
      ticket_categories: categories.filter(c => c.event_id === event.id)
    }));

    res.status(200).json(eventsWithCategories);
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// @desc    Autoriser un utilisateur comme scanner pour un événement
// @route   POST /api/events/:id/authorize
// @access  Private (organisateur de l'événement)
const authorizeUserForEvent = async (req, res) => {
    const { userId } = req.body;
    const eventId = req.params.id;
    const organizerId = req.user.id;

    if (!userId) {
        return res.status(400).json({ message: "L'ID de l'utilisateur est requis" });
    }

    try {
        const [event] = await pool.execute('SELECT organizer_id FROM events WHERE id = ?', [eventId]);

        if (event.length === 0) {
            return res.status(404).json({ message: 'Événement non trouvé' });
        }

        if (event[0].organizer_id !== organizerId) {
            return res.status(403).json({ message: 'Action non autorisée. Seul l\'organisateur peut autoriser des scanners.' });
        }

        await pool.execute('INSERT INTO event_scanners (event_id, user_id) VALUES (?, ?)', [eventId, userId]);

        res.status(200).json({ message: 'Utilisateur autorisé comme scanner pour cet événement.' });

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: 'Cet utilisateur est déjà autorisé pour cet événement.' });
        }
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

// @desc    Révoquer l'autorisation d'un scanner pour un événement
// @route   POST /api/events/:id/deauthorize
// @access  Private (organisateur de l'événement)
const deauthorizeUserFromEvent = async (req, res) => {
    const { userId } = req.body;
    const eventId = req.params.id;
    const organizerId = req.user.id;

    if (!userId) {
        return res.status(400).json({ message: "L'ID de l'utilisateur est requis" });
    }

    try {
        const [event] = await pool.execute('SELECT organizer_id FROM events WHERE id = ?', [eventId]);

        if (event.length === 0) {
            return res.status(404).json({ message: 'Événement non trouvé' });
        }

        if (event[0].organizer_id !== organizerId) {
            return res.status(403).json({ message: 'Action non autorisée. Seul l\'organisateur peut révoquer des autorisations.' });
        }

        const [result] = await pool.execute('DELETE FROM event_scanners WHERE event_id = ? AND user_id = ?', [eventId, userId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Autorisation non trouvée. L\'utilisateur n\'était peut-être pas un scanner pour cet événement.' });
        }

        res.status(200).json({ message: "L'autorisation du scanner a été révoquée." });

    } catch (error) {
        res.status(500).json({ message: 'Erreur serveur', error: error.message });
    }
};

module.exports = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getMyEvents, // Export the new function
  authorizeUserForEvent,
  deauthorizeUserFromEvent,
  getScannableEvents
};