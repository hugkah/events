const express = require('express');
const fetch = require('node-fetch');

const router = express.Router();
const { protect } = require('../middleware/authMiddleware'); // Import protect middleware
const pool = require('../config/db'); // Import database connection pool

// En production, cette logique de stockage devrait être dans une base de données,
// par exemple, une table 'push_tokens' liée à vos utilisateurs.
// const pushTokens = new Set(); // Plus nécessaire, sera géré par la DB

/**
 * @route   POST /api/notifications/register-push-token
 * @desc    Enregistrer un Expo Push Token
 * @access  Private (protégé par protect)
 */
router.post('/register-push-token', protect, async (req, res) => {
  const { token } = req.body;
  const userId = req.user.id; // Obtenu via le middleware protect

  if (!token || !token.startsWith('ExponentPushToken')) {
    return res.status(400).json({ error: 'Invalid token provided.' });
  }

  try {
    // Insérer ou mettre à jour le token de l'utilisateur
    // Utiliser INSERT ... ON DUPLICATE KEY UPDATE pour gérer les cas où l'utilisateur
    // enregistre un nouveau token ou le même token plusieurs fois.
    await pool.execute(
      'INSERT INTO user_push_tokens (user_id, token) VALUES (?, ?) ON DUPLICATE KEY UPDATE user_id = VALUES(user_id), created_at = CURRENT_TIMESTAMP',
      [userId, token]
    );
    res.status(200).json({ message: 'Token registered successfully.' });
  } catch (error) {
    console.error('Error registering push token:', error);
    res.status(500).json({ error: 'Failed to register push token.' });
  }
});

/**
 * @route   POST /api/notifications/send
 * @desc    Déclencher l'envoi d'une notification (pour test)
 * @access  Private (devrait être protégé en production)
 */
router.post('/send', protect, async (req, res) => { // Appliquer le middleware protect
  const { title, body, data, targetUserId } = req.body || {}; // Optionnellement cibler un utilisateur

  let targetPushTokens = [];
  try {
    if (targetUserId) {
      // Récupérer les tokens d'un utilisateur spécifique
      const [tokens] = await pool.execute('SELECT token FROM user_push_tokens WHERE user_id = ?', [targetUserId]);
      targetPushTokens = tokens.map(row => row.token);
    } else {
      // Récupérer tous les tokens enregistrés
      const [tokens] = await pool.execute('SELECT token FROM user_push_tokens');
      targetPushTokens = tokens.map(row => row.token);
    }
  } catch (dbError) {
    console.error('Error fetching push tokens from DB:', dbError);
    return res.status(500).json({ error: 'Failed to retrieve push tokens from database.' });
  }

  if (targetPushTokens.length === 0) {
    return res.status(400).json({ error: 'No registered tokens to send notification to.' });
  }

  const messages = [];
  for (const pushToken of targetPushTokens) { // Utiliser targetPushTokens
    if (!/ExponentPushToken\[.*\]/.test(pushToken)) {
      // Optionally remove invalid tokens from DB here
      continue;
    }

    messages.push({
      to: pushToken,
      sound: 'default',
      title: title || 'Notification de Test ✨',
      body: body || 'Ceci est une notification push envoyée depuis le backend !',
      data: data || { screen: 'about' },
    });
  }

  try {
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
    });

    const result = await response.json();
    res.status(200).json({ message: 'Notifications scheduled for delivery.', details: result });
  } catch (error) {
    console.error('Error sending push notifications:', error);
    res.status(500).json({ error: 'Failed to send notifications.' });
  }
});

/**
 * @route   GET /api/notifications/my
 * @desc    Récupérer les notifications de l'utilisateur connecté
 * @access  Private (protégé par protect)
 */
router.get('/my', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const [notifications] = await pool.execute(
      'SELECT id, title, body, data, is_read, created_at FROM user_notifications WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    res.status(200).json(notifications);
  } catch (error) {
    console.error('Error fetching user notifications:', error);
    res.status(500).json({ error: 'Failed to fetch notifications.' });
  }
});

/**
 * @route   DELETE /api/notifications/my/:id
 * @desc    Supprimer une notification spécifique de l'utilisateur connecté
 * @access  Private (protégé par protect)
 */
router.delete('/my/:id', protect, async (req, res) => {
  try {
    const userId = req.user.id;
    const notificationId = req.params.id;

    // Supprimer la notification, en s'assurant qu'elle appartient à l'utilisateur
    const [result] = await pool.execute(
      'DELETE FROM user_notifications WHERE id = ? AND user_id = ?',
      [notificationId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Notification not found or already deleted.' });
    }

    res.status(200).json({ message: 'Notification deleted successfully.' });
  } catch (error) {
    console.error('Error deleting user notification:', error);
    res.status(500).json({ error: 'Failed to delete notification.' });
  }
});

module.exports = router;
