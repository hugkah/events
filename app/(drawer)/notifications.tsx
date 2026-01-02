import React, { useContext, useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Platform, Linking, StatusBar, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@rneui/base';
import { ThemeContext } from '../../src/context/ThemeContext';
import { lightTheme, darkTheme } from '../../src/constant/theme';
import { useAuth } from '../../src/context/AuthContext';
import notificationService from '../../src/services/notificationService';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';

interface Notification {
  id: number;
  title: string;
  body: string;
  data: any;
  is_read: boolean;
  created_at: string;
}

const getNotificationTypeStyles = (theme: any) => ({
  event_reminder: {
    iconName: 'calendar-alert',
    iconColor: theme.BootstrapColors.warning,
    cardBorderColor: theme.BootstrapColors.warning,
  },
  authorization: {
    iconName: 'account-check',
    iconColor: theme.BootstrapColors.success,
    cardBorderColor: theme.BootstrapColors.success,
  },
  ticket_purchase: {
    iconName: 'ticket',
    iconColor: theme.BootstrapColors.info,
    cardBorderColor: theme.BootstrapColors.info,
  },
  event_creation: {
    iconName: 'plus-circle',
    iconColor: theme.BootstrapColors.primary,
    cardBorderColor: theme.BootstrapColors.primary,
  },
  default: {
    iconName: 'information',
    iconColor: theme.textColor,
    cardBorderColor: theme.textColor,
  },
});










const NotificationScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const styles = getStyles(currentTheme);

  const { isSignedIn } = useAuth();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!isSignedIn) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const fetchedNotifications = await notificationService.getMyNotifications();
      const parsedNotifications = fetchedNotifications.map((notif: any) => ({
        ...notif,
        data: notif.data ? JSON.parse(notif.data) : null,
      }));
      setNotifications(parsedNotifications);
    } catch (err: any) {
      console.error('Error fetching notifications:', err);
      setError(t('notifications.fetchError') || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, t]);

  useFocusEffect(
    useCallback(() => {
      fetchNotifications();
    }, [fetchNotifications])
  );

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.data) return;

    switch (notification.data.type) {
      case 'event_reminder':
        if (notification.data.location) {
          const mapUrl = Platform.select({
            ios: `maps:0,0?q=${notification.data.location}`,
            android: `geo:0,0?q=${notification.data.location}`,
          });
          Linking.openURL(mapUrl || '');
        }
        break;
      case 'authorization':
        if (notification.data.eventId) {
          navigation.navigate('MyEvents', { eventId: notification.data.eventId });
        }
        break;
      case 'ticket_purchase':
        if (notification.data.eventId) {
          navigation.navigate('MyTickets', { eventId: notification.data.eventId });
        }
        break;
      case 'event_creation':
        if (notification.data.eventId) {
          navigation.navigate('DetailsEvent', { eventId: notification.data.eventId });
        }
        break;
      default:
        if (notification.data.eventId) {
          navigation.navigate('DetailsEvent', { eventId: notification.data.eventId });
        }
        break;
    }
  };

  const handleDeleteNotification = useCallback((id: number): Promise<boolean> => {
    return new Promise((resolve) => {
      Alert.alert(
        t('notifications.deleteTitle') || 'Supprimer la notification',
        t('notifications.deleteMessage') || 'Êtes-vous sûr de vouloir supprimer cette notification ?',
        [
          {
            text: t('common.cancel') || 'Annuler',
            style: 'cancel',
            onPress: () => resolve(false), // User cancelled
          },
          {
            text: t('common.delete') || 'Supprimer',
            onPress: async () => {
              try {
                await notificationService.deleteNotification(id);
                setNotifications(prevNotifications => prevNotifications.filter(notif => notif.id !== id)); // Local state update here
                resolve(true); // Deletion successful
              } catch (err) {
                console.error('Error deleting notification:', err);
                setError(t('notifications.deleteError') || 'Failed to delete notification.');
                resolve(false); // Deletion failed
              }
            },
          },
        ],
        { cancelable: true, onDismiss: () => resolve(false) } // Dismissed alert
      );
    });
  }, [t, setNotifications]);


  const renderNotificationItem = (notification: Notification) => {
    const typeStyles = getNotificationTypeStyles(currentTheme)[notification.data?.type || 'default'];

    return (
      <TouchableOpacity
        key={notification.id}
        style={[
          styles.notificationCard,
          !notification.is_read && styles.unreadNotification,
          { borderLeftColor: typeStyles.cardBorderColor }
        ]}
        onPress={() => handleNotificationClick(notification)}
        onLongPress={() => handleDeleteNotification(notification.id)} // Added onLongPress
      >
        <View style={styles.notificationIcon}>
          <Icon name={typeStyles.iconName} type="material-community" size={24} color={typeStyles.iconColor} />
        </View>
        <View style={styles.notificationContent}>
          <Text style={[styles.notificationTitle, { color: currentTheme.textColor }]}>{notification.title}</Text>
          <Text style={[styles.notificationBody, { color: currentTheme.textColor }]} numberOfLines={2}>{notification.body}</Text>
          <Text style={styles.notificationTime}>
            {new Date(notification.created_at).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
        {!notification.is_read && (
          <View style={styles.unreadIndicator} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <>
      <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
        <View style={[styles.header, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]}>
          <TouchableOpacity style={styles.backButton} onPress={() => { navigation.goBack(); navigation.openDrawer(); }}>
            <Icon name="arrow-left" type="material-community" color={currentTheme.headerTextColor} size={24} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{t('notifications.headerTitle')}</Text>
          <View style={styles.headerPlaceholder} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollViewContent}>
          {loading ? (
            <ActivityIndicator size="large" color={currentTheme.textColor} style={styles.loadingIndicator} />
          ) : error ? (
            <Text style={[styles.errorText, { color: currentTheme.textColor }]}>{error}</Text>
          ) : notifications.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="bell-off-outline" type="material-community" size={80} color={currentTheme.textColor} style={{ opacity: 0.5 }} />
              <Text style={[styles.emptyStateText, { color: currentTheme.textColor }]}>{t('notifications.noNotifications')}</Text>
            </View>
          ) : (
            notifications.map(renderNotificationItem)
          )}
        </ScrollView>
      </SafeAreaView>
    </>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: currentTheme.backgroundColor,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 25, // Changed from paddingVertical to paddingBottom
    backgroundColor: currentTheme.headerColor,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backButton: {
    padding: 8,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: currentTheme.headerTextColor,
  },
  headerPlaceholder: {
    width: 40,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollViewContent: {
    flexGrow: 1,
    paddingVertical: 20,
    paddingHorizontal: 15,
  },
  notificationCard: { // Restore marginBottom here
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: currentTheme.cardBackground,
    borderRadius: 10,
    padding: 15,
    marginBottom: 10, // Moved back here
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  unreadNotification: {
    borderLeftWidth: 4,
    borderLeftColor: currentTheme.BootstrapColors.primary,
  },
  notificationIcon: {
    marginRight: 15,
  },
  notificationContent: {
    flex: 1,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  notificationBody: {
    fontSize: 14,
    opacity: 0.8,
  },
  notificationTime: {
    fontSize: 12,
    color: currentTheme.textColor,
    opacity: 0.6,
    marginTop: 5,
  },
  unreadIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: currentTheme.BootstrapColors.primary,
    marginLeft: 10,
  },
  loadingIndicator: {
    marginTop: 50,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
    padding: 20,
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 15,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
});

export default NotificationScreen;