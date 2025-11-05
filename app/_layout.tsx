import React, { useState, useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SheetProvider } from 'react-native-actions-sheet';

import { auth } from '../src/utils/mockFirebase';
import { ThemeProvider } from '../src/context/ThemeContext';

export default function RootLayout() {
  const [user, setUser] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUser(user as any);
      setLoaded(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!loaded) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (user && !inAuthGroup) {
        router.replace('/(drawer)/home');
    } else if (!user && inAuthGroup) {
        // do nothing, already in auth group
    } else if (!user) {
        router.replace('/(auth)/login');
    }

  }, [user, segments, loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <ThemeProvider>
      <SheetProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </SheetProvider>
    </ThemeProvider>
  );
}
