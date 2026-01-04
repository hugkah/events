const express = require('express');
const cors = require('cors');
// const bodyParser = require('body-parser'); // Removed
const path = require('path');
const multer = require('multer'); 

// Initialise la connexion à la base de données
require('./config/db');

// Démarrer les jobs de notifications planifiées
const { startEventRemindersJob } = require('./jobs/notificationJobs');
startEventRemindersJob();

// Importation des routes
const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const eventRoutes = require('./routes/eventRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const scannerRoutes = require('./routes/scannerRoutes');
const ticketRoutes = require('./routes/ticketRoutes');
const userRoutes = require('./routes/userRoutes');
const notificationRoutes = require('./routes/notificationRoutes'); // La nouvelle route

const app = express();

// Initialize i18n
const i18n = require('./config/i18n');
const i18nMiddleware = require('./middleware/i18nMiddleware'); // Import the new middleware
app.use(i18n.init);
app.use(i18nMiddleware); // Use the new middleware

// Middleware
app.use(cors());

// Servir les fichiers statiques (pour les images uploadées par multer par exemple)
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Apply express.json and express.urlencoded only to routes that don't handle file uploads
// Multer will handle body parsing for routes that use it.
app.use('/api/auth', express.json(), express.urlencoded({ extended: true }), authRoutes);
app.use('/api/dashboard', express.json(), express.urlencoded({ extended: true }), dashboardRoutes);
app.use('/api/favorites', express.json(), express.urlencoded({ extended: true }), favoriteRoutes);
app.use('/api/scanner', express.json(), express.urlencoded({ extended: true }), scannerRoutes);
app.use('/api/tickets', express.json(), express.urlencoded({ extended: true }), ticketRoutes);
app.use('/api/users', express.json(), express.urlencoded({ extended: true }), userRoutes);
app.use('/api/notifications', express.json(), express.urlencoded({ extended: true }), notificationRoutes);

// Apply body parsing for /api/events routes that expect JSON (authorize, deauthorize)
// Multer will still handle body parsing for routes that use it (create, update).
app.use('/api/events', express.json(), express.urlencoded({ extended: true }), eventRoutes);

// Route de base pour tester si le serveur est en ligne
app.get('/', (req, res) => {
  res.send('API Event App is running...');
});

// Middleware de gestion des erreurs global (à placer en dernier)
app.use((err, req, res, next) => {
  console.error("Global Error Handler caught an error:");
  console.error(err);

  // Gérer les erreurs spécifiques à Multer
  if (err instanceof multer.MulterError) {
    console.error("Multer Error:", err.code);
    return res.status(400).json({ message: `File upload error: ${err.message}`, code: err.code });
  } else if (err) {
    // Autres erreurs non gérées
    return res.status(500).json({ message: 'Internal Server Error', error: err.message });
  }
  next();
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});
