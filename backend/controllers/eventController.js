const pool = require('../config/db');
const fs = require('fs');
const path = require('path');
const { sendPushNotification } = require('../utils/notificationUtils'); // Import the notification utility

// @desc    Obtenir tous les événements
// @route   GET /api/events
// @access  Public
const getEvents = async (req, res) => {
  try {
    const {
      organizer_id,
      keyword,
      category,
      datePreset,
      startDate,
      endDate,
      location,
      minPrice,
      maxPrice,
      status, // new parameter
    } = req.query;
    const userId = req.user ? req.user.id : null;

    let baseQuery = `
      SELECT 
        e.*, 
        u.display_name as organizer_name,
        COUNT(DISTINCT f.event_id) as likes,
        ${userId ? `CASE WHEN my_fav.user_id IS NOT NULL THEN 1 ELSE 0 END` : '0'} as liked
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      LEFT JOIN user_favorites f ON e.id = f.event_id
      ${userId ? `LEFT JOIN user_favorites my_fav ON e.id = my_fav.event_id AND my_fav.user_id = ${userId}` : ''}
    `;
    
    const whereClauses = [];
    const queryParams = [];
    const joinClauses = [];

    // Keyword filter
    if (keyword) {
      whereClauses.push('(e.title LIKE ? OR e.description LIKE ?)');
      queryParams.push(`%${keyword}%`, `%${keyword}%`);
    }

    // Category filter
    if (category) {
      whereClauses.push('e.category = ?');
      queryParams.push(category);
    }

    // Location filter
    if (location) {
      whereClauses.push('e.location LIKE ?');
      queryParams.push(`%${location}%`);
    }
    
    // Date filters
    const now = new Date();
    const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
    
    // Helper function to get dates for weekend presets
    const getWeekendDates = (offsetDays) => {
      const d = new Date(now);
      d.setDate(now.getDate() + offsetDays);
      let dayOfWeek = d.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
      // Adjust to get to Saturday
      const diffToSaturday = (6 - dayOfWeek + 7) % 7;
      const saturday = new Date(d);
      saturday.setDate(d.getDate() + diffToSaturday);
      const saturdayStr = saturday.toISOString().split('T')[0];

      const sunday = new Date(saturday);
      sunday.setDate(saturday.getDate() + 1);
      const sundayStr = sunday.toISOString().split('T')[0];
      return { saturdayStr, sundayStr };
    };

    // New status filter
    if (status === 'past') {
      whereClauses.push('(e.end_date IS NOT NULL AND e.end_date < ?) OR (e.end_date IS NULL AND e.start_date < ?)');
      queryParams.push(now, now);
    } else if (status === 'all') {
      // No overall date filtering from status
    } else { // default to 'upcoming'
      whereClauses.push('(e.end_date IS NOT NULL AND e.end_date >= ?) OR (e.end_date IS NULL AND e.start_date >= ?)');
      queryParams.push(now, now);

      // Apply other date filters only if not 'past' or 'all'
      if (datePreset === 'today') {
          whereClauses.push('DATE(e.start_date) = ?');
          queryParams.push(today);
      } else if (datePreset === 'this_weekend') {
          const { saturdayStr, sundayStr } = getWeekendDates(0); // For this weekend, 0 offset
          whereClauses.push('DATE(e.start_date) >= ? AND DATE(e.start_date) <= ?');
          queryParams.push(saturdayStr, sundayStr);
      } else if (datePreset === 'next_weekend') {
          const { saturdayStr, sundayStr } = getWeekendDates(7); // For next weekend, 7 days offset
          whereClauses.push('DATE(e.start_date) >= ? AND DATE(e.start_date) <= ?');
          queryParams.push(saturdayStr, sundayStr);
      } else { // Custom date range
          if (startDate) {
              whereClauses.push('e.start_date >= ?');
              queryParams.push(startDate);
          }
          if (endDate) {
              whereClauses.push('e.end_date <= ?');
              queryParams.push(endDate);
          }
      }
    }


    // Price filters - requires joining ticket_categories
    if (minPrice || maxPrice) {
      joinClauses.push('JOIN ticket_categories tc ON e.id = tc.event_id');
      if (minPrice) {
        whereClauses.push('tc.price >= ?');
        queryParams.push(parseFloat(minPrice));
      }
      if (maxPrice) {
        whereClauses.push('tc.price <= ?');
        queryParams.push(parseFloat(maxPrice));
      }
    }
    
    // Append organizer_id if it's explicitly passed as a filter
    if (organizer_id) {
      whereClauses.push('e.organizer_id = ?');
      queryParams.push(organizer_id);
    }

    let finalQuery = baseQuery + ' ' + joinClauses.join(' ');

    if (whereClauses.length > 0) {
      finalQuery += ` WHERE ${whereClauses.join(' AND ')}`;
    }

    finalQuery += ` GROUP BY e.id ORDER BY e.start_date ASC`;

    const [events] = await pool.execute(finalQuery, queryParams);

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    // Fetch all ticket categories for the returned events
    let allTicketCategories = [];
    const eventIds = events.map(event => event.id);
    if (eventIds.length > 0) {
      const [tc] = await pool.query('SELECT * FROM ticket_categories WHERE event_id IN (?)', [eventIds]);
      allTicketCategories = tc;
    }


    const eventsWithCategories = events.map(event => {
      const isTrending = (event.likes > 0) || (new Date(event.created_at) > sevenDaysAgo);

      return {
        ...event,
        liked: event.liked === 1,
        is_trending: isTrending,
        payment_methods: event.payment_methods ? JSON.parse(event.payment_methods) : [],
        payment_details: event.payment_details ? JSON.parse(event.payment_details) : {},
        ticket_categories: allTicketCategories.filter(c => c.event_id === event.id)
      }
    });

    res.status(200).json(eventsWithCategories);
  } catch (error) {

    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Obtenir un événement par ID
// @route   GET /api/events/:id
// @access  Public
const getEventById = async (req, res) => {
  try {
    const [event] = await pool.execute('SELECT * FROM events WHERE id = ?', [req.params.id]);
    if (event.length === 0) {
      return res.status(404).json({ message: req.__('eventNotFound') });
    }

    const [ticket_categories] = await pool.execute('SELECT * FROM ticket_categories WHERE event_id = ?', [req.params.id]);
    
    // Fetch authorized user IDs for this event
    const [authorizedUsersResult] = await pool.execute(
      'SELECT user_id FROM event_scanners WHERE event_id = ?',
      [req.params.id]
    );
    const authorizedUsers = authorizedUsersResult.map(row => row.user_id);

    const eventWithCategories = {
      ...event[0],
      payment_methods: event[0].payment_methods ? JSON.parse(event[0].payment_methods) : [],
      payment_details: event[0].payment_details ? JSON.parse(event[0].payment_details) : {},
      ticket_categories,
      authorizedUsers // Include authorized users in the response
    };

    res.status(200).json(eventWithCategories);
  } catch (error) {
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Créer un nouvel événement
// @route   POST /api/events
// @access  Private
const createEvent = async (req, res) => {
    console.time('createEvent'); // Start timer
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
      payment_details,
      status
        } = req.body;
      
          const formatted_start_date = new Date(start_date);
          const formatted_end_date = end_date ? new Date(end_date) : null;    
        if (!title || !start_date || !location || !category) {
          return res.status(400).json({ message: req.__('fillRequiredFields') });
        }
        const connection = await pool.getConnection();
  
    try {
      // Parse JSON strings if they are sent as part of multipart/form-data
      const parsedTicketCategories = typeof ticketCategories === 'string' ? JSON.parse(ticketCategories) : ticketCategories;
      const parsedPaymentMethods = typeof payment_methods === 'string' ? JSON.parse(payment_methods) : payment_methods;
      const parsedPaymentDetails = typeof payment_details === 'string' ? JSON.parse(payment_details) : payment_details;
  
      await connection.beginTransaction();
  
      let imageUrl = null;
      if (req.file) {
        imageUrl = `/uploads/images/${req.file.filename}`;
      }
  
      const [result] = await connection.execute(
        'INSERT INTO events (title, description, start_date, end_date, location, category, currency, organizer_id, image_url, payment_methods, payment_details, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
                    title,
                    description,
                    formatted_start_date,
                    formatted_end_date,
                    location,
                    category,
                    currency || 'XOF',
                    req.user.id,
                    imageUrl,
                    parsedPaymentMethods ? JSON.stringify(parsedPaymentMethods) : null,
                    parsedPaymentDetails ? JSON.stringify(parsedPaymentDetails) : null,
                    status || 'upcoming'
        ]
      );    const eventId = result.insertId;

    if (parsedTicketCategories && Array.isArray(parsedTicketCategories) && parsedTicketCategories.length > 0) {
        const categoryValues = parsedTicketCategories.map(cat => [eventId, cat.name, cat.price, cat.quantity, cat.modelId]);
        await connection.query(
          'INSERT INTO ticket_categories (event_id, name, price, quantity, model_id) VALUES ?',
          [categoryValues]
        );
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

    // Envoyer une notification à tous les utilisateurs pour le nouvel événement
    await sendPushNotification(
        req.i18n, // Pass the i18n instance directly
        [], // Vide car on veut tous les utilisateurs (la fonction le gère si targetUserIds est vide)
        'newEventCreated', // messageKey
        { eventName: title, organizerName: req.user.display_name },
        { screen: 'DetailsEvent', eventId: eventId }
    );

  } catch (error) {
    await connection.rollback();
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  } finally {
    connection.release();
    console.timeEnd('createEvent'); // End timer
  }
};


// @desc    Mettre à jour un événement
// @route   PUT /api/events/:id
// @access  Private
const updateEvent = async (req, res) => {
  console.time('updateEvent'); // Start timer
  const { 
    title, 
    description, 
    start_date,
    end_date,
    location, 
    category, 
    currency,
    ticketCategories, // Directement depuis le corps de la requête
    payment_methods, 
    payment_details,
    status 
  } = req.body;

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const eventId = req.params.id;

    const [event] = await connection.execute('SELECT * FROM events WHERE id = ?', [eventId]);
    if (event.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: req.__('eventNotFound') });
    }
    
    if (event[0].organizer_id !== req.user.id) {
      await connection.rollback();
      connection.release();
      return res.status(403).json({ message: req.__('unauthorizedAction') });
    }

      // Parse JSON strings if they are sent as part of multipart/form-data
      const parsedTicketCategories = typeof ticketCategories === 'string' ? JSON.parse(ticketCategories) : ticketCategories;
      const parsedPaymentMethods = typeof payment_methods === 'string' ? JSON.parse(payment_methods) : payment_methods;
      const parsedPaymentDetails = typeof payment_details === 'string' ? JSON.parse(payment_details) : payment_details;

    // Validation 1: Currency and Payment Details
    if (currency && parsedPaymentMethods && parsedPaymentMethods.length > 0) {
        let allPaymentDetailsProvided = true;
        for (const method of parsedPaymentMethods) {
            // Check if the payment method detail is provided and not empty (after converting to string)
            if (!parsedPaymentDetails[method] || String(parsedPaymentDetails[method]).trim() === '') {
                allPaymentDetailsProvided = false;
                break;
            }
        }
        if (!allPaymentDetailsProvided) {
            await connection.rollback();
            connection.release();
            return res.status(400).json({ message: req.__('paymentDetailsRequiredForSelectedMethods') });
        }
    }

    // Validation 2: Ticket Category Prices cannot be null, negative, or zero if payment methods are selected
    if (parsedTicketCategories && Array.isArray(parsedTicketCategories)) {
        const hasPaymentMethods = parsedPaymentMethods && parsedPaymentMethods.length > 0;
        for (const cat of parsedTicketCategories) {
            const price = parseFloat(cat.price);
            if (cat.price == null || isNaN(price) || price < 0) {
                await connection.rollback();
                connection.release();
                return res.status(400).json({ message: req.__('ticketPriceCannotBeNullOrNegative') });
            }
            if (hasPaymentMethods && price === 0) {
                await connection.rollback();
                connection.release();
                return res.status(400).json({ message: req.__('ticketPriceCannotBeZeroWithPaymentMethods') });
            }
        }
    }
    
        const formatted_start_date = start_date ? new Date(start_date) : null;
        const formatted_end_date = end_date ? new Date(end_date) : null;    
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
      'UPDATE events SET title = ?, description = ?, start_date = ?, end_date = ?, location = ?, category = ?, currency = ?, image_url = ?, payment_methods = ?, payment_details = ?, status = ? WHERE id = ?',
      [
        title || event[0].title,
        description || event[0].description,
        formatted_start_date || event[0].start_date,
        formatted_end_date || event[0].end_date,
        location || event[0].location,
        category || event[0].category,
        currency || event[0].currency,
        imageUrl,
        parsedPaymentMethods ? JSON.stringify(parsedPaymentMethods) : null,
        parsedPaymentDetails ? JSON.stringify(parsedPaymentDetails) : null,
        status || event[0].status,
        eventId
      ]
    );

    if (parsedTicketCategories) {
      const catsFromRequest = parsedTicketCategories;

      const [existingCats] = await connection.execute('SELECT * FROM ticket_categories WHERE event_id = ?', [eventId]);
      const existingCatsMap = new Map(existingCats.map(c => [c.id, c]));
      const existingCatsStillPresent = new Set();
      
      const updates = [];
      const inserts = [];

      // Loop 1: Determine updates and inserts
      for (const cat of catsFromRequest) {
        let existing = null;
        const catId = (cat.id != null && !isNaN(parseInt(cat.id, 10))) ? parseInt(cat.id, 10) : null;
        
        if (catId && existingCatsMap.has(catId)) {
          existing = existingCatsMap.get(catId);
        }

        if (existing) {
          // Prepare UPDATE
          updates.push(connection.execute(
            'UPDATE ticket_categories SET name = ?, price = ?, quantity = ?, model_id = ? WHERE id = ?',
            [cat.name, cat.price, cat.quantity, cat.modelId, existing.id]
          ));
          existingCatsStillPresent.add(existing.id);
        } else {
          // Prepare INSERT
          inserts.push([eventId, cat.name, cat.price, cat.quantity, cat.modelId]);
        }
      }

      // Execute all updates in parallel
      if(updates.length > 0) {
        await Promise.all(updates);
      }

      // Execute all inserts in a single batch query
      if (inserts.length > 0) {
        await connection.query(
          'INSERT INTO ticket_categories (event_id, name, price, quantity, model_id) VALUES ?',
          [inserts]
        );
      }
      
      // Determine which categories to delete
      const catsToDeleteIds = existingCats
        .map(c => c.id)
        .filter(id => !existingCatsStillPresent.has(id));

      if (catsToDeleteIds.length > 0) {
        // Find which of these categories have associated tickets and should NOT be deleted
        const [catsWithTickets] = await connection.query(
          'SELECT DISTINCT category_id FROM tickets WHERE category_id IN (?)',
          [catsToDeleteIds]
        );
        const catsWithTicketsIds = new Set(catsWithTickets.map(c => c.category_id));

        // Filter out categories that have tickets
        const finalCatsToDelete = catsToDeleteIds.filter(id => !catsWithTicketsIds.has(id));

        if (finalCatsToDelete.length > 0) {
          await connection.query(
            'DELETE FROM ticket_categories WHERE id IN (?)',
            [finalCatsToDelete]
          );
        } else if (catsToDeleteIds.length > 0 && catsWithTicketsIds.size > 0) {
            // If there are categories intended for deletion but all of them have sold tickets
            await connection.rollback();
            connection.release();
            return res.status(409).json({ message: req.__('cannotDeleteTicketCategoryWithSoldTickets') });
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
    console.error("Error in updateEvent:", error); // Log the full error for debugging

    let errorMessage = req.__('serverError'); // Default generic message
    let statusCode = 500;

    // Check for specific database errors
    if (error.code) {
        switch (error.code) {
            case 'ER_NO_DEFAULT_FOR_FIELD':
                errorMessage = req.__('missingRequiredField') + `: ${error.sqlMessage || error.message}`;
                statusCode = 400;
                break;
            case 'ER_BAD_NULL_ERROR':
                errorMessage = req.__('missingRequiredField') + `: ${error.sqlMessage || error.message}`;
                statusCode = 400;
                break;
            case 'ER_DUP_ENTRY':
                errorMessage = req.__('duplicateEntryError') + `: ${error.sqlMessage || error.message}`;
                statusCode = 409; // Conflict
                break;
            case 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD':
                errorMessage = req.__('invalidFieldValue') + `: ${error.sqlMessage || error.message}`;
                statusCode = 400;
                break;
            default:
                errorMessage = req.__('serverError') + `: ${error.message}`;
                statusCode = 500;
        }
    } else {
        errorMessage = req.__('serverError') + `: ${error.message}`;
    }

    res.status(statusCode).json({ message: errorMessage, error: error.message });
  } finally {
    connection.release();
    console.timeEnd('updateEvent'); // End timer
  }
};

// @desc    Supprimer un événement
// @route   DELETE /api/events/:id
// @access  Private
const deleteEvent = async (req, res) => {
    try {
        const [event] = await pool.execute('SELECT organizer_id, image_url, start_date FROM events WHERE id = ?', [req.params.id]);

        if (event.length === 0) {
            return res.status(404).json({ message: req.__('eventNotFound') });
        }

        if (event[0].organizer_id !== req.user.id) {
            return res.status(403).json({ message: req.__('unauthorizedAction') });
        }

        // Check 1: Prevent deletion if event has already started
        const eventStartDate = new Date(event[0].start_date);
        const now = new Date();
        if (now >= eventStartDate) {
            return res.status(409).json({ message: req.__('eventAlreadyStartedOrEndedCannotDelete') });
        }

        // Check 2: Prevent deletion if tickets are already associated with the event
        const [ticketsCountResult] = await pool.execute('SELECT COUNT(*) as count FROM tickets WHERE event_id = ?', [req.params.id]);
        if (ticketsCountResult[0].count > 0) {
            return res.status(409).json({ message: req.__('eventHasAssociatedTicketsCannotDelete') });
        }

        if (event[0].image_url) {
          const imagePath = path.join(__dirname, '../public', event[0].image_url);
          if (fs.existsSync(imagePath)) {
            fs.unlinkSync(imagePath);
          }
        }

        await pool.execute('DELETE FROM events WHERE id = ?', [req.params.id]);
        res.status(200).json({ message: req.__('eventDeletedSuccessfully'), id: req.params.id });

    } catch (error) {
        console.error(req.__('errorDeletingEvent'), error);
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

// @desc    Obtenir les événements où l'utilisateur est scanner
// @route   GET /api/events/scannable
// @access  Private
const getScannableEvents = async (req, res) => {
  try {
    const { status } = req.query; // Extract status
    const userId = req.user.id;
    const now = new Date();

    let whereClauses = ['es.user_id = ?'];
    let queryParams = [userId];

    if (status === 'past') {
      whereClauses.push('(e.end_date IS NOT NULL AND e.end_date < ?) OR (e.end_date IS NULL AND e.start_date < ?)');
      queryParams.push(now, now);
    } else if (status === 'upcoming' || !status) { // Default to upcoming if status is not provided
      whereClauses.push('(e.end_date IS NOT NULL AND e.end_date >= ?) OR (e.end_date IS NULL AND e.start_date >= ?)');
      queryParams.push(now, now);
    }

    const [events] = await pool.execute(`
      SELECT e.*, u.display_name as organizer_name
      FROM events e
      JOIN event_scanners es ON e.id = es.event_id
      JOIN users u ON e.organizer_id = u.id
      WHERE ${whereClauses.join(' AND ')}
      ORDER BY e.start_date DESC
    `, queryParams);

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
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Obtenir les événements de l'utilisateur authentifié
// @route   GET /api/events/my
// @access  Private
const getMyEvents = async (req, res) => {
  try {
    const { status } = req.query; // Get status from query parameters
    const userId = req.user.id;
    const now = new Date();

    let whereClauses = ['e.organizer_id = ?'];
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
      SELECT e.*, u.display_name as organizer_name
      FROM events e
      JOIN users u ON e.organizer_id = u.id
      WHERE ${whereClauses.join(' AND ')}
      ORDER BY e.start_date DESC
    `;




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
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Get event statistics
// @route   GET /api/events/:id/statistics
// @access  Private (organizer only)
const getEventStatistics = async (req, res) => {
  try {
    const { id } = req.params;
    const organizerId = req.user.id;

    // 1. Verify event exists and user is the organizer
    const [event] = await pool.execute('SELECT id, organizer_id, title FROM events WHERE id = ?', [id]);
    if (event.length === 0) {
      return res.status(404).json({ message: req.__('eventNotFound') });
    }
    if (event[0].organizer_id !== organizerId) {
      return res.status(403).json({ message: req.__('unauthorizedOrganizerViewStatistics') });
    }

    // 2. Get ticket categories and their sales
    const [ticketCategories] = await pool.execute(`
      SELECT 
        tc.id as category_id,
        tc.name as category_name,
        tc.price as category_price,
        tc.quantity as category_total_quantity,
        COUNT(t.id) as sold_tickets_count,
        SUM(CASE WHEN t.is_validated = TRUE THEN 1 ELSE 0 END) as scanned_tickets_count
      FROM ticket_categories tc
      LEFT JOIN tickets t ON tc.id = t.category_id
      WHERE tc.event_id = ?
      GROUP BY tc.id, tc.name, tc.price, tc.quantity
      ORDER BY tc.id
    `, [id]);

    // 3. Get scanner details
    const [scanners] = await pool.execute(`
      SELECT
        u.id as scanner_id,
        u.display_name as scanner_name
      FROM event_scanners es
      JOIN users u ON es.user_id = u.id
      WHERE es.event_id = ?
      GROUP BY u.id, u.display_name
      ORDER BY u.display_name
    `, [id]);

    // 4. Calculate totals
    let totalTicketsSold = 0;
    let totalTicketsScanned = 0;
    let totalRevenue = 0;

    const categoriesWithStats = ticketCategories.map(cat => {
      const categorySoldTickets = parseInt(cat.sold_tickets_count || 0, 10);
      const categoryScannedTickets = parseInt(cat.scanned_tickets_count || 0, 10);
      const categoryRevenue = categorySoldTickets * cat.category_price;

      totalTicketsSold += categorySoldTickets;
      totalTicketsScanned += categoryScannedTickets;
      totalRevenue += categoryRevenue;

      return {
        categoryId: cat.category_id,
        categoryName: cat.category_name,
        categoryPrice: parseFloat(cat.category_price),
        categoryTotalQuantity: parseInt(cat.category_total_quantity || 0, 10),
        soldTickets: categorySoldTickets,
        scannedTickets: categoryScannedTickets,
        categoryRevenue: categoryRevenue,
      };
    });
    
    // Total tickets scanned by all scanners
    const [totalScannedResult] = await pool.execute(
        'SELECT COUNT(id) as total_scanned FROM tickets WHERE event_id = ? AND (entry_scan_time IS NOT NULL OR exit_scan_time IS NOT NULL)',
        [id]
    );
    const overallTotalScannedTickets = totalScannedResult[0].total_scanned;


    res.status(200).json({
      eventId: id,
      eventName: event[0].title,
      categories: categoriesWithStats,
      scanners: scanners.map(s => ({
        scannerId: s.scanner_id,
        scannerName: s.scanner_name,
        scannedTickets: 0,
      })),
      totals: {
        totalTicketsSold: totalTicketsSold,
        totalTicketsScanned: overallTotalScannedTickets, // Use the direct count for accuracy
        totalRevenue: totalRevenue,
      },
    });

  } catch (error) {

    res.status(500).json({ message: req.__('serverError'), error: error.message });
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
        return res.status(400).json({ message: req.__('userIdRequired') });
    }

    try {
        const [event] = await pool.execute('SELECT organizer_id FROM events WHERE id = ?', [eventId]);

        if (event.length === 0) {
            return res.status(404).json({ message: req.__('eventNotFound') });
        }

        if (event[0].organizer_id !== organizerId) {
            return res.status(403).json({ message: req.__('unauthorizedOrganizerAuthorizeScanners') });
        }

        await pool.execute('INSERT INTO event_scanners (event_id, user_id) VALUES (?, ?)', [eventId, userId]);

        // Envoyer une notification à l'utilisateur autorisé
        const [eventTitleResult] = await pool.execute('SELECT title FROM events WHERE id = ?', [eventId]);
        const eventTitle = eventTitleResult.length > 0 ? eventTitleResult[0].title : 'un événement';

        await sendPushNotification(
            req, // Pass the req object which contains the i18n instance
            userId,
            'newScanAuthorization', // messageKey
            { eventTitle: eventTitle },
            { type: 'authorization', screen: '(drawer)/notifications', eventId: eventId } // Données personnalisées pour la navigation
        );

        res.status(200).json({ message: req.__('userAuthorizedAsScanner') });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ message: req.__('userAlreadyAuthorizedForEvent') });
        }
        res.status(500).json({ message: req.__('serverError'), error: error.message });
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
            return res.status(404).json({ message: req.__('eventNotFound') });
        }

        if (event[0].organizer_id !== organizerId) {
            return res.status(403).json({ message: req.__('unauthorizedOrganizerRevokeAuthorization') });
        }

        const [result] = await pool.execute('DELETE FROM event_scanners WHERE event_id = ? AND user_id = ?', [eventId, userId]);

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: req.__('authorizationNotFoundUserNotScanner') });
        }

        res.status(200).json({ message: req.__('scannerAuthorizationRevoked') });
    } catch (error) {
            res.status(500).json({ message: req.__('serverError'), error: error.message });
          }
        };
        
        // @desc    Supprimer une catégorie de billet
        // @route   DELETE /api/events/:eventId/tickets/:ticketId
        // @access  Private
        const deleteTicketCategory = async (req, res) => {
            const { eventId, ticketId } = req.params;
            const organizerId = req.user.id;
            let connection;
        
            try {
                connection = await pool.getConnection();
                await connection.beginTransaction();
        
                // 1. Verify event exists and user is the organizer
                const [event] = await connection.execute('SELECT organizer_id FROM events WHERE id = ?', [eventId]);
                if (event.length === 0) {
                    await connection.rollback();
                    connection.release();
                    return res.status(404).json({ message: req.__('eventNotFound') });
                }
                if (event[0].organizer_id !== organizerId) {
                    await connection.rollback();
                    connection.release();
                    return res.status(403).json({ message: req.__('unauthorizedAction') });
                }
        
                // 2. Verify ticket category exists and belongs to the event
                const [ticketCategory] = await connection.execute('SELECT * FROM ticket_categories WHERE id = ? AND event_id = ?', [ticketId, eventId]);
                if (ticketCategory.length === 0) {
                    await connection.rollback();
                    connection.release();
                    return res.status(404).json({ message: req.__('ticketCategoryNotFound') });
                }
        
                // 3. Check if tickets have been sold for this category
                const [ticketsSoldResult] = await connection.execute('SELECT COUNT(*) as count FROM tickets WHERE category_id = ?', [ticketId]);
                if (ticketsSoldResult[0].count > 0) {
                    await connection.rollback();
                    connection.release();
                    return res.status(409).json({ message: req.__('cannotDeleteTicketCategoryWithSoldTickets') });
                }
        
                // 4. Delete the ticket category
                await connection.execute('DELETE FROM ticket_categories WHERE id = ?', [ticketId]);
        
                await connection.commit();
                connection.release();
        
                res.status(200).json({ message: req.__('ticketCategoryDeletedSuccessfully'), id: ticketId });
        
            } catch (error) {
                if (connection) {
                    await connection.rollback();
                    connection.release();
                }
                res.status(500).json({ message: req.__('serverError'), error: error.message });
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
          getScannableEvents,
          getEventStatistics, // Export the new function
          deleteTicketCategory // Export the new function
        };