import { useFocusEffect } from '@react-navigation/native';
import { Icon } from '@rneui/base';
import { useCallback, useContext, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import eventService, { API_BASE_URL } from '../services/eventService';
import Head from './../component/HeadTab';

import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { ActionSheetRef, SheetManager } from 'react-native-actions-sheet';
import CircularLoadingScreen from '../component/CircularLoadingScreen';
import '../component/StatisticsSheet';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { showToast } from '../utils/toast';
import './../component/ManageEventSheet';

type RootStackParamList = {
  details: { eventId: string };
  EventForm: { eventId?: string };
  ScannerMenu: { eventId: string };
};

interface MyEventsScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList>;
}

const MyEventsScreen = ({ navigation }: MyEventsScreenProps) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const styles = getStyles(currentTheme);

  const { isSignedIn } = useAuth();
  const router = useRouter();

  const [myEvents, setMyEvents] = useState<any[]>([]);
  const [authorizedEvents, setAuthorizedEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const isInitialLoad = useRef(true);

  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  const SERVER_ROOT_URL = (API_BASE_URL || '').replace('/api', '');
  
  const formatDate = (isoDateString: string): string => {
    try {
      const d = new Date(isoDateString);
      if (isNaN(d.getTime())) {
        return t('myEvents.unknownDate');
      }
      return `${d.getDate()} ${d.toLocaleString('default', { month: 'short' }).toUpperCase()}`;
    } catch (e) {
      return t('myEvents.unknownDate');
    }
  };

  const fetchMyEvents = useCallback(async (showLoadingSpinner: boolean) => {
    if (!isSignedIn) {
      setMyEvents([]);
      setAuthorizedEvents([]);
      setRefreshing(false);
      if (isInitialLoad.current) {
        setLoading(false);
        isInitialLoad.current = false;
      }
      return;
    }

    try {
      if (showLoadingSpinner && isInitialLoad.current) {
        setLoading(true);
      }
      setRefreshing(true);
  
      const [events, scannableEvents] = await Promise.all([
        eventService.getMyEvents({ status: activeTab }),
        eventService.getScannableEvents({ status: 'upcoming' })
      ]);
  
      setMyEvents(events);
      setAuthorizedEvents(scannableEvents);
    } catch (err: any) {
      showToast('error', t('common.error'), err.message || t('common.failedToFetch'));
    } finally {
      if (isInitialLoad.current) {
        setLoading(false);
        isInitialLoad.current = false;
      }
      setRefreshing(false);
    }
  }, [activeTab, t, isSignedIn]);

  useFocusEffect(
    useCallback(() => {
      fetchMyEvents(true);
      const intervalId = setInterval(() => fetchMyEvents(false), 5000);

      return () => clearInterval(intervalId);
    }, [fetchMyEvents, activeTab])
  );

const handleDeleteEvent = async (eventToDeleteId: string, eventTitle: string, eventStartDate: string, isPastEvent: boolean) => {
    const now = new Date();
    const startDate = new Date(eventStartDate);

    if (now >= startDate && !isPastEvent) {
      showToast('error', t('myEvents.deleteErrorTitle'), t('myEvents.alerts.eventAlreadyStarted'));
      return;
    }

    Alert.alert(t('myEvents.deleteAlertTitle'), t('myEvents.deleteAlertMessage', { eventName: eventTitle }), [
      { text: t('myEvents.cancel'), style: "cancel" },
      {
        text: t('myEvents.delete'),
        onPress: async () => {
          try {
            if (isPastEvent) {
              setMyEvents(prevEvents => prevEvents.filter(event => event.id !== eventToDeleteId));
              showToast('success', t('myEvents.success'), t('myEvents.deleteSuccessMessage'));
            } else {
              await eventService.deleteEvent(eventToDeleteId); // This is the backend call to delete
              showToast('success', t('myEvents.success'), t('myEvents.deleteSuccessMessage'));
              fetchMyEvents(false); // Refreshes the list from the backend
            }
          } catch (err: any) {
            let specificErrorMessage = '';
            let toastTitle = t('myEvents.deleteErrorTitle'); // Default title

            // Check if there's a specific message from the backend
            if (err.response && err.response.data && err.response.data.message) {
                specificErrorMessage = err.response.data.message;
                toastTitle = ''; // If we have a specific message, we don't need a generic title as primary text
            } else {
                specificErrorMessage = t('common.failedToDelete');
            }
            
            showToast('error', specificErrorMessage, toastTitle);
          }
        },
        style: 'destructive'
      }
    ]);
  };

  const toggleEventStatus = () => {
    setActiveTab(prev => (prev === 'upcoming' ? 'past' : 'upcoming'));
  };

  return (
    <SafeAreaView style={styles.container} edges={['right', 'bottom', 'left']}>
      {loading ? (
        <CircularLoadingScreen />
      ) : (
        <>
          <Head showSearch={false} title={t('myEvents.headerTitle')} open={() => {}} />
  
          {!isSignedIn ? (
            <View style={styles.emptyState}>
              <Icon name="account-key" type="material-community" size={60} color={currentTheme.textColor} style={{opacity: 0.7}}/>
              <Text style={styles.emptyStateTitle}>{t('profile.notLoggedInTitle')}</Text>
              <Text style={styles.emptyStateText}>{t('profile.notLoggedInMessage')}</Text>
              <TouchableOpacity style={styles.createEventButton} onPress={() => router.push('/(auth)/login')}>
                <Text style={styles.createEventButtonText}>{t('profile.loginButton')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.contentContainer}>
              <ScrollView
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => fetchMyEvents(false)}
                    tintColor={currentTheme.textColor}
                  />
                }
              >
                {authorizedEvents.length > 0 && (
                  <View style={styles.authorizedSection}>
                    <Text style={styles.sectionTitle}>{t('myEvents.authorizedEvents')}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {authorizedEvents.map(event => (
                        <View key={event.id} style={styles.authorizedEventCard}>
                          <Image
                            source={{ uri: `${SERVER_ROOT_URL}${event.image_url}` }}
                            style={styles.authorizedEventImage}
                          />
                          <View style={styles.authorizedEventContent}>
                            <Text style={styles.authorizedEventName} numberOfLines={2}>{event.title}</Text>
                            <TouchableOpacity style={[styles.actionButton, styles.scannerButton]} onPress={() => navigation.navigate('ScannerMenu', { eventId: event.id })}>
                              <Icon name="qr-code-scanner" type="material" size={16} color="#fff" />
                              <Text style={styles.buttonText}>{t('myEvents.scanner')}</Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      ))}
                    </ScrollView>
                  </View>
                )}
  
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle} numberOfLines={1} ellipsizeMode="tail">
                    {activeTab === 'upcoming' ? t('myEvents.myEvents') : t('myEvents.seePastEvents')}
                  </Text>
                  <TouchableOpacity style={styles.toggleStatusButton} onPress={toggleEventStatus}>
                    <Text style={styles.toggleStatusButtonText} numberOfLines={1} ellipsizeMode="tail">
                      {activeTab === 'upcoming' ? t('myEvents.seePastEvents') : t('myEvents.seeUpcomingEvents')}
                    </Text>
                    <Icon
                      name={activeTab === 'upcoming' ? 'archive' : 'calendar-clock'}
                      type="material-community"
                      size={16}
                      color={currentTheme.BootstrapColors.primary}
                    />
                  </TouchableOpacity>
                </View>
  
                {myEvents.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Icon name="calendar-blank" type="material-community" size={60} color={currentTheme.textColor} style={{opacity: 0.7}}/>
                    <Text style={styles.emptyStateTitle}>{t('myEvents.noEventsTitle')}</Text>
                    <Text style={styles.emptyStateText}>{t('myEvents.noEventsMessage')}</Text>
                    <TouchableOpacity style={styles.createEventButton} onPress={() => navigation.navigate('EventForm')}>
                      <Text style={styles.createEventButtonText}>{t('myEvents.createEvent')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.eventsGrid}>
                    {myEvents.map((event) => {
                      const imageSource = event.image_url
                        ? { uri: `${SERVER_ROOT_URL}${event.image_url}` }
                        : require('../../assets/images/icon.png');
  
                      return (
                        <View key={event.id} style={styles.eventCard}>
                          <View style={styles.imageContainer}>
                            <Image source={imageSource} style={styles.eventImage}/>
                            <View style={styles.dateBadge}>
                              <Text style={styles.dateDay}>{formatDate(event.start_date).split(' ')[0]}</Text>
                              <Text style={styles.dateMonth}>{formatDate(event.start_date).split(' ')[1]}</Text>
                            </View>
                          </View>
                          <View style={styles.eventContent}>
                            <View style={styles.eventHeader}>
                              <View style={styles.location}>
                                <Icon name="map-marker" type="material-community" size={14} color={currentTheme.textColor} style={{opacity: 0.7}}/>
                                <Text style={styles.eventAddress} numberOfLines={1}>{event.location}</Text>
                              </View>
                              <Text style={styles.eventName} numberOfLines={2}>{event.title}</Text>
                            </View>
                            {activeTab === 'upcoming' && (
                              <View style={styles.actionButtons}>
                                <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={() => SheetManager.show('manageEventSheet', { payload: { eventId: event.id, navigation: navigation } })}>
                                  <Icon name="cog" type="material-community" size={16} color={BootstrapColors.light} />
                                  <Text style={styles.buttonText}>{t('myEvents.manage')}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[
                                    styles.actionButton,
                                    styles.deleteButton,
                                    new Date(event.start_date) <= new Date() && styles.deleteButtonDisabled
                                  ]}
                                  onPress={() => handleDeleteEvent(event.id, event.title, event.start_date, false)}
                                  disabled={new Date(event.start_date) <= new Date()}
                                >
                                  <Icon name="delete" type="material-community" size={16} color={BootstrapColors.light} />
                                  <Text style={styles.buttonText}>{t('myEvents.delete')}</Text>
                                </TouchableOpacity>
                              </View>
                            )}
                            {activeTab === 'past' && (
                              <View style={styles.actionButtons}>
                                <TouchableOpacity style={[styles.actionButton, styles.statisticsButton]} onPress={() => SheetManager.show('statisticsSheet', { payload: { eventId: event.id } })}>
                                  <Icon name="chart-bar" type="material-community" size={16} color={BootstrapColors.light} />
                                  <Text style={styles.buttonText}>{t('myEvents.viewStatistics')}</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                  style={[styles.actionButton, styles.deleteButton]}
                                  onPress={() => handleDeleteEvent(event.id, event.title, event.start_date, true)}
                                  disabled={false} // Always enabled for past events based on this new request
                                >
                                  <Icon name="delete" type="material-community" size={16} color={BootstrapColors.light} />
                                  <Text style={styles.buttonText}>{t('myEvents.delete')}</Text>
                                </TouchableOpacity>
                              </View>
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </ScrollView>
            </View>
          )}
        </>
      )}
    </SafeAreaView>
  );
};

const getStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.background,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  scrollView: {
    flex: 1,
    paddingBottom: 80,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.textColor,
    flexShrink: 1,
  },
  toggleStatusButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: theme.background,
    borderWidth: 1,
    borderColor: theme.BootstrapColors.primary,
    flexShrink: 1,
  },
  toggleStatusButtonText: {
    color: theme.BootstrapColors.primary,
    fontWeight: '600',
    marginRight: 6,
  },
  eventsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  eventCard: {
    width: '100%',
    backgroundColor: theme.cardBackground,
    borderRadius: 15,
    marginBottom: 30,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  imageContainer: {
    position: 'relative',
  },
  eventImage: {
    width: '100%',
    height: 120,
  },
  dateBadge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 8,
    paddingVertical: 5,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  dateDay: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  dateMonth: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  eventContent: {
    padding: 15,
  },
  eventHeader: {
    marginBottom: 10,
  },
  eventName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: theme.textColor,
    marginTop: 5,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  eventAddress: {
    fontSize: 14,
    color: theme.textSecondaryColor,
    marginLeft: 5,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 15,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 8,
    justifyContent: 'center',
    minWidth: 120,
  },
  editButton: {
    backgroundColor: theme.BootstrapColors.primary,
    marginRight: 50,
  },
  deleteButton: {
    backgroundColor: theme.BootstrapColors.danger,
    marginLeft: 5,
  },
  deleteButtonDisabled: {
    opacity: 0.5,
    backgroundColor: theme.BootstrapColors.secondary, // Grey out the button
  },
  scannerButton: {
    backgroundColor: theme.BootstrapColors.success,
    marginTop: 10,
  },
  statisticsButton: {
    backgroundColor: theme.BootstrapColors.primary,
    marginRight: 15,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    marginLeft: 8,
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: theme.textColor,
    marginTop: 20,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: theme.textSecondaryColor,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 22,
  },
  createEventButton: {
    backgroundColor: theme.BootstrapColors.primary,
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
    marginTop: 25,
  },
  createEventButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  authorizedSection: {
    marginBottom: 20,
  },
  authorizedEventCard: {
    backgroundColor: theme.cardBackground,
    borderRadius: 12,
    marginRight: 15,
    width: 220,
    overflow: 'hidden',
  },
  authorizedEventImage: {
    width: '100%',
    height: 100,
  },
  authorizedEventContent: {
    padding: 12,
  },
  authorizedEventName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: theme.textColor,
  },
});

export default MyEventsScreen;