const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const pool = require('../config/db');

// Fonction pour générer un JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Inscrire un nouvel utilisateur
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  const { display_name, email, password } = req.body;

  if (!display_name || !email || !password) {
    return res.status(400).json({ message: 'Veuillez remplir tous les champs' });
  }

  try {
    // Vérifier si l'utilisateur existe déjà
    const [userExists] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);
    if (userExists.length > 0) {
      return res.status(400).json({ message: 'Cet utilisateur existe déjà' });
    }

    // Hacher le mot de passe
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Créer l'utilisateur
    const [result] = await pool.execute(
      'INSERT INTO users (display_name, email, password_hash) VALUES (?, ?, ?)',
      [display_name, email, hashedPassword]
    );
    const newUser_id = result.insertId;

    // Récupérer le nouvel utilisateur
    const [newUser] = await pool.execute('SELECT id, display_name, email FROM users WHERE id = ?', [newUser_id]);

    if (newUser.length > 0) {
      res.status(201).json({
        ...newUser[0],
        token: generateToken(newUser[0].id),
      });
    } else {
      res.status(400).json({ message: 'Données utilisateur invalides' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// @desc    Connecter un utilisateur
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  try {
    const [user] = await pool.execute('SELECT * FROM users WHERE email = ?', [email]);

    if (user.length > 0 && (await bcrypt.compare(password, user[0].password_hash))) {
      res.json({
        token: generateToken(user[0].id),
        user: {
          id: user[0].id,
          display_name: user[0].display_name,
          email: user[0].email,
        }
      });
    } else {
      res.status(400).json({ message: 'Email ou mot de passe invalide' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};

// @desc    Obtenir les informations de l'utilisateur connecté
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  // req.user est défini par le middleware `protect`
  res.status(200).json(req.user);
};


// @desc    Changer le mot de passe de l'utilisateur
// @route   PUT /api/auth/change_password/:id
// @access  Private (self only)
const changePassword = async (req, res) => {
  // L'utilisateur ne peut modifier que son propre mot de passe
  if (parseInt(req.params.id, 10) !== req.user.id) {
    return res.status(403).json({ message: 'Action non autorisée: vous ne pouvez pas modifier le mot de passe d\'un autre utilisateur.' });
  }

  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Veuillez fournir le mot de passe actuel et le nouveau mot de passe.' });
  }

  try {
    const [user] = await pool.execute('SELECT id, password_hash FROM users WHERE id = ?', [req.user.id]);

    if (user.length === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé' });
    }

    // Vérifier le mot de passe actuel
    const isMatch = await bcrypt.compare(currentPassword, user[0].password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Mot de passe actuel incorrect.' });
    }

    // Hacher le nouveau mot de passe
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Mettre à jour le mot de passe dans la base de données
    await pool.execute('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?', [hashedPassword, req.user.id]);

    res.status(200).json({ message: 'Mot de passe mis à jour avec succès.' });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ message: 'Erreur serveur', error: error.message });
  }
};


module.exports = {
  registerUser,
  loginUser,
  getMe,
  changePassword, // Export the new function
};
