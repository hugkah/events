const upload = require('../middleware/uploadMiddleware'); // Import upload middleware
const express = require('express');
const router = express.Router();
const {
    getAllUsers,
    getUserById,
    updateUser,
    deleteUser,
    uploadProfileImage, // Import uploadProfileImage
    updateUserLanguage // Import the new function
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

// Toutes les routes ici sont protégées
router.use(protect);

router.route('/')
    .get(getAllUsers); // Potentiellement à réserver aux admins dans le futur

router.route('/:id')
    .get(getUserById)
    .put(updateUser)
    .delete(deleteUser);

// Nouvelle route pour l'upload d'image de profil
router.route('/:id/upload_photo')
    .post(upload.single('photo'), uploadProfileImage); // 'photo' est le nom du champ de fichier dans le FormData

// Nouvelle route pour la mise à jour de la préférence linguistique
router.route('/:id/language')
    .put(updateUserLanguage);

module.exports = router;
