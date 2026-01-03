import { useState, useEffect } from 'react';
import * as authService from '../services/authService';
import userService from '../services/userService';
import Constants from 'expo-constants';

interface UserProfile {
  id: string;
  display_name: string;
  email: string;
  photo_url: string | null;
  created_at: string;
  firstName?: string;
  lastName?: string;
}

export const useUserProfile = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async () => {
    console.log('useUserProfile: Starting loadProfile, setting loading to true.');
    try {
      setLoading(true);
      const userId = await authService.getUserId();
      if (!userId) {
        setUser(null);
        console.log('useUserProfile: No user ID found, setting user to null.');
        return;
      }
      console.log('useUserProfile: User ID found, fetching profile for:', userId);
      const profile = await userService.getUserProfile(userId);
      console.log('useUserProfile: Profile fetched:', profile);
      
      const rawDisplayName = profile.display_name || profile.displayName || profile.name || '';
      let first = profile.first_name || profile.firstName || '';
      let last = profile.last_name || profile.lastName || '';

      if (!first && !last && rawDisplayName) {
          const parsed = parseFullName(rawDisplayName);
          first = parsed.firstName;
          last = parsed.lastName;
      }

      let absolutePhotoUrl = null;
      if (profile.photo_url || profile.photoURL) {
        const relativePath = profile.photo_url || profile.photoURL;
        console.log('useUserProfile: Raw photo_url from backend:', relativePath);
        console.log('useUserProfile: Constants.expoConfig.extra.EXPO_PUBLIC_API_URL:', Constants.expoConfig.extra.EXPO_PUBLIC_API_URL);

        // Check if it's already an absolute URL (e.g., from ui-avatars.com)
        if (relativePath.startsWith('http')) {
          absolutePhotoUrl = relativePath;
          console.log('useUserProfile: Photo URL is already absolute:', absolutePhotoUrl);
        } else {
          // Prepend EXPO_PUBLIC_API_URL for relative paths
          const apiUrl = Constants.expoConfig.extra.EXPO_PUBLIC_API_URL || '';
          console.log('useUserProfile: API URL after replace:', apiUrl.replace(/\/$/, ''));
          absolutePhotoUrl = `${apiUrl.replace(/\/$/, '')}${relativePath}`;
          console.log('useUserProfile: Constructed absolute photo URL:', absolutePhotoUrl);
        }
      }

      const userData: UserProfile = {
        id: profile.id || userId,
        email: profile.email || '',
        photo_url: absolutePhotoUrl,
        firstName: first,
        lastName: last,
        created_at: profile.created_at || profile.createdAt || null,
        display_name: rawDisplayName
      };
      setUser(userData);
      console.log('useUserProfile: User data set.');
    } catch (error: any) {
      console.error('useUserProfile: Error fetching user data:', error);
      setUser(null);
    } finally {
      console.log('useUserProfile: Finished loadProfile, setting loading to false.');
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  return { user, loading, refreshProfile: loadProfile };
};

export const parseFullName = (fullName: string) => {
    const parts = fullName.trim().split(' ');
    if (parts.length === 1) {
      return { firstName: parts[0], lastName: '' };
    } else if (parts.length > 1) {
      const firstName = parts.slice(0, -1).join(' ');
      const lastName = parts[parts.length - 1];
      return { firstName, lastName };
    }
    return { firstName: '', lastName: '' };
};
