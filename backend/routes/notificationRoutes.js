const express = require('express');
const fetch = require('node-fetch');

const router = express.Router();

// En production, cette logique de stockage devrait être dans une base de données,
// par exemple, une table 'push_tokens' liée à vos utilisateurs.
const pushTokens = new Set();

/**
 * @route   POST /api/notifications/register-push-token
 * @desc    Enregistrer un Expo Push Token
 * @access  Public
 */
router.post('/register-push-token', (req, res) => {
  const { token } = req.body;

  if (!token || !token.startsWith('ExponentPushToken')) {
    return res.status(400).json({ error: 'Invalid token provided.' });
  }

  pushTokens.add(token);
  console.log(`Token enregistré: ${token}`);
  res.status(200).json({ message: 'Token registered successfully.' });
});

/**
 * @route   POST /api/notifications/send
 * @desc    Déclencher l'envoi d'une notification (pour test)
 * @access  Public (devrait être protégé en production)
 */
router.post('/send', async (req, res) => {
  const { title, body, data } = req.body || {};

  if (pushTokens.size === 0) {
    return res.status(400).json({ error: 'No registered tokens to send notification to.' });
  }

  const messages = [];
  for (const pushToken of pushTokens) {
    if (!/ExponentPushToken\[.*\]/.test(pushToken)) {
      console.error(`Le token ${pushToken} n'est pas un Expo Push Token valide.`);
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
    console.log('Réponse de l\'API Expo (Push Tickets):', JSON.stringify(result, null, 2));

    // Vérification des tickets de notification
    if (result.data && result.data.length > 0) {
      result.data.forEach(ticket => {
        if (ticket.status === 'error') {
          console.error(
            `Erreur avec le ticket : ${ticket.message}`,
            ticket.details
          );
        }
      });
    }

    res.status(200).json({ message: 'Notifications scheduled for delivery.', details: result });
  } catch (error) {
    console.error('Erreur en envoyant les notifications:', error);
    res.status(500).json({ error: 'Failed to send notifications.' });
  }
});

module.exports = router;
