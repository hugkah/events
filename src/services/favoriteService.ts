import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// --- Configuration de base ---

const API_URL = `${Constants.expoConfig.extra.EXPO_PUBLIC_API_URL}/api/favorites`; // Remplacez par votre URL

const api = axios.create({
  baseURL: API_URL,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, error => {
  return Promise.reject(error);
});


// --- Gestion des erreurs ---

const handleApiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return error.response.data.message || `Erreur du serveur (statut ${error.response.status})`;
    } else if (error.request) {
      return 'Erreur de réseau. Impossible de contacter le serveur.';
    }
  }
  return 'Une erreur inattendue est survenue.';
};


// --- Fonctions du Service ---

/**
 * Récupérer les événements favoris de l'utilisateur connecté.
 */
const getMyFavorites = async () => {
  try {
    const response = await api.get('/');
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Ajouter un événement aux favoris.
 * @param eventId L'ID de l'événement à ajouter
 */
const addFavorite = async (eventId: number | string) => {
  try {
    const response = await api.post('/', { event_id: eventId });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Retirer un événement des favoris.
 * @param eventId L'ID de l'événement à retirer
 */
const removeFavorite = async (eventId: number | string) => {
  try {
    const response = await api.delete(`/${eventId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};


const favoriteService = {
  getMyFavorites,
  addFavorite,
  removeFavorite,
};

export default favoriteService;
