const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const pool = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

// Configuration du transporter Nodemailer (à configurer avec de vrais crédentiels)
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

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

  const trimmedEmail = email ? email.trim() : '';
  const trimmedPassword = password ? password.trim() : '';

  if (!trimmedEmail || !trimmedPassword || !display_name) {
    return res.status(400).json({ message: req.__('allFieldsRequired') });
  }

  // Password length validation (minimum 6 characters)
  if (trimmedPassword.length < 6) {
    return res.status(400).json({ message: req.__('passwordTooShort') });
  }

  try {
    const [userExists] = await pool.execute('SELECT * FROM users WHERE email = ?', [trimmedEmail]);
    if (userExists.length > 0) {
      return res.status(400).json({ message: req.__('userAlreadyExists') });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(trimmedPassword, salt);

    const [result] = await pool.execute(
      'INSERT INTO users (display_name, email, password_hash) VALUES (?, ?, ?)',
      [display_name, trimmedEmail, hashedPassword]
    );
    const newUser_id = result.insertId;

    const [newUser] = await pool.execute('SELECT id, display_name, email FROM users WHERE id = ?', [newUser_id]);

    if (newUser.length > 0) {
      res.status(201).json({
        ...newUser[0],
        token: generateToken(newUser[0].id),
      });
    } else {
      res.status(400).json({ message: req.__('invalidUserData') });
    }
  } catch (error) {
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Connecter un utilisateur
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
      const { email, password } = req.body;
      const trimmedEmail = email.trim();
      const trimmedPassword = password.trim();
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
      res.status(400).json({ message: req.__('invalidEmailOrPassword') });
    }
  } catch (error) {
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Obtenir les informations de l'utilisateur connecté
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  res.status(200).json(req.user);
};


// @desc    Changer le mot de passe de l'utilisateur
// @route   PUT /api/auth/change_password/:id
// @access  Private (self only)
const changePassword = async (req, res) => {
  if (parseInt(req.params.id, 10) !== req.user.id) {
    return res.status(403).json({ message: req.__('unauthorizedEditOtherUserPassword') });
  }

  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: req.__('provideCurrentAndNewPassword') });
  }

  try {
    const [user] = await pool.execute('SELECT id, password_hash FROM users WHERE id = ?', [req.user.id]);

    if (user.length === 0) {
      return res.status(404).json({ message: req.__('userNotFound') });
    }

    const isMatch = await bcrypt.compare(currentPassword, user[0].password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: req.__('incorrectCurrentPassword') });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await pool.execute('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?', [hashedPassword, req.user.id]);

    res.status(200).json({ message: req.__('passwordUpdatedSuccessfully') });
  } catch (error) {
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Demander la réinitialisation du mot de passe (envoyer un code)
// @route   POST /api/auth/request-password-reset
// @access  Public
const requestPasswordReset = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ message: req.__('emailRequired') });
  }

  try {
    const [users] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);

    if (users.length === 0) {
      // User not found, return an explicit error message
      return res.status(404).json({ message: req.__('noAccountWithThisEmail') });
    }

    const user_id = users[0].id;
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 3600000); // 1 heure d'expiration

    await pool.execute('DELETE FROM password_reset_tokens WHERE user_id = ?', [user_id]);

    await pool.execute(
      'INSERT INTO password_reset_tokens (user_id, email, token, code, expires_at) VALUES (?, ?, ?, ?, ?)',
      [user_id, email, resetToken, resetCode, expiresAt]
    );

    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: email,
      subject: req.__('passwordResetRequest'),
      html: `
        <p>${req.__('hello')},</p>
        <p>${req.__('youRequestedPasswordReset')}</p>
        <p>${req.__('yourResetCodeIs')}: <strong>${resetCode}</strong></p>
        <p>${req.__('thisCodeIsVaidForOneHour')}</p>
        <p>${req.__('ignoreIfYouDidNotRequest')}</p>
        <p>${req.__('regards')},</p>
        <p>${req.__('yourAppName')}</p>
      `,
    };

    if (process.env.NODE_ENV === 'production') {
      await transporter.sendMail(mailOptions);
    } else {
      console.log('--- DEVELOPMENT: EMAIL SIMULATION ---');
      console.log(`Email sent to: ${email}`);
      console.log(`Subject: ${mailOptions.subject}`);
      console.log(`Reset Code: ${resetCode}`);
      console.log('------------------------------------');
    }

    console.log(`Password reset email sent to ${email} with code: ${resetCode} and token: ${resetToken}`);

    res.status(200).json({ message: req.__('passwordResetEmailSent') });

  } catch (error) {
    console.error('Error in requestPasswordReset:', error);
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Vérifier le code de réinitialisation du mot de passe
// @route   POST /api/auth/verify-password-reset-code
// @access  Public
const verifyPasswordResetCode = async (req, res) => {
  const { email, code } = req.body;

  if (!email || !code) {
    return res.status(400).json({ message: req.__('emailAndCodeRequired') });
  }

  try {
    const [tokenRecords] = await pool.execute(
      'SELECT * FROM password_reset_tokens WHERE email = ? AND code = ?',
      [email, code]
    );

    if (tokenRecords.length === 0) {
      return res.status(400).json({ message: req.__('invalidCode') });
    }

    const tokenRecord = tokenRecords[0];
    if (new Date() > new Date(tokenRecord.expires_at)) {
      await pool.execute('DELETE FROM password_reset_tokens WHERE id = ?', [tokenRecord.id]);
      return res.status(400).json({ message: req.__('passwordResetCodeExpired') });
    }

    res.status(200).json({ message: req.__('codeVerifiedSuccessfully') });

  } catch (error) {
    console.error('Error in verifyPasswordResetCode:', error);
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};

// @desc    Réinitialiser le mot de passe
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  const { email, code, newPassword } = req.body;

  if (!email || !code || !newPassword) {
    return res.status(400).json({ message: req.__('emailCodeAndNewPasswordRequired') });
  }

  try {
    const [tokenRecords] = await pool.execute(
      'SELECT * FROM password_reset_tokens WHERE email = ? AND code = ?',
      [email, code]
    );

    if (tokenRecords.length === 0) {
      return res.status(400).json({ message: req.__('invalidCode') });
    }

    const tokenRecord = tokenRecords[0];
    if (new Date() > new Date(tokenRecord.expires_at)) {
      await pool.execute('DELETE FROM password_reset_tokens WHERE id = ?', [tokenRecord.id]);
      return res.status(400).json({ message: req.__('passwordResetCodeExpired') });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await pool.execute('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?', [hashedPassword, tokenRecord.user_id]);

    await pool.execute('DELETE FROM password_reset_tokens WHERE id = ?', [tokenRecord.id]);

    res.status(200).json({ message: req.__('passwordResetSuccessfully') });

  } catch (error) {
    console.error('Error in resetPassword:', error);
    res.status(500).json({ message: req.__('serverError'), error: error.message });
  }
};


module.exports = {
  registerUser,
  loginUser,
  getMe,
  changePassword,
  requestPasswordReset,
  verifyPasswordResetCode,
  resetPassword,
};