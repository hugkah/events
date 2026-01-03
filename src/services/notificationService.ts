import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const API_URL = `${Constants.expoConfig.extra.EXPO_PUBLIC_API_URL}/api/notifications`;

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

const registerPushToken = async (token: string) => {
  try {
    const response = await api.post('/register-push-token', { token });
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

const getMyNotifications = async () => {

  try {

    const response = await api.get('/my');

    return response.data;

  } catch (error) {

    throw new Error(handleApiError(error));

  }

};



const deleteNotification = async (notificationId: number) => {
  try {
    const response = await api.delete(`/my/${notificationId}`);
    return response.data;
  } catch (error) {
    throw new Error(handleApiError(error));
  }
};

const notificationService = {
  registerPushToken,
  getMyNotifications,
  deleteNotification,
};



export default notificationService;
