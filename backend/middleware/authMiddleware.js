// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const protect = async (req, res, next) => {
  let token;
  console.log('Middleware protect called for URL:', req.originalUrl); // Log 1

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    console.log('Authorization header found.'); // Log 2
    try {
      token = req.headers.authorization.split(' ')[1];
      console.log('Token extracted:', token ? token.substring(0, 10) + '...' : 'none'); // Log 3 (log part of token)

      console.log('Is JWT_SECRET loaded:', !!process.env.JWT_SECRET); // Debugging log

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      console.log('Token decoded. User ID:', decoded.id); // Log 4

      const [rows] = await pool.execute('SELECT id, email, display_name, language_preference FROM users WHERE id = ?', [decoded.id]);
      console.log('User found in DB:', rows.length > 0 ? rows[0].email : 'none'); // Log 5
      
      if (rows.length === 0) {
        console.log('User not found in DB for decoded ID:', decoded.id); // Log 6
        return res.status(401).json({ message: req.__('userNotFound') });
      }
      
      req.user = rows[0];
      // Set i18n locale based on user preference, if explicitly set and not default 'en'
      // Otherwise, the locale set by i18nMiddleware (from Accept-Language) will persist.
      const i18n = require('../config/i18n'); // Require i18n here as it's not global
      if (req.user.language_preference && req.user.language_preference !== i18n.defaultLocale) {
        i18n.setLocale(req, req.user.language_preference);
      }
      console.log('Authentication successful. User attached to request:', req.user.email); // Log 7
      next();

    } catch (error) {
      console.error('Authentication failed: Token verification error or DB issue:', error.message); // Log 8
      res.status(401).json({ message: req.__('unauthorizedTokenFailed') });
    }
  } else {
    console.log('No Authorization header or not starting with Bearer.'); // Log 9 (added else for clarity)
  }

  if (!token) {
    console.log('No token provided at all. Ending request with 401.'); // Log 10
    res.status(401).json({ message: req.__('unauthorizedNoToken') });
  }
};

module.exports = { protect };
