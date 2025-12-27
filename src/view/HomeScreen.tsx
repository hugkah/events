import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useContext, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SheetManager } from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Categorie from '../component/Categorie';
import CircularLoadingScreen from '../component/CircularLoadingScreen';
import Evenement from '../component/Evernement'; // Correction du nom (Evernement -> Evenement)
import Evenement2 from '../component/Evernement2'; // Correction du nom
import { BootstrapColors, categories } from '../constant/couleur';
import Head from './../component/Head';
import MySheet from './../MySheet/MySheet';

import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import { setBadgeCount } from '../utils/NotificationHandler';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNetInfo } from '@react-native-community/netinfo';
import { Icon } from '@rneui/base';
import eventService, { API_BASE_URL } from '../services/eventService';


const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    flex: 1,
  },
  errorText: {
    color: 'red',
    textAlign: 'center',
  },
  retryButton: {
    marginTop: 10,
    padding: 10,
    backgroundColor: BootstrapColors.primary,
    borderRadius: 5,
  },
  retryButtonText: {
    color: '#fff',
    textAlign: 'center',
  },
  offlineMessageContainer: {
    backgroundColor: '#ffc107',
    padding: 10,
    alignItems: 'center',
  },
  offlineMessageText: {
    color: '#000',
  },
  categoriesScrollView: {
    flexGrow: 0,
  },
  categoriesContainer: {
    flexDirection: 'row',
    paddingVertical: 10,
  },
  eventsContainer: {
    flex: 1,
  },
  eventsScrollView: {
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  seeMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeMoreText: {
    marginRight: 5,
  },
  seeMoreIcon: {},
  horizontalScrollView: {},
  noEventsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  noEventsText: {
    textAlign: 'center',
  },
  invitationContainer: {
    backgroundColor: '#f8f9fa',
    padding: 20,
    margin: 15,
    borderRadius: 10,
  },
  invitationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  invitationSubtitle: {
    textAlign: 'center',
    marginTop: 5,
    marginBottom: 10,
  },
  button: {
    padding: 10,
    borderRadius: 5,
    alignItems: 'center',
  },
  inviteButton: {
    backgroundColor: BootstrapColors.primary,
  },
  buttonText: {
    color: '#fff',
  },
  otherEventsSection: {
    padding: 15,
  },
  otherEventsContainer: {
    paddingHorizontal: 15,
  },
});

// Haversine formula to calculate distance between two lat/lon points
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radius of Earth in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c; // Distance in km
  return distance;
};

// Mock geocoding function (needs to be replaced with a real API call)
const geocodeAddress = async (address: string): Promise<{ latitude: number; longitude: number } | null> => {
  // Placeholder logic:
  // For demonstration, return specific coordinates for known cities
  if (address.toLowerCase().includes("paris")) {
    return { latitude: 48.8566, longitude: 2.3522 }; 
  }
  if (address.toLowerCase().includes("marseille")) {
    return { latitude: 43.2965, longitude: 5.3698 };
  }
  if (address.toLowerCase().includes("lyon")) {
    return { latitude: 45.75, longitude: 4.85 };
  }
  // Return null for other addresses or if geocoding fails
  return null;
};

type RootStackParamList = {
  details: { eventId: string };
  Event: undefined;
  notification: undefined;
  // Ajouter d'autres routes si nécessaire
};

interface HomeScreenProps {
  navigation: any;
}

interface Filters {
  keyword: string;
  category: string;
  datePreset: string | null;
  startDate: string;
  endDate: string;
  location: string | null;
  priceRange: { min: number; max: number };
}

