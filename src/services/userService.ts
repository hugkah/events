import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_BASE_URL } from './eventService'; // Reuse API_BASE_URL from eventService

const USER_API_URL = `${API_BASE_URL}/api/users`;

// Création d'une instance axios pour les requêtes authentifiées
const api = axios.create({
  baseURL: USER_API_URL,
  timeout: 60000, // Augmenter le timeout pour l'upload d'images
});

// Intercepteur pour ajouter le token JWT à chaque requête
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --- Gestion des erreurs ---
const handleApiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {



    if (error.response) {
      const resp = error.response;
      const serverMsg =
        resp.data && (resp.data.message || resp.data.error || JSON.stringify(resp.data));
      return serverMsg || `Erreur du serveur (statut ${resp.status})`;
    } else if (error.request) {
      return 'Erreur de réseau. Impossible de contacter le serveur.';
    }
  }

    return 'Une erreur inattendue est survenue.';
};

// --- Fonctions du Service ---
/**
 * Récupérer le profil d'un utilisateur par son ID
 */
const getUserProfile = async (userId: string) => {
  const token = await AsyncStorage.getItem('userToken');
  if (!token) throw new Error('Aucun token trouvé. Veuillez vous reconnecter.');

  try {
    const response = await api.get(`/${userId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Mettre à jour le profil d'un utilisateur
 */
const updateUserProfile = async (userId: string, userData: any) => {
  const token = await AsyncStorage.getItem('userToken');
  if (!token) throw new Error('Aucun token trouvé. Veuillez vous reconnecter.');

  console.log('--- updateUserProfile ---');
  console.log('Updating user ID:', userId);
  console.log('Sending userData:', JSON.stringify(userData, null, 2));

  try {
    const response = await api.put(`/${userId}`, userData);
    console.log('updateUserProfile: API Response:', response.data);
    return response.data;
  } catch (error) {
    console.error('updateUserProfile: API Error:', error);
    throw new Error(handleApiError(error));
  }
};

/**
 * Uploader une image de profil pour un utilisateur
 */
const uploadProfileImage = async (userId: string, imageData: FormData) => {
  const token = await AsyncStorage.getItem('userToken');
  if (!token) throw new Error('Aucun token trouvé. Veuillez vous reconnecter.');

  try {
    const response = await api.post(`/${userId}/upload_photo`, imageData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

const getAllUsers = async (search: string = '') => {
    try {
        const response = await api.get('/', { params: { search } });
        return response.data;
    } catch (error) {
        throw new Error(handleApiError(error));
    }
};

/**
 * Supprimer un compte utilisateur
 */
const deleteAccount = async (userId: string) => {
  const token = await AsyncStorage.getItem('userToken');
  if (!token) throw new Error('Aucun token trouvé. Veuillez vous reconnecter.');

  try {
    const response = await api.delete(`/${userId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

const userService = {
  getUserProfile,
  updateUserProfile,
  uploadProfileImage,
  getAllUsers,
  deleteAccount,
};

export default userService;
