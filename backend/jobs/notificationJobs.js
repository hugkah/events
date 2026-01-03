require('dotenv').config();
const pool = require('../config/db');
const { sendPushNotification } = require('../utils/notificationUtils');
const i18n = require('../config/i18n'); // Import i18n instance

const REMINDER_INTERVAL_MS = 60 * 1000; // Vérifier toutes les minutes
const REMINDER_BEFORE_START_MIN = 30; // Envoyer un rappel 30 minutes avant l'événement

const LIVE_NOTIFICATION_WINDOW_MS = 5 * 60 * 1000; // Envoyer la notification LIVE dans les 5 premières minutes de l'événement

async function sendEventReminders() {
    console.log('Running event reminders job...');
    const now = new Date();
    const remindTimeStart = new Date(now.getTime() + (REMINDER_BEFORE_START_MIN - 1) * 60 * 1000); // Ex: de 29 min avant
    const remindTimeEnd = new Date(now.getTime() + REMINDER_BEFORE_START_MIN * 60 * 1000); // Ex: jusqu'à 30 min avant

    try {
        // --- Logique pour les rappels 30 minutes avant ---
        const [remindEvents] = await pool.execute(
            `SELECT id, title, start_date FROM events
             WHERE start_date BETWEEN ? AND ?
               AND reminder_sent_30min = FALSE`,
            [remindTimeStart, remindTimeEnd]
        );

        for (const event of remindEvents) {
            console.log(`Sending 30-min reminder for event: ${event.title} (ID: ${event.id})`);

            const [ticketOwners] = await pool.execute(
                `SELECT DISTINCT t.owner_id, u.language_preference FROM tickets t JOIN users u ON t.owner_id = u.id WHERE t.event_id = ?`,
                [event.id]
            );
            // Group tokens by language preference for sending
            const usersByLang = {};
            ticketOwners.forEach(row => {
                const lang = row.language_preference || 'en'; // Default to English
                if (!usersByLang[lang]) {
                    usersByLang[lang] = [];
                }
                usersByLang[lang].push(row.owner_id);
            });

            for (const lang in usersByLang) {
                const userIdsInLang = usersByLang[lang];
                const eventStartTime = new Date(event.start_date).toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-US', { hour: '2-digit', minute: '2-digit' });
                const eventStartDate = new Date(event.start_date).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'long' });

                if (userIdsInLang.length > 0) {
                    await sendPushNotification(
                        i18n, // Pass the i18n instance
                        userIdsInLang,
                        'eventReminder', // messageKey
                        { eventName: event.title, eventDate: eventStartDate, eventTime: eventStartTime },
                        { screen: 'MyTickets', eventId: event.id }
                    );
                }
            }

            await pool.execute(
                `UPDATE events SET reminder_sent_30min = TRUE WHERE id = ?`,
                [event.id]
            );
        }

        // --- Logique pour les notifications "Événement en direct" ---
        const liveEventsStartTime = new Date(now.getTime() - LIVE_NOTIFICATION_WINDOW_MS); // Événements qui ont commencé il y a moins de 5 minutes
        
        const [liveEvents] = await pool.execute(
            `SELECT id, title FROM events
             WHERE start_date <= ? AND (end_date >= ? OR end_date IS NULL)
               AND live_notification_sent = FALSE`,
            [now, now]
        );

        for (const event of liveEvents) {
            console.log(`Sending LIVE notification for event: ${event.title} (ID: ${event.id})`);

            // Récupérer tous les utilisateurs car c'est une notification générique "près de chez vous"
            // Dans une implémentation plus avancée, on filtrerait par localisation de l'utilisateur
            const [allUsers] = await pool.execute(
                `SELECT DISTINCT upt.user_id, u.language_preference FROM user_push_tokens upt JOIN users u ON upt.user_id = u.id`
            );
            
            const usersByLang = {};
            allUsers.forEach(row => {
                const lang = row.language_preference || 'en'; // Default to English
                if (!usersByLang[lang]) {
                    usersByLang[lang] = [];
                }
                usersByLang[lang].push(row.user_id);
            });

            for (const lang in usersByLang) {
                const userIdsInLang = usersByLang[lang];
                if (userIdsInLang.length > 0) {
                    await sendPushNotification(
                        i18n, // Pass the i18n instance
                        userIdsInLang,
                        'liveEvent', // messageKey
                        { eventName: event.title },
                        { screen: 'DetailsEvent', eventId: event.id }
                    );
                }
            }

            await pool.execute(
                `UPDATE events SET live_notification_sent = TRUE WHERE id = ?`,
                [event.id]
            );
        }

    } catch (error) {
        console.error('Error in sendEventReminders job:', error);
    }
}

function startEventRemindersJob() {
    // Exécute la tâche immédiatement au démarrage
    sendEventReminders();
    // Puis toutes les REMINDER_INTERVAL_MS millisecondes
    setInterval(sendEventReminders, REMINDER_INTERVAL_MS);
}

module.exports = {
    startEventRemindersJob,
};
    