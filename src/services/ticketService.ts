import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import Constants from 'expo-constants';

// --- Configuration de base ---

// !! IMPORTANT !!
// Utilisez la même URL publique (ngrok ou IP locale) que dans les autres services
const API_URL = `${Constants.expoConfig.extra.EXPO_PUBLIC_API_URL}/api/tickets`; // Remplacez par votre URL

// Création d'une instance axios pour les requêtes authentifiées
const api = axios.create({
  baseURL: API_URL,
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
 * Créer un nouveau billet (simule un achat).
 * Route protégée.
 * @param ticketData - { event_id, ticket_type }
 */
const createTicket = async (ticketData: { event_id: number, ticket_type: string }) => {
  try {
    const response = await api.post('/', ticketData);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Récupérer les billets de l'utilisateur actuellement connecté.
 * Route protégée.
 */
interface GetMyTicketsOptions {
  status?: 'upcoming' | 'past' | 'all';
}

const getMyTickets = async (options?: GetMyTicketsOptions) => {
  try {
    const params: { status?: string } = {};
    if (options?.status) {
      params.status = options.status;
    }
    const response = await api.get('/mytickets', { params });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Récupérer un billet spécifique par son ID.
 * Route protégée. Le backend vérifiera si l'utilisateur est le propriétaire.
 * @param ticketId L'ID du billet
 */
const getTicketById = async (ticketId: number | string) => {
  try {
    const response = await api.get(`/${ticketId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Supprimer un billet.
 * Route protégée. Le backend vérifiera si l'utilisateur est le propriétaire.
 * @param ticketId L'ID du billet à supprimer
 */
const deleteTicket = async (ticketId: number | string) => {
  try {
    const response = await api.delete(`/${ticketId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

/**
 * Partager un billet avec un autre utilisateur.
 * Route protégée. Le backend transférera la propriété.
 * @param ticketId L'ID du billet à partager
 * @param recipientUserId L'ID de l'utilisateur destinataire
 */
const shareTicket = async (ticketId: string, recipientUserId: string) => {
  try {
    const response = await api.post(`/${ticketId}/share`, { recipientUserId });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};


/**
 * Valider un billet scanné.
 * Route protégée (scanner autorisé ou organisateur).
 * @param qr_code Le code QR scanné
 * @param eventId L'ID de l'événement
 */
const validateTicket = async (data: { qr_code: string, eventId: string, scanType: 'entry' | 'exit' }) => {
  try {
    const response = await api.post('/validate', data);
    return response.data;
  } catch (error) {
    // Le backend renvoie des messages spécifiques en cas d'erreur de validation
    // Ces messages sont déjà dans error.response.data.message
    if (axios.isAxiosError(error) && error.response && error.response.data) {
        // Here, we check if the backend sent a specific 'status' to propagate it
        if (error.response.data.status) {
            // Re-throw with the backend's status, or just the message if status isn't critical for the frontend
            throw new Error(error.response.data.message);
        }
        throw new Error(error.response.data.message || 'Erreur inconnue lors de la validation du billet.');
    }
    throw new Error(handleApiError(error));
  }
};


const ticketService = {
  createTicket,
  getMyTickets,
  getTicketById,
  deleteTicket,
  shareTicket, // Export the new function
  validateTicket // Export the new validateTicket function
};

export default ticketService;