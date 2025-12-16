// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // 1. Récupérer le token du header
      token = req.headers.authorization.split(' ')[1];

      // 2. Vérifier le token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // 3. Attacher l'utilisateur à la requête (sans le mot de passe)
      const [rows] = await pool.execute('SELECT id, email, display_name FROM users WHERE id = ?', [decoded.id]);
      
      if (rows.length === 0) {
        return res.status(401).json({ message: 'Utilisateur non trouvé' });
      }
      
      req.user = rows[0];
      next();

    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Non autorisé, le token a échoué' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Non autorisé, pas de token' });
  }
};

module.exports = { protect };
