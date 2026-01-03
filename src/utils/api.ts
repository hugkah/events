import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from './mockFirebase'; // Assuming mockFirebase is where auth is exported
import Constants from 'expo-constants';

const API_BASE_URL = `${Constants.expoConfig.extra.EXPO_PUBLIC_API_URL}/api` || 'http://localhost:5000/api';

export const authenticatedRequest = async (method: string, path: string, data?: any) => {
    const token = await AsyncStorage.getItem('userToken'); // Assuming token is stored here
    const userId = auth.currentUser?.uid; // Assuming Firebase auth is used for user ID

    if (!token && path !== '/auth/register' && path !== '/auth/login') { // Allow register/login without token
        throw new Error('No authentication token found.');
    }

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
        method: method,
        headers: headers,
    };

    if (data) {
        config.body = JSON.stringify(data);
    }

    const response = await fetch(`${API_BASE_URL}${path}`, config);

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Something went wrong with the API request');
    }

    return response.json();
};

// Helper for PUT request specifically for user language
export const updateUserLanguagePreference = async (userId: string, language: string) => {
    return authenticatedRequest('PUT', `/users/${userId}/language`, { language_preference: language });
};
