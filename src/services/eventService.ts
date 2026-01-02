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
export const API_BASE_URL = PUBLIC_API || (Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000');
const API_URL = `${API_BASE_URL}/api/events`;

// Création d'une instance axios pour les requêtes authentifiées
const api = axios.create({
  baseURL: API_URL,
  timeout: 10000,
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

const handleApiError = (error: unknown): any => {
  console.log('--- handleApiError ---');
  if (axios.isAxiosError(error)) {
    console.log('Axios error:', error.message);
    if (error.response) {
      console.log('Error Response:', error.response.data);
      console.log('Error Status:', error.response.status);
      return error;
    } else if (error.request) {
      console.log('Error Request:', 'No response received. The request was made but no response was received.');
      console.log('Request Config:', error.config);
      showToast('error', 'Erreur de réseau', 'Impossible de contacter le serveur.');
      return new Error('Erreur de réseau. Impossible de contacter le serveur.');
    }
  } else {
    console.log('Non-Axios error:', error);
  }
  return new Error('Une erreur inattendue est survenue.');
};

// ... (authorizeUser and other service functions)
const authorizeUser = async (eventId: string, userId: string) => {
    try {
        const response = await api.post(`/${eventId}/authorize`, { userId });
        return response.data;
    } catch (error) {
        throw handleApiError(error); // Directly throw the result of handleApiError
    }
};

const deauthorizeUser = async (eventId: string, userId: string) => {
    try {
        const response = await api.post(`/${eventId}/deauthorize`, { userId });
        return response.data;
    } catch (error) {
        throw handleApiError(error);
    }
};


const getMyEvents = async (filters: { status?: 'upcoming' | 'past' } = {}) => {
  try {
    const params = new URLSearchParams();
    if (filters.status) {
      params.append('status', filters.status);
    }
    const queryString = params.toString();
    const url = queryString ? `/my?${queryString}` : '/my';
    const response = await api.get(url);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

const getScannableEvents = async (filters: { status?: 'upcoming' | 'past' } = {}) => {
    try {
        const params = new URLSearchParams();
        if (filters.status) {
            params.append('status', filters.status);
        }
        const queryString = params.toString();
        const url = queryString ? `/scannable?${queryString}` : '/scannable';
        const response = await api.get(url);
        return response.data;
    } catch (error) {
        throw handleApiError(error);
    }
};

const addFavorite = async (eventId: number | string) => {
  try {
    const response = await api.post(`${API_BASE_URL}/api/favorites`, { event_id: eventId });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

const removeFavorite = async (eventId: number | string) => {
  try {
    const response = await api.delete(`${API_BASE_URL}/api/favorites/${eventId}`);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

const getEventStatistics = async (eventId: string) => {
  try {
    const response = await api.get(`/${eventId}/statistics`);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

const getFavoriteEvents = async () => {
  try {
    const response = await api.get(`${API_BASE_URL}/api/favorites`);
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

const eventService = {
  getEvents: async (filters: { 
    organizerId?: string; 
    keyword?: string; 
    category?: string; 
    datePreset?: string; 
    startDate?: string; 
    endDate?: string; 
    location?: string; 
    minPrice?: number; 
    maxPrice?: number;
    status?: string;
  } = {}) => {
    try {
      const params = new URLSearchParams();
      if (filters.organizerId) {
        params.append('organizer_id', filters.organizerId);
      }
      if (filters.keyword) {
        params.append('keyword', filters.keyword);
      }
      if (filters.category) {
        params.append('category', filters.category);
      }
      if (filters.datePreset) {
        params.append('datePreset', filters.datePreset);
      }
      if (filters.startDate) {
        params.append('startDate', filters.startDate);
      }
      if (filters.endDate) {
        params.append('endDate', filters.endDate);
      }
      if (filters.location) {
        params.append('location', filters.location);
      }
      if (filters.minPrice !== undefined) {
        params.append('minPrice', String(filters.minPrice));
      }
      if (filters.maxPrice !== undefined) {
        params.append('maxPrice', String(filters.maxPrice));
      }
      if (filters.status) {
        params.append('status', filters.status);
      }
      
      const queryString = params.toString();
      const url = queryString ? `?${queryString}` : '';
  
      const response = await api.get(url);
      
      if (!queryString) {
        await AsyncStorage.setItem('cached_events', JSON.stringify(response.data));
      }
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
  getEventById: async (eventId: number | string) => {
    try {
      const response = await axios.get(`${API_URL}/${eventId}`);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
  createEvent: async (eventData: any, imageUri: string | null) => {
    try {
      if (imageUri) {
        const formData = new FormData();
        Object.keys(eventData).forEach(key => {
          if (key === 'ticketCategories' || key === 'payment_methods' || key === 'payment_details') {
            formData.append(key, JSON.stringify(eventData[key]));
          } else {
            formData.append(key, eventData[key]);
          }
        });
        const filename = imageUri.split('/').pop()!;
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image`;
        formData.append('image', { uri: imageUri, name: filename, type } as any);
        
        console.log('CREATE EVENT - Request URL:', `${API_URL}`);
        console.log('CREATE EVENT - Headers:', { 'Content-Type': 'multipart/form-data' });
        console.log('CREATE EVENT - FormData:', formData); // FormData cannot be stringified directly for full content
        const response = await api.post('', formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      } else {
        console.log('CREATE EVENT - Request URL:', `${API_URL}`);
        console.log('CREATE EVENT - Headers:', { 'Content-Type': 'application/json' });
        console.log('CREATE EVENT - EventData (JSON):', JSON.stringify(eventData, null, 2));
        const response = await api.post('', eventData, {
          headers: {
            'Content-Type': 'application/json',
          },
        });
        return response.data;
      }
    } catch (error) {
      throw handleApiError(error);
    }
  },
  updateEvent: async (eventId: number | string, eventData: any, imageUri: string | null) => {
    try {
      if (imageUri) {
        const formData = new FormData();
        Object.keys(eventData).forEach(key => {
          if (key === 'ticketCategories' || key === 'payment_methods' || key === 'payment_details') {
            formData.append(key, JSON.stringify(eventData[key]));
          } else {
            formData.append(key, eventData[key]);
          }
        });
        const filename = imageUri.split('/').pop()!;
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image`;
        formData.append('image', { uri: imageUri, name: filename, type } as any);
        
        console.log('UPDATE EVENT - Request URL:', `${API_URL}/${eventId}`);
        console.log('UPDATE EVENT - Headers:', { 'Content-Type': 'multipart/form-data' });
        console.log('UPDATE EVENT - FormData:', formData); // FormData cannot be stringified directly for full content
        const response = await api.put(`/${eventId}`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });
        return response.data;
      } else {
        console.log('UPDATE EVENT - Request URL:', `${API_URL}/${eventId}`);
        console.log('UPDATE EVENT - Headers:', { 'Content-Type': 'application/json' });
        console.log('UPDATE EVENT - EventData (JSON):', JSON.stringify(eventData, null, 2));
        const response = await api.put(`/${eventId}`, eventData, {
          headers: {
            'Content-Type': 'application/json',
          },
        });
        return response.data;
      }
    } catch (error) {
      throw handleApiError(error);
    }
  },
  deleteEvent: async (eventId: number | string) => {
    try {
      const response = await api.delete(`/${eventId}`);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
  getMyEvents,
  authorizeUser,
  deauthorizeUser,
  getScannableEvents,
  addFavorite,
  removeFavorite,
  getEventStatistics,
  getFavoriteEvents, // Add the new function to the exported object
};

export default eventService;