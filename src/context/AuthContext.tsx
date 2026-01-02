import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { login, logout, isAuthenticated, getUserId } from '../services/authService';
import notificationService from '../services/notificationService'; // Import notification service
import userService from '../services/userService';
import { parseFullName } from '../hooks/useUserProfile'; // Import parseFullName from the hook file

import Constants from 'expo-constants'; // Import Constants for projectId
import * as Device from 'expo-device'; // Import Device for checking device type
import * as Notifications from 'expo-notifications'; // Import Notifications
import { Platform } from 'react-native'; // Import Platform

// Configure les gestionnaires de notifications en arrière-plan
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      console.log('Failed to get push token for push notification!');
      return;
    }
    try {
        const projectId = Constants.expoConfig?.extra?.eas?.projectId;
        if (!projectId) {
            console.error('projectId is not defined in app.json. Push notifications might not work.');
            return;
        }
        console.log('Using projectId for push notifications:', projectId);
        token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    } catch (e) {
        console.error('Error getting push token. Make sure projectId is set in app.json and you are running on a real device.', e);
        return;
    }
  } else {
    console.log('Must use physical device for Push Notifications');
  }

  return token;
}

// Define the shape of the user profile
interface UserProfile {
  id: string;
  email: string;
  photoURL: string | null;
  created_at: string;
  firstName?: string;
  lastName?: string;
}

// Define the shape of the context data
interface AuthContextType {
  isSignedIn: boolean;
  user: UserProfile | null;
  signIn: (credentials: any) => Promise<void>;
  signOut: () => Promise<void>;
  isLoading: boolean;
  refreshUserProfile: () => Promise<void>;
}

// Create the context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider component
interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);

  const refreshUserProfile = async () => {
    try {
      const userId = await getUserId();
      if (userId) {
        const fetchedRawUser = await userService.getUserProfile(userId);

        const rawDisplayName = fetchedRawUser.display_name || fetchedRawUser.displayName || fetchedRawUser.name || '';
        let first = fetchedRawUser.first_name || fetchedRawUser.firstName || '';
        let last = fetchedRawUser.last_name || fetchedRawUser.lastName || '';

        if (!first && !last && rawDisplayName) {
            const parsed = parseFullName(rawDisplayName);
            first = parsed.firstName;
            last = parsed.lastName;
        }

        const transformedUser: UserProfile = {
          id: fetchedRawUser.id || userId,
          email: fetchedRawUser.email || '',
          photoURL: fetchedRawUser.photo_url || fetchedRawUser.photoURL || null,
          created_at: fetchedRawUser.created_at,
          firstName: first,
          lastName: last,
        };
        setUser(transformedUser);
      } else {
        setUser(null);
      }
          } catch (error) {
            console.error('AuthContext: Error in refreshUserProfile', error);
            setUser(null);    }
  };

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const authenticated = await isAuthenticated();
        setIsSignedIn(authenticated);
        if (authenticated) {
          await refreshUserProfile();
          const pushToken = await registerForPushNotificationsAsync();
          if (pushToken) {
            await notificationService.registerPushToken(pushToken);
          }
        } else {
          setUser(null);
        }
      } catch (error) {
        setIsSignedIn(false);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  const signIn = async (credentials: any) => {
    await login(credentials);
    setIsSignedIn(true);
    await refreshUserProfile();
    const pushToken = await registerForPushNotificationsAsync();
    if (pushToken) {
      await notificationService.registerPushToken(pushToken);
    }
  };

  const signOut = async () => {
    await logout();
    setIsSignedIn(false);
    setUser(null);
  };

  const value = {
    isSignedIn,
    user,
    signIn,
    signOut,
    isLoading,
    refreshUserProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
