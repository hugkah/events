import { Icon } from '@rneui/base'; // Added Icon
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useContext, useEffect, useRef } from 'react'; // Added useContext
import { SheetProvider } from 'react-native-actions-sheet';
import Toast, { BaseToast, ErrorToast, InfoToast, SuccessToast } from 'react-native-toast-message'; // Imported specific toast components
import { BootstrapColors } from '../src/constant/couleur'; // Added BootstrapColors
import { darkTheme, lightTheme } from '../src/constant/theme'; // Added themes
import { ThemeContext } from '../src/context/ThemeContext'; // Added ThemeContext
import '../src/MySheet/MySheet';

import '../src/i18n';
import i18n from '../src/i18n'; // Import i18n instance

import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { ThemeProvider } from '../src/context/ThemeContext';

// Custom Toast Components
const CustomBaseToast = (props: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  return (
    <BaseToast
      {...props}
      style={{ borderLeftColor: BootstrapColors.primary, backgroundColor: currentTheme.cardBackground }}
      contentContainerStyle={{ paddingHorizontal: 15, backgroundColor: currentTheme.cardBackground }}
      text1Style={{
        fontSize: 15,
        fontWeight: 'bold',
        color: currentTheme.textColor
      }}
      text2Style={{
        fontSize: 13,
        color: currentTheme.textColor
      }}
    />
  );
};

const CustomSuccessToast = (props: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  return (
    <SuccessToast
      {...props}
      style={{ borderLeftColor: BootstrapColors.success, backgroundColor: currentTheme.cardBackground }}
      contentContainerStyle={{ paddingHorizontal: 15, backgroundColor: currentTheme.cardBackground }}
      text1Style={{
        fontSize: 15,
        fontWeight: 'bold',
        color: currentTheme.textColor
      }}
      text2Style={{
        fontSize: 13,
        color: currentTheme.textColor
      }}
      renderLeadingIcon={() => (
        <Icon name="check-circle" type="material" color={BootstrapColors.success} size={24} style={{ marginRight: 10, marginLeft: 5 }} />
      )}
    />
  );
};

const CustomErrorToast = (props: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  return (
    <ErrorToast
      {...props}
      style={{ borderLeftColor: BootstrapColors.danger, backgroundColor: currentTheme.cardBackground }}
      contentContainerStyle={{ paddingHorizontal: 15, backgroundColor: currentTheme.cardBackground }}
      text1Style={{
        fontSize: 15,
        fontWeight: 'bold',
        color: currentTheme.textColor
      }}
      text2Style={{
        fontSize: 13,
        color: currentTheme.textColor
      }}
      renderLeadingIcon={() => (
        <Icon name="error" type="material" color={BootstrapColors.danger} size={24} style={{ marginRight: 10, marginLeft: 5 }} />
      )}
    />
  );
};

const CustomInfoToast = (props: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  return (
    <InfoToast
      {...props}
      style={{ borderLeftColor: BootstrapColors.info, backgroundColor: currentTheme.cardBackground }}
      contentContainerStyle={{ paddingHorizontal: 15, backgroundColor: currentTheme.cardBackground }}
      text1Style={{
        fontSize: 15,
        fontWeight: 'bold',
        color: currentTheme.textColor
      }}
      text2Style={{
        fontSize: 13,
        color: currentTheme.textColor
      }}
      renderLeadingIcon={() => (
        <Icon name="info" type="material" color={BootstrapColors.info} size={24} style={{ marginRight: 10, marginLeft: 5 }} />
      )}
    />
  );
};


const toastConfig = {
  success: CustomSuccessToast,
  error: CustomErrorToast,
  info: CustomInfoToast,
  // Add other custom types if needed
  // base: CustomBaseToast, // You can also customize the base toast
};

const InnerLayout = () => {
  const { isSignedIn, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    console.log('Current i18n language:', i18n.language);
  }, []);

  // --- Notification Listeners ---
  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  useEffect(() => {
    // Listener pour les notifications reçues quand l'app est au premier plan
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log('Notification reçue (foreground):', notification);
      // Vous pouvez mettre à jour l'état de l'app ici, par exemple un badge de notification
    });

    // Listener pour quand un utilisateur interagit avec la notification (clic)
    // Se déclenche si l'app est au premier plan, en arrière-plan, ou fermée.
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('Interaction avec la notification (clic):', response);
      const data = response.notification.request.content.data;
      console.log('Notification data.screen received:', data.screen); // Add this line
      // Ex: Naviguer vers un écran spécifique en utilisant le routeur Expo
      if (data && data.screen) {
         // Construct navigation object with pathname and params
         router.push({ pathname: `/${data.screen}` as any, params: { eventId: data.eventId as string } });
      }
    });

    // Nettoyage des listeners quand le composant est démonté
    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [router]); // Ajouter router aux dépendances pour qu'il soit à jour
  // --- End of Notification Listeners ---


  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    // If the user is signed in and is in the auth group, redirect to the home screen.
    if (isSignedIn && inAuthGroup) {
      router.replace('/(drawer)/home');
    }
  }, [isSignedIn, isLoading, segments]);

  if (isLoading) {
    return null; // You can return a loading indicator or splash screen here
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }} />
      <Toast config={toastConfig} /> 
    </>
  );
};

import { GestureHandlerRootView } from 'react-native-gesture-handler';

// ... (le reste du code)

export default function RootLayout() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SheetProvider>
            <InnerLayout />
          </SheetProvider>
        </GestureHandlerRootView>
      </ThemeProvider>
    </AuthProvider>
  );
}
