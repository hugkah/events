import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { jwtDecode } from 'jwt-decode'; // ✅ Import correct pour jwt-decode v4+
import Constants from 'expo-constants';


// !! IMPORTANT !!
// Remplacez cette URL par l'adresse IP de votre ordinateur sur le réseau local.
const API_URL = `${Constants.expoConfig.extra.EXPO_PUBLIC_API_URL}/api/auth`;

// Création d'une instance axios pour les requêtes authentifiées du service auth
const authApi = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

// Intercepteur pour ajouter le token JWT à chaque requête pour authApi
authApi.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Gère les erreurs Axios de manière détaillée.
 */
const handleApiError = (error: unknown): Error => {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      const message = error.response.data.message || `Erreur du serveur (statut ${error.response.status})`;
      const customError = new Error(message) as Error & { status?: number; data?: any };
      customError.status = error.response.status;
      customError.data = error.response.data; // Passer les données complètes
      return customError;
    } else if (error.request) {
      return new Error('Erreur de réseau. Impossible de contacter le serveur.');
    }
  }
  return new Error('Une erreur inattendue est survenue.');
};

/**
 * Inscription d'un nouvel utilisateur
 */
export const register = async (userData: any) => {
  try {
    const response = await axios.post(`${API_URL}/register`, userData);
    if (response.data && response.data.token) {
      await AsyncStorage.setItem('userToken', response.data.token);
    }
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

/**
 * Connexion d'un utilisateur
 */
export const login = async (userData: any) => {
  try {
    const response = await axios.post(`${API_URL}/login`, userData);
    // The backend sends { token: '...', user: { id: ..., display_name: ..., email: ... } }
    if (response.data && response.data.token && response.data.user) {
      await AsyncStorage.setItem('userToken', response.data.token);
      await AsyncStorage.setItem('user', JSON.stringify(response.data.user)); // Store user object

    }
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response) {
      console.error("Erreur de connexion:", error.response.data);
      console.error("Statut de l'erreur:", error.response.status);
    } else {
      console.error("Erreur de connexion:", (error as Error).message);
    }
    throw handleApiError(error);
  }
};

/**
 * Déconnexion
 */
export const logout = async () => {
  await AsyncStorage.removeItem('userToken');
  await AsyncStorage.removeItem('user'); // Also remove user data

};

/**
 * Récupérer l'utilisateur connecté
 */
export const getMe = async () => {
  const token = await AsyncStorage.getItem('userToken');
  if (!token) {

    throw new Error('Aucun token trouvé.');
  }

  try {
    const response = await authApi.get('/me');
    return response.data;
  } catch (error) {

    throw handleApiError(error);
  }
};

interface DecodedToken {
  id: string; // ID utilisateur
  exp: number; // Timestamp d'expiration du token
}

/**
 * Récupérer l'ID utilisateur via JWT
 */
export const getUserId = async (): Promise<string | null> => {
  const token = await AsyncStorage.getItem('userToken');
  if (!token) {

    return null;
  }

  try {
    const decoded: DecodedToken = jwtDecode(token); // ✅ Correct avec v4+

    return decoded.id;
  } catch (error) {

    return null;
  }
};

/**
 * Vérifie si l'utilisateur est authentifié et si le token n'est pas expiré.
 */
export const isAuthenticated = async (): Promise<boolean> => {
  const token = await AsyncStorage.getItem('userToken');
  if (!token) {

    return false;
  }

  try {
    const decoded: DecodedToken = jwtDecode(token);

    // Vérifier si le token est expiré
    if (decoded.exp * 1000 < Date.now()) { // exp est en secondes, Date.now() est en millisecondes

      await AsyncStorage.removeItem('userToken'); // Nettoyer le token expiré
      return false;
    }

    return true;
  } catch (error) {

    return false;
  }
};

/**
 * Changer le mot de passe
 */
export const changePassword = async (userId: string, currentPassword: string, newPassword: string) => {
  try {
    const response = await authApi.put(`/change_password/${userId}`, {
      currentPassword,
      newPassword,
    });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

/**
 * Demander la réinitialisation du mot de passe (envoi d'un code)
 */
export const requestPasswordReset = async (email: string) => {
  try {
    const response = await axios.post(`${API_URL}/request-password-reset`, { email });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

/**
 * Vérifier le code de réinitialisation du mot de passe
 */
export const verifyPasswordResetCode = async (email: string, code: string) => {
  try {
    const response = await axios.post(`${API_URL}/verify-password-reset-code`, { email, code });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};

/**
 * Réinitialiser le mot de passe
 */
export const resetPassword = async (email: string, code: string, newPassword: string) => {
  try {
    const response = await axios.post(`${API_URL}/reset-password`, { email, code, newPassword });
    return response.data;
  } catch (error) {
    throw handleApiError(error);
  }
};