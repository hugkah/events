require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');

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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Servir les fichiers statiques (pour les images uploadées par multer par exemple)
app.use('/uploads', express.static(path.join(__dirname, 'public/uploads')));

// Définition des routes de l'API
app.use('/api/events', eventRoutes); 
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', (req, res, next) => {
  console.log('Request to /api/dashboard received:', req.method, req.url); // Nouveau log
  dashboardRoutes(req, res, next);
});
app.use('/api/favorites', favoriteRoutes);
app.use('/api/scanner', scannerRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes); // La nouvelle route

// Route de base pour tester si le serveur est en ligne
app.get('/', (req, res) => {
  res.send('API Event App is running...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server is running on port ${PORT}`);
});
