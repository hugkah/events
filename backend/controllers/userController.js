const pool = require('../config/db');
const bcrypt = require('bcrypt');
const path = require('path');
const fs = require('fs');

// @desc    Obtenir tous les utilisateurs (informations de base)
// @route   GET /api/users
// @access  Private 
const getAllUsers = async (req, res) => {
    try {
        const { search } = req.query; // Get search query parameter
        const currentUserId = req.user.id; // Get ID of the authenticated user

        let query = 'SELECT id, display_name, email, photo_url FROM users WHERE id != ?';
        const queryParams = [currentUserId];

        if (search) {
            query += ' AND (display_name LIKE ? OR email LIKE ?)';
            queryParams.push(`%${search}%`, `%${search}%`);
        }
        
        query += ' ORDER BY display_name ASC'; // Order for consistency

        const [users] = await pool.execute(query, queryParams);
        res.status(200).json(users);
    } catch (error) {
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

// @desc    Obtenir un utilisateur par son ID
// @route   GET /api/users/:id
// @access  Private
const getUserById = async (req, res) => {
    try {
        const [user] = await pool.execute('SELECT id, display_name, email, first_name, last_name, bio, photo_url, created_at FROM users WHERE id = ?', [req.params.id]);
        if (user.length === 0) {
            return res.status(404).json({ message: req.__('userNotFound') });
        }
        res.status(200).json(user[0]);
    } catch (error) {
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

// @desc    Mettre à jour un utilisateur
// @route   PUT /api/users/:id
// @access  Private (self only)
const updateUser = async (req, res) => {
    // L'utilisateur ne peut modifier que son propre profil
    if (parseInt(req.params.id, 10) !== req.user.id) {
        return res.status(403).json({ message: req.__('unauthorizedEditOtherUser') });
    }

    try {
        const { display_name, email, password, first_name, last_name, bio, photo_url } = req.body;
        const userId = req.user.id;

        // Récupérer l'utilisateur actuel
        const [currentUser] = await pool.execute('SELECT * FROM users WHERE id = ?', [userId]);
        if (currentUser.length === 0) {
            return res.status(404).json({ message: req.__('userNotFound') });
        }

        // Construire la requête de mise à jour dynamiquement
        let query = 'UPDATE users SET ';
        const params = [];

        if (display_name) {
            query += 'display_name = ?, ';
            params.push(display_name);
        }
        if (email) {
            // Vérifier que le nouvel email n'est pas déjà pris
            const [emailExists] = await pool.execute('SELECT id FROM users WHERE email = ? AND id != ?', [email, userId]);
            if (emailExists.length > 0) {
                return res.status(400).json({ message: req.__('emailAlreadyInUse') });
            }
            query += 'email = ?, ';
            params.push(email);
        }
        if (password) {
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            query += 'password_hash = ?, ';
            params.push(hashedPassword);
        }
        if (first_name !== undefined) { // Allow updating to null or empty string
            query += 'first_name = ?, ';
            params.push(first_name);
        }
        if (last_name !== undefined) { // Allow updating to null or empty string
            query += 'last_name = ?, ';
            params.push(last_name);
        }
        if (bio !== undefined) { // Allow updating to null or empty string
            query += 'bio = ?, ';
            params.push(bio);
        }
        if (photo_url !== undefined) { // Allow updating to null or empty string
            query += 'photo_url = ?, ';
            params.push(photo_url);
        }

        query += 'updated_at = NOW(), '; // Add updated_at
        
        // Retirer la virgule et l'espace en trop (y compris la dernière updated_at, si elle est la dernière)
        query = query.endsWith(', ') ? query.slice(0, -2) : query;

        query += ' WHERE id = ?';
        params.push(userId);

        // Si aucun champ n'a été mis à jour (sauf updated_at), renvoyer 200 sans exécuter la requête SQL
        if (params.length === 1 && query.includes('SET updated_at = NOW()')) { // Only userId and updated_at
             return res.status(200).json(currentUser[0]);
        }
        
        // Exécuter la mise à jour
        await pool.execute(query, params);

        const [updatedUser] = await pool.execute('SELECT id, display_name, email, first_name, last_name, bio, photo_url, created_at FROM users WHERE id = ?', [userId]);
        res.status(200).json(updatedUser[0]);

        } catch (error) {

            res.status(500).json({ message: req.__('serverError'), error: error.message });

        }

    };

    

    // @desc    Supprimer un utilisateur

    // @route   DELETE /api/users/:id

    // @access  Private (self only)
const deleteUser = async (req, res) => {
    // L'utilisateur ne peut supprimer que son propre compte
    if (parseInt(req.params.id, 10) !== req.user.id) {
        return res.status(403).json({ message: req.__('unauthorizedDeleteOtherUser') });
    }

    try {
        await pool.execute('DELETE FROM users WHERE id = ?', [req.user.id]);
        res.status(200).json({ message: req.__('userDeletedSuccessfully'), id: req.user.id });
    } catch (error) {
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};

// ... (other functions)

// @desc    Uploader une image de profil
// @route   POST /api/users/:id/upload_photo
// @access  Private (self only)
const uploadProfileImage = async (req, res) => {
    if (parseInt(req.params.id, 10) !== req.user.id) {
        return res.status(403).json({ message: req.__('unauthorizedEditOtherUserProfile') });
    }

    if (!req.file) {
        return res.status(400).json({ message: req.__('noImageFileUploaded') });
    }

    try {
        const userId = req.user.id;
        const imageUrl = `/uploads/profile_images/${req.file.filename}`;

        // Récupérer l'ancienne URL de l'image de profil pour la supprimer si elle existe
        const [user] = await pool.execute('SELECT photo_url FROM users WHERE id = ?', [userId]);
        const oldImageUrl = user[0]?.photo_url;

        // Supprimer l'ancienne image si elle existe et n'est pas l'image par défaut
        if (oldImageUrl && !oldImageUrl.startsWith('/uploads/profile_images/default')) { // Avoid deleting default image
            const oldImagePath = path.join(__dirname, '../public', oldImageUrl);
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
        }

        // Mettre à jour la base de données avec la nouvelle URL de l'image
        await pool.execute('UPDATE users SET photo_url = ?, updated_at = NOW() WHERE id = ?', [imageUrl, userId]);

        res.status(200).json({ message: req.__('profileImageUpdatedSuccessfully'), photo_url: imageUrl });

    } catch (error) {
    
        res.status(500).json({ message: req.__('serverErrorUploadingProfileImage'), error: error.message });
    }
};

// @desc    Mettre à jour la préférence linguistique de l'utilisateur
// @route   PUT /api/users/:id/language
// @access  Private (self only)
const updateUserLanguage = async (req, res) => {
    // L'utilisateur ne peut modifier que sa propre préférence linguistique
    if (parseInt(req.params.id, 10) !== req.user.id) {
        return res.status(403).json({ message: req.__('unauthorizedEditOtherUser') });
    }

    const { language_preference } = req.body;
    const userId = req.user.id;

    if (!language_preference) {
        return res.status(400).json({ message: req.__('languagePreferenceRequired') });
    }

    // Optional: Add validation for supported languages if needed
    const supportedLocales = ['en', 'fr']; // Get this from i18n config
    if (!supportedLocales.includes(language_preference)) {
        return res.status(400).json({ message: req.__('unsupportedLanguage') });
    }

    try {
        await pool.execute(
            'UPDATE users SET language_preference = ?, updated_at = NOW() WHERE id = ?',
            [language_preference, userId]
        );
        res.status(200).json({ message: req.__('languagePreferenceUpdatedSuccessfully'), language_preference: language_preference });
    } catch (error) {
        res.status(500).json({ message: req.__('serverError'), error: error.message });
    }
};


module.exports = {
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    uploadProfileImage, // Export the new function
    updateUserLanguage // Export the new function
};
