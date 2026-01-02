import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useContext, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import Head from './../component/HeadTab';

import { useTranslation } from 'react-i18next';
import CircularLoadingScreen from '../component/CircularLoadingScreen';
import Evenement2 from '../component/Evernement2';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import eventService, { API_BASE_URL } from '../services/eventService';

const AllEventsScreen = ({ navigation }: { navigation: any }) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const fetchedEvents = await eventService.getEvents();
      setEvents(fetchedEvents);
    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchEvents();
    }, [fetchEvents])
  );

  const handleLikeToggle = async (eventId: string | number, currentLikedStatus: boolean) => {
    setEvents(prevEvents =>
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
      setEvents(prevEvents =>
        prevEvents.map(event =>
          event.id === eventId ? { ...event, liked: currentLikedStatus } : event
        )
      );
      Alert.alert(t('common.error'), t('evenement.alerts.updateLikeErrorMessage'));
    }
  };


  const handleEventPress = (eventId: string | number) => {
    navigation.navigate('DetailsEvent', { eventId });
  };

  const renderEventsListContent = () => {
    if (error) {
      return (
        <View style={styles.centered}>
          <Text style={{ color: BootstrapColors.danger }}>{t('common.errorPrefix')}{error}</Text>
          <TouchableOpacity onPress={fetchEvents}><Text style={{ color: BootstrapColors.primary, marginTop: 10 }}>{t('common.retry')}</Text></TouchableOpacity>
        </View>
      );
    }

    if (events.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyStateTitle, { color: currentTheme.textColor }]}>{t('home.noEventsAvailable')}</Text>
          <Text style={[styles.emptyStateText, { color: currentTheme.textColor }]}>
            {t('home.noEventsCreated')}
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.eventsList}>
        {events.map((event) => {
          const imageUrl = event.image_url ? `${API_BASE_URL}${event.image_url}` : undefined;
          return (
            <View key={event.id} style={styles.eventCardWrapper}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => handleEventPress(event.id)}
                style={styles.eventTouchable}
              >
                <Evenement2
                  id={event.id}
                  imageSource={imageUrl ? { uri: imageUrl } : undefined}
                  title={event.title}
                  location={event.location}
                  event_date={event.start_date}
                  navigation={navigation}
                  liked={event.liked || false}
                  onLikeToggle={handleLikeToggle}
                  isLive={
                    event.start_date && event.end_date
                      ? new Date(event.start_date) <= new Date() && new Date(event.end_date) >= new Date()
                      : event.start_date && !event.end_date
                          ? new Date(event.start_date) <= new Date()
                          : false
                  }
                />
              </TouchableOpacity>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
      <Head showSearch={false}  open={() => {}} />
      
      <View style={styles.contentContainer}>
        {loading && events.length === 0 ? (
          <CircularLoadingScreen />
        ) : (
          <ScrollView 
            style={styles.scrollView} 
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
            refreshControl={
              <RefreshControl refreshing={loading} onRefresh={fetchEvents} />
            }
          >
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>{t('home.allEventsSectionTitle')}</Text>
              <View style={styles.eventsCountBadge}>
                <Text style={styles.eventsCount}>
                  {events.length}
                </Text>
              </View>
            </View>

            {renderEventsListContent()}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: 70, 
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
    paddingHorizontal: 5,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  eventsCountBadge: {
    backgroundColor: BootstrapColors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 30,
    alignItems: 'center',
  },
  eventsCount: {
    fontSize: 14,
    color: BootstrapColors.light,
    fontWeight: 'bold',
  },
  eventsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 80,
  },
  eventCardWrapper: {
    width: '100%',
    marginBottom: 15,
  },
  eventTouchable: {
    width: '100%',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default AllEventsScreen;