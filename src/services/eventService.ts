import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Platform } from 'react-native';
import { showToast } from '../utils/toast'; // Import showToast

// --- Configuration de base ---

// !! IMPORTANT !!
// Utilisez la même URL publique (ngrok ou IP locale) que dans authService.ts
// Provide a sensible fallback and warn if env var is missing — otherwise axios requests
// can silently point to an invalid base URL and produce 404 errors.
const PUBLIC_API = process.env.EXPO_PUBLIC_API_URL;
if (!PUBLIC_API) {
  // For emulators, you might want to use 10.0.2.2 (Android) or localhost on web
  const fallbackHost = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
  console.warn(`EXPO_PUBLIC_API_URL is not set. Falling back to ${fallbackHost}`);
}
export const API_BASE_URL = PUBLIC_API || (Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000');
const API_URL = `${API_BASE_URL}/api/events`;

// Création d'une instance axios pour les requêtes authentifiées
const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

// Intercepteur pour ajouter le token JWT à chaque requête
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
    console.error('API error details:', {
      message: error.message,
      url: error.config?.url,
      method: error.config?.method,
      data: error.config?.data,
      responseStatus: error.response?.status,
      responseData: error.response?.data,
    });

    if (error.response) {
      // Erreur venant du serveur (4xx, 5xx)
      const resp = error.response;
      const serverMsg = resp.data && (resp.data.message || resp.data.error || JSON.stringify(resp.data));
      return serverMsg || `Erreur du serveur (statut ${resp.status})`;
    } else if (error.request) {
      // Erreur réseau (serveur injoignable)
      showToast('error', 'Erreur de réseau', 'Impossible de contacter le serveur.');
      return 'Erreur de réseau. Impossible de contacter le serveur.'; // Still return the string for consistency in catch blocks
    }
  }
  console.error('Non-Axios error in API call', error);
  return 'Une erreur inattendue est survenue.';
};


// --- Fonctions du Service ---

/**
 * Récupérer tous les événements.
 * Route publique.
 */
const getEvents = async (organizerId?: string) => {
  try {
    let url = API_URL;
    if (organizerId) {
      url = `${API_URL}?organizer_id=${organizerId}`;
    }
    // On utilise axios directement car la route est publique
    const response = await axios.get(url);
    // Cache the data
    await AsyncStorage.setItem('cached_events', JSON.stringify(response.data));
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Récupérer un événement par son ID.
 * Route publique.
 * @param eventId L'ID de l'événement
 */
const getEventById = async (eventId: number | string) => {
  try {
    const response = await axios.get(`${API_URL}/${eventId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Créer un nouvel événement.
 * Route protégée.
 * @param eventData Les données du nouvel événement
 */
const createEvent = async (eventData: FormData) => {
  try {
    const response = await api.post('', eventData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Mettre à jour un événement.
 * Route protégée, vérifie côté backend si l'utilisateur est l'organisateur.
 * @param eventId L'ID de l'événement à mettre à jour
 * @param eventData Les nouvelles données de l'événement
 */
const updateEvent = async (eventId: number | string, eventData: FormData) => {
  try {
    const response = await api.put(`/${eventId}`, eventData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Supprimer un événement.
 * Route protégée, vérifie côté backend si l'utilisateur est l'organisateur.
 * @param eventId L'ID de l'événement à supprimer
 */
const deleteEvent = async (eventId: number | string) => {
  try {
    const response = await api.delete(`/${eventId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};


const authorizeUser = async (eventId: string, userId: string) => {
    try {
        const response = await api.post(`/${eventId}/authorize`, { userId });
        return response.data;
    } catch (error) {
        throw new Error(handleApiError(error));
    }
};

const deauthorizeUser = async (eventId: string, userId: string) => {
    try {
        const response = await api.post(`/${eventId}/deauthorize`, { userId });
        return response.data;
    } catch (error) {
        throw new Error(handleApiError(error));
    }
};


const getMyEvents = async () => {
  try {
    const response = await api.get('/my'); // Use the 'api' instance for authenticated request
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

const getScannableEvents = async () => {
    try {
        const response = await api.get('/scannable');
        return response.data;
    } catch (error) {
        throw new Error(handleApiError(error));
    }
};

const eventService = {
  getEvents,
  getEventById,
  createEvent,
  updateEvent,
  deleteEvent,
  getMyEvents,
  authorizeUser,
  deauthorizeUser,
  getScannableEvents,
};

export default eventService;
