// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const [rows] = await pool.execute('SELECT id, email, display_name, language_preference FROM users WHERE id = ?', [decoded.id]);
      
      if (rows.length === 0) {
        return res.status(401).json({ message: req.__('userNotFound') });
      }
      
      req.user = rows[0];
      // Set i18n locale based on user preference, if explicitly set and not default 'en'
      // Otherwise, the locale set by i18nMiddleware (from Accept-Language) will persist.
      const i18n = require('../config/i18n'); // Require i18n here as it's not global
      if (req.user.language_preference && req.user.language_preference !== i18n.defaultLocale) {
        i18n.setLocale(req, req.user.language_preference);
      }
      next();

    } catch (error) {
      console.error('Authentication failed: Token verification error or DB issue:', error.message); // Log 8
      res.status(401).json({ message: req.__('unauthorizedTokenFailed') });
    }
  } else {
    // No Authorization header or not starting with Bearer.
  }

  if (!token) {
    res.status(401).json({ message: req.__('unauthorizedNoToken') });
  }
};

module.exports = { protect };
