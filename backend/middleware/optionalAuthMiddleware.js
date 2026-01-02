// backend/middleware/optionalAuthMiddleware.js
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const optionalAuth = async (req, res, next) => {
  let token;
  req.user = null; // Initialize req.user to null

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const [rows] = await pool.execute('SELECT id, email, display_name FROM users WHERE id = ?', [decoded.id]);
      
      if (rows.length > 0) {
        req.user = rows[0];
      }
    } catch (error) {
      // Invalid token, but we don't want to block the request.
      // We just won't have req.user.
    
    }
  }

  next();
};

module.exports = { optionalAuth };
