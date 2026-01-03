import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

// --- Configuration de base ---

const API_URL = `${Constants.expoConfig.extra.EXPO_PUBLIC_API_URL}/api/scanners`; // Remplacez par votre URL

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
 * Récupérer la liste des utilisateurs autorisés à scanner pour un événement.
 * Nécessite d'être l'organisateur de l'événement.
 * @param eventId L'ID de l'événement
 */
const getEventScanners = async (eventId: number | string) => {
  try {
    const response = await api.get(`/${eventId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Ajouter une autorisation de scan à un utilisateur pour un événement.
 * Nécessite d'être l'organisateur.
 * @param eventId L'ID de l'événement
 * @param scannerUserId L'ID de l'utilisateur à autoriser
 */
const addScanner = async (eventId: number | string, scannerUserId: number | string) => {
  try {
    const response = await api.post('/', { event_id: eventId, scanner_user_id: scannerUserId });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Retirer une autorisation de scan à un utilisateur pour un événement.
 * Nécessite d'être l'organisateur.
 * @param eventId L'ID de l'événement
 * @param scannerUserId L'ID de l'utilisateur à qui retirer l'accès
 */
const removeScanner = async (eventId: number | string, scannerUserId: number | string) => {
  try {
    // Le backend attend les IDs dans le corps de la requête DELETE
    const response = await api.delete('/', {
      data: { event_id: eventId, scanner_user_id: scannerUserId }
    });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};


const scannerService = {
  getEventScanners,
  addScanner,
  removeScanner,
};

export default scannerService;
