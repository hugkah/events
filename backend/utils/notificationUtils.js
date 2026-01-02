const fetch = require('node-fetch');
const pool = require('../config/db');
// Removed: const { getLocalizedMessage } = require('./notificationMessages');

/**
 * Envoie une notification push à un ou plusieurs utilisateurs.
 * @param {object} i18nGlobal - The global i18n instance to get localized strings.
 * @param {number|number[]} targetUserIds - ID(s) de l'utilisateur/des utilisateurs à notifier.
 * @param {string} messageKey - Clé du message pour la localisation.
 * @param {object} [placeholders={}] - Données pour remplacer les placeholders dans le message.
 * @param {object} [data={}] - Données supplémentaires à inclure dans la notification.
 * @returns {Promise<any[]>} - Un tableau des résultats de l'envoi de l'API Expo.
 */
async function sendPushNotification(i18nGlobal, targetUserIds, messageKey, placeholders = {}, data = {}) {
    if (!Array.isArray(targetUserIds)) {
        targetUserIds = [targetUserIds];
    }

    if (targetUserIds.length === 0) {
        console.log('No target user IDs provided for push notification.');
        return [];
    }

    let targetPushTokensWithLang = [];
    try {
        const [tokens] = await pool.execute(
            'SELECT upt.token, u.language_preference FROM user_push_tokens upt JOIN users u ON upt.user_id = u.id WHERE upt.user_id IN (?)',
            targetUserIds
        );
        targetPushTokensWithLang = tokens;
    } catch (dbError) {
        console.error('Error fetching push tokens and language preferences from DB:', dbError);
        return [];
    }

    if (targetPushTokensWithLang.length === 0) {
        console.log('No registered tokens found for target user IDs:', targetUserIds);
        return [];
    }

    const messages = [];
    for (const tokenData of targetPushTokensWithLang) {
        const pushToken = tokenData.token;
        const userLang = tokenData.language_preference;

        if (!/ExponentPushToken\[.*\]/.test(pushToken)) {
            console.warn(`Invalid Expo Push Token found: ${pushToken}. Skipping.`);
            continue;
        }
        
        const title = i18nGlobal.__({ phrase: `${messageKey}Title`, locale: userLang }, placeholders);
        const body = i18nGlobal.__({ phrase: `${messageKey}Body`, locale: userLang }, placeholders);

        messages.push({
            to: pushToken,
            sound: 'default',
            title: title,
            body: body,
            data: data,
        });
    }

    if (messages.length === 0) {
        console.log('No valid messages to send after filtering tokens.');
        return [];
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
            console.log('Expo Push Notification API response:', result);
        
            // Enregistrer les notifications dans la base de données pour chaque utilisateur cible
            // Ici, nous enregistrons le titre et le corps localisés qui ont été envoyés
            for (const userId of targetUserIds) {
                try {
                    // Pour enregistrer, nous aurons besoin du titre et du corps spécifiques à l'utilisateur
                    // Pour simplifier, nous allons prendre le titre et le corps du premier message envoyé.
                    // Une implémentation plus robuste stockerait le messageKey et la langue, ou tous les titres/corps envoyés.
                    const titleToSave = messages.length > 0 ? messages[0].title : i18nGlobal.__({ phrase: `${messageKey}Title`, locale: 'en' }, placeholders);
                    const bodyToSave = messages.length > 0 ? messages[0].body : i18nGlobal.__({ phrase: `${messageKey}Body`, locale: 'en' }, placeholders);

                    await pool.execute(
                        'INSERT INTO user_notifications (user_id, title, body, data) VALUES (?, ?, ?, ?)',
                        [userId, titleToSave, bodyToSave, JSON.stringify(data)]
                    );
                } catch (dbError) {
                    console.error(`Error saving notification for user ${userId} to DB:`, dbError);
                }
            }
        
            return result;
                } catch (error) {
        console.error('Failed to send push notifications:', error);
        throw error; // Re-throw the error
    }
}

module.exports = {
    sendPushNotification,
};