const HomeScreen = ({ navigation }: HomeScreenProps) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const netInfo = useNetInfo();
  const insets = useSafeAreaInsets();

  const [allEvents, setAllEvents] = useState<any[]>([]);

  const uniqueCities = useMemo(() => {
    const cities = allEvents.map(event => event.location).filter(Boolean); // Get all locations, filter out null/undefined
    const uniqueCityNames = Array.from(new Set(cities)); // Get unique city names
    return uniqueCityNames.map(city => ({ label: city, value: city })); // Format for DropDownPicker
  }, [allEvents]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const [filters, setFilters] = useState<Filters>({
    keyword: '',
    category: '',
    datePreset: null,
    startDate: '',
    endDate: '',
    location: null,
    priceRange: { min: 0, max: 1000000 },
  });

  // Référence pour l'intervalle
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const loadAndFetchEvents = useCallback(async (isFocused: boolean = false) => {
    setRefreshing(true);
    setError(null);

    // 1. Essayer de charger depuis le cache d'abord
    try {
      const cachedData = await AsyncStorage.getItem('cached_events');
      if (cachedData) {
        const parsedData = JSON.parse(cachedData);
        setAllEvents(parsedData);
        setLoading(false);
      }
    } catch (e) {
      console.error("Error reading or parsing cached events:", e);
      await AsyncStorage.removeItem('cached_events'); // Clear corrupted cache
    }

    // 2. Ensuite, récupérer depuis l'API si connecté
    if (netInfo.isConnected) {
      try {
        if (allEvents.length === 0 || isFocused) {
          setLoading(true);
        }
        const fetchedEvents = await eventService.getEvents({ status: 'upcoming' });
        setAllEvents(fetchedEvents);
        setError(null);
        await AsyncStorage.setItem('cached_events', JSON.stringify(fetchedEvents));
      } catch (e: any) {
        if (allEvents.length === 0) {
          setError(t('home.offlineErrorServer'));
        }
    
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    } else if (allEvents.length === 0) {
      setError(t('home.offlineErrorCache'));
      setLoading(false);
      setRefreshing(false);
    } else {
      setRefreshing(false);
    }
  }, [netInfo.isConnected, t, allEvents.length]);

  useFocusEffect(
    useCallback(() => {
      loadAndFetchEvents(true);
      
      // Configurer l'intervalle de rafraîchissement
      refreshIntervalRef.current = setInterval(() => {
        if (netInfo.isConnected) {
          loadAndFetchEvents();
        }
      }, 10000);

      return () => {
        if (refreshIntervalRef.current) {
          clearInterval(refreshIntervalRef.current);
          refreshIntervalRef.current = null;
        }
      };
    }, [loadAndFetchEvents, netInfo.isConnected])
  );

  // Définir la racine du serveur pour les images
  const SERVER_ROOT_URL = API_BASE_URL ? API_BASE_URL.replace('/api', '') : '';

  const handlerOpenFilterSheet = () => {
    SheetManager.show("mysheet", {
      payload: {
        initialFilters: filters,
        onApply: (appliedFilters: Filters) => {
          setFilters(appliedFilters);
        },
        availableCities: uniqueCities,
      },
    });
  };

  const handleSearchChange = (text: string) => {
    setFilters(prev => ({ ...prev, keyword: text }));
  };

  const handleLikeToggle = async (eventId: string | number, currentLikedStatus: boolean) => {
    // Optimistically update the UI
    setAllEvents(prevEvents =>
      prevEvents.map(event =>
        event.id === eventId ? { ...event, liked: !currentLikedStatus } : event
      )
    );

    try {
      if (currentLikedStatus) {
        await eventService.removeFavorite(eventId);
      } else {
        await eventService.addFavorite(eventId);
      }
    } catch (error) {
      // Revert the change on error
      setAllEvents(prevEvents =>
        prevEvents.map(event =>
          event.id === eventId ? { ...event, liked: currentLikedStatus } : event
        )
      );
      Alert.alert(t('common.error'), t('evenement.alerts.updateLikeErrorMessage'));
    }
  };

  const trendingEvents = useMemo(() => 
    allEvents.filter(event => event.is_trending),
    [allEvents]
  );
  
  const filteredOtherEvents = useMemo(() => {
    let otherEvents = allEvents;
  
    // Helper pour les vérifications de date
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return otherEvents.filter(event => {
      // Mot-clé
      const keywordMatch = filters.keyword 
        ? (event.title?.toLowerCase().includes(filters.keyword.toLowerCase()) || 
           (event.description && event.description.toLowerCase().includes(filters.keyword.toLowerCase())))
        : true;
      
      // Catégorie
      const categoryMatch = filters.category ? event.category === filters.category : true;

      // Localisation
      const locationMatch = filters.location ? event.location === filters.location : true;


            // Date
            let dateMatch = true;
            if (filters.datePreset || filters.startDate || filters.endDate) {
              const eventStartDate = event.start_date ? new Date(event.start_date) : null;
              const eventEndDate = event.end_date ? new Date(event.end_date) : eventStartDate; // Utiliser start_date comme fallback pour end_date
              if (!eventStartDate) return false;
      
              const now = new Date(); // Utiliser l'heure actuelle pour la comparaison précise
              
              if (filters.datePreset === 'today') {
                  // Un événement d'aujourd'hui est un événement dont la période [start_date, end_date] chevauche aujourd'hui
                  // et dont la date de fin n'est pas déjà passée
                  dateMatch = (eventStartDate.toDateString() === now.toDateString() || eventEndDate?.toDateString() === now.toDateString()) && (eventEndDate ? eventEndDate >= now : eventStartDate >= now);
              } else if (filters.datePreset === 'this_weekend') {
                  const dayOfWeek = now.getDay();
                  const saturday = new Date(now);
                  saturday.setDate(now.getDate() + (6 - dayOfWeek));
                  saturday.setHours(0,0,0,0);
                  const sunday = new Date(saturday);
                  sunday.setDate(saturday.getDate() + 1);
                  sunday.setHours(23,59,59,999);
                  dateMatch = (eventEndDate ? eventEndDate >= saturday : eventStartDate >= saturday) && (eventStartDate <= sunday);
              } else if (filters.datePreset === 'next_weekend') {
                  const dayOfWeek = now.getDay();
                  const nextSaturday = new Date(now);
                  nextSaturday.setDate(now.getDate() + (6 - dayOfWeek + 7));
                  nextSaturday.setHours(0,0,0,0);
                  const nextSunday = new Date(nextSaturday);
                  nextSunday.setDate(nextSaturday.getDate() + 1);
                  nextSunday.setHours(23,59,59,999);
                  dateMatch = (eventEndDate ? eventEndDate >= nextSaturday : eventStartDate >= nextSaturday) && (eventStartDate <= nextSunday);
              } else if (filters.startDate && filters.endDate) {
                const filterStart = new Date(filters.startDate);
                filterStart.setHours(0,0,0,0); // Comparer à partir de minuit du jour de début du filtre
                const filterEnd = new Date(filters.endDate);
                filterEnd.setHours(23,59,59,999); // Comparer jusqu'à la fin du jour de fin du filtre
                dateMatch = (eventEndDate ? eventEndDate >= filterStart : eventStartDate >= filterStart) && (eventStartDate <= filterEnd);
              } else if (filters.startDate) {
                const filterStart = new Date(filters.startDate);
                filterStart.setHours(0,0,0,0);
                dateMatch = (eventEndDate ? eventEndDate >= filterStart : eventStartDate >= filterStart);
              } else if (filters.endDate) {
                const filterEnd = new Date(filters.endDate);
                filterEnd.setHours(23,59,59,999);
                dateMatch = (eventStartDate <= filterEnd);
              }
            }      // Plage de prix
      let priceMatch = true;
      if (filters.priceRange && (filters.priceRange.min > 0 || filters.priceRange.max < 1000000)) {
        if (!event.ticket_categories || event.ticket_categories.length === 0) {
          priceMatch = false;
        } else {
          priceMatch = event.ticket_categories.some(
            (tc: any) => tc.price >= filters.priceRange.min && tc.price <= filters.priceRange.max
          );
        }
      }

      return keywordMatch && categoryMatch && locationMatch && dateMatch && priceMatch;
    });
  }, [allEvents, filters]);

  // Gérer l'état de chargement/erreur
  if (loading && allEvents.length === 0) {
    return <CircularLoadingScreen />;
  }

  if (error && error !== t('home.offlineError')) {
    return (
      <View style={[styles.centered, { backgroundColor: currentTheme.backgroundColor }]}>
        <Text style={[styles.errorText, { color: 'red' }]}>{error}</Text>
        <TouchableOpacity 
          style={styles.retryButton}
          onPress={() => loadAndFetchEvents(true)}
        >
          <Text style={styles.retryButtonText}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
      <Head
        onFilterPress={handlerOpenFilterSheet}
        notificationCount={notificationCount}
        onNotificationPress={() => {
          navigation.navigate('(drawer)/notifications'); // Updated route name
          setBadgeCount(0);
          setNotificationCount(0);
        }}
        onMenuPress={() => navigation.openDrawer()}
        searchKeyword={filters.keyword}
        onSearchChange={handleSearchChange}
      />
      
      {error === (t('home.offlineError') || "Pas de connexion internet. Affichage des données en cache.") && !netInfo.isConnected && (
        <View style={styles.offlineMessageContainer}>
          <Text style={styles.offlineMessageText}>{t('home.offlineError')}</Text>
        </View>
      )}      
      
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesScrollView}
      >
        <View style={styles.categoriesContainer}>
          <Categorie
            key="all"
            name="apps-outline"
            type="ionicon"
            categorie={t('home.allCategories')}
            onPress={() => setFilters(prev => ({...prev, category: ''}))}
            isSelected={!filters.category}
          />
          {categories.map((categorie) => (
            <Categorie
              key={categorie.id}
              name={categorie.nomIcone}
              type={categorie.typeIcone}
              categorie={categorie.name}
              onPress={() => setFilters(prev => ({...prev, category: categorie.name}))}
              isSelected={filters.category === categorie.name}
            />
          ))}
        </View>   
      </ScrollView> 

      <View style={styles.eventsContainer}>
        <ScrollView
          style={styles.eventsScrollView}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadAndFetchEvents()}
              tintColor={currentTheme.textColor}
              titleColor={currentTheme.textColor}
            />
          }
          contentContainerStyle={{ paddingBottom: 50 + insets.bottom }}
        >          
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>{t('home.trendingEvents')}</Text> 
            <TouchableOpacity 
              style={styles.seeMoreButton}
              onPress={() => {
                // Navigation vers la page des événements tendance
                navigation.navigate('Event', { filter: 'trending' });
              }}
            >
              <Text style={[styles.seeMoreText, { color: currentTheme.textColor }]}>{t('home.seeMore')}</Text> 
              <Icon
                name='fast-forward-outline'
                type='material-community'
                size={20}
                color={currentTheme.textColor}
                style={styles.seeMoreIcon}
              />
            </TouchableOpacity>
          </View> 

          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalScrollView}
          >
            {loading && trendingEvents.length === 0 ? (
              <ActivityIndicator size="large" color={BootstrapColors.primary} style={styles.centered} />
            ) : trendingEvents.length > 0 ? (
              trendingEvents.map((event) => {
                const imageSource = event.image_url && SERVER_ROOT_URL
                  ? { uri: `${SERVER_ROOT_URL}${event.image_url}` } 
                  : require('../img/paster.jpg');

                return (
                  <Evenement
                    key={event.id}
                    id={event.id}
                    imageSource={imageSource}
                    title={event.title}
                    location={event.location}
                    event_date={event.start_date}
                    navigation={navigation}
                    liked={event.liked}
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
              <View style={styles.noEventsContainer}>
                <Text style={[styles.noEventsText, { color: currentTheme.textColor }]}>{t('home.noEventsAvailable')}</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.invitationContainer}>
            <Text style={styles.invitationTitle}>{t('home.inviteFriends')}</Text>
            <Text style={styles.invitationSubtitle}>{t('home.inviteSubtitle')}</Text>
            <TouchableOpacity style={[styles.button, styles.inviteButton]}>
              <Text style={styles.buttonText}>{t('home.inviteButton')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.otherEventsSection}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>{t('home.allEventsSectionTitle')}</Text>
          </View>
          
          <View style={styles.otherEventsContainer}>
            {loading && filteredOtherEvents.length === 0 ? (
              <ActivityIndicator size="large" color={BootstrapColors.primary} style={styles.centered} />
            ) : filteredOtherEvents.length > 0 ? (
              filteredOtherEvents.map((event) => {
                const imageSource = event.image_url && SERVER_ROOT_URL
                  ? { uri: `${SERVER_ROOT_URL}${event.image_url}` }
                  : require('../img/paster2.jpg');

                return (
                  <Evenement2
                    key={event.id}
                    id={event.id}
                    imageSource={imageSource}
                    title={event.title}
                    location={event.location}
                    event_date={event.start_date}
                    navigation={navigation}
                    liked={event.liked}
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
              <View style={styles.noEventsContainer}>
                <Text style={[styles.noEventsText, { color: currentTheme.textColor }]}>{t('home.noEventsToDisplay')}</Text>
              </View>
            )}
          </View>

        </ScrollView> 
      </View>




      <MySheet 
        sheetId="mysheet" 
      />

    </SafeAreaView>

        );
};

export default HomeScreen;
