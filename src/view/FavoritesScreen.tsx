import { useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, StyleSheet, Text, View, TouchableOpacity } from 'react-native'; 

import { Alert } from 'react-native';
import CircularLoadingScreen from '../component/CircularLoadingScreen';
import Evenement2 from '../component/Evernement2';
import HeadTab from '../component/HeadTab';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import eventService, { API_BASE_URL } from '../services/eventService'; 
import { Icon } from '@rneui/base'; // Assuming Icon is used in the new emptyState
import { useAuth } from '../context/AuthContext'; // Import useAuth
import { useRouter } from 'expo-router'; // Import useRouter
import { BootstrapColors } from '../constant/couleur'; // Import BootstrapColors




const FavoritesScreen = ({ navigation }: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const { t } = useTranslation();

  const { isSignedIn } = useAuth(); // Use useAuth hook
  const router = useRouter(); // Initialize useRouter

  const styles = getStyles(currentTheme); // Initialize styles

  const [likedEvents, setLikedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false); 
  const isInitialLoad = useRef(true); 



  const fetchFavoriteEvents = useCallback(async (showLoadingSpinner: boolean) => {
    if (!isSignedIn) { // Only proceed if login status is determined and user is logged in
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      if (showLoadingSpinner && isInitialLoad.current) {
        setLoading(true); 
      }
      if (!isInitialLoad.current) {
        setRefreshing(true); 
      }
      const data = await eventService.getFavoriteEvents();
      setLikedEvents(data);
      setError(null); 
    } catch (err: any) {
      setError(err.message || t('favorites.alerts.fetchError'));
    } finally {
      if (isInitialLoad.current) {
        setLoading(false); 
        isInitialLoad.current = false; 
      }
      setRefreshing(false); 
    }
  }, [isSignedIn, t]);



  useEffect(() => {
    fetchFavoriteEvents(true); 
    const intervalId = setInterval(() => fetchFavoriteEvents(false), 5000); 
    return () => clearInterval(intervalId); 
  }, [isSignedIn, fetchFavoriteEvents]); // Re-run when isSignedIn changes

  const handleLikeToggle = async (eventId: string | number, currentLikedStatus: boolean) => {
    try {
      if (currentLikedStatus) {
        await eventService.removeFavorite(eventId);
      } else {
        await eventService.addFavorite(eventId);
      }
      await fetchFavoriteEvents(false);
    } catch (err: any) {
      Alert.alert(t('common.error'), t('evenement.alerts.updateLikeErrorMessage'));
    }
  };

  if (loading) { // Show loading until login status is determined and events are loaded
    return <CircularLoadingScreen />;
  }

  if (!isSignedIn) {
    return (
      <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
        <HeadTab showSearch={false} title={t('favorites.headerTitle')} open={() => {}} />
        <View style={styles.emptyState}>
              <Icon name="account-key" type="material-community" size={60} color={currentTheme.textColor} style={{opacity: 0.7}}/>
              <Text style={styles.emptyStateTitle}>{t('favorites.notLoggedInTitle')}</Text>
              <Text style={styles.emptyStateText}>{t('favorites.notLoggedInMessage')}</Text>
              <TouchableOpacity style={styles.loginButton} onPress={() => router.push('/(auth)/login')}>
                <Text style={styles.loginButtonText}>{t('favorites.loginButton')}</Text>
              </TouchableOpacity>
            </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor, justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={{ color: currentTheme.textColor }}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <HeadTab showSearch={false} title={t('favorites.headerTitle')} open={() => {}} />
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchFavoriteEvents(false)} 
            tintColor={currentTheme.textColor}
          />
        }
      >
        {likedEvents.length > 0 ? (
          likedEvents.map((event: any) => {
            const imageUrl = event.image_url ? `${API_BASE_URL}${event.image_url}` : undefined;
            return (
              <Evenement2
                key={event.id}
                id={event.id}
                imageSource={imageUrl ? { uri: imageUrl } : undefined}
                title={event.title}
                location={event.location}
                event_date={event.start_date}
                navigation={navigation}
                liked={true}
                onLikeToggle={handleLikeToggle}
                isLive={
                  event.start_date && event.end_date
                    ? new Date(event.start_date) <= new Date() && new Date(event.end_date) >= new Date()
                    : event.start_date && !event.end_date
                        ? new Date(event.start_date) <= new Date()
                        : false
                }
              />
            );
          })
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={{ color: currentTheme.textColor }}>{t('favorites.emptyStateMessage')}</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: { // New style from MyEventsScreen
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyStateTitle: { // New style from MyEventsScreen
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.textColor, 
    marginTop: 20,
    textAlign: 'center',
  },
  emptyStateText: { // New style from MyEventsScreen
    fontSize: 16,
    color: theme.textColor, // Using textColor with opacity as textSecondaryColor is not defined
    opacity: 0.7,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: theme.BootstrapColors.primary,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    marginTop: 25,
  },
  loginButtonText: {
    color: theme.BootstrapColors.light,
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default FavoritesScreen;