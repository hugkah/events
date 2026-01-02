import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Set notification handler to show alerts and play sounds when app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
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

  if (Constants.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      alert('Failed to get push token for push notification!');
      return;
    }
    token = (await Notifications.getExpoPushTokenAsync()).data;

  } else {
    //alert('Must use physical device for Push Notifications');
  }

  return token;
}

export function setupNotificationListeners(setNotificationCount: (count: number | ((prev: number) => number)) => void) {
  // Listener for notifications received while the app is foregrounded
  const notificationListener = Notifications.addNotificationReceivedListener(notification => {

    // You might want to update a global state or context here
    // For now, let's just increment a local count for demonstration
    setNotificationCount(prevCount => prevCount + 1);
  });

  // Listener for user interaction with notifications (e.g., tapping on it) -
  // This is where you'd typically handle navigation to a specific screen
  const responseListener = Notifications.addNotificationResponseReceivedListener(response => {

    // Handle navigation or other actions based on the notification data
  });

  return () => {
    notificationListener.remove();
    responseListener.remove();
  };
}

export async function getBadgeCount() {
  return await Notifications.getBadgeCountAsync();
}

export async function setBadgeCount(count: number) {
  await Notifications.setBadgeCountAsync(count);
}
