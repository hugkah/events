import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  Dimensions,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { ScrollView as GestureScrollView } from 'react-native-gesture-handler';
import Icon from 'react-native-vector-icons/MaterialIcons';
import CircularLoadingScreen from '../component/CircularLoadingScreen';
import { BootstrapColors } from '../constant/couleur';
import { ThemeContext } from '../context/ThemeContext';
import Constants from 'expo-constants';

interface EventStatistics {
  totalTickets: number;
  ticketsSold: number;
  revenue: number;
  views: number;
  firstEntryScannedTickets?: number;
  averageTicketPrice?: number;
  currency: string;
  scanners?: { id: string; name: string; scannedTickets: number; }[];
}

interface EventStatisticsProps {
  eventId: string;
  onClose: () => void;
  showCloseButton?: boolean;
}

const { width } = Dimensions.get('window');

export default function EventStatisticsScreen({ 
  eventId, 
  onClose,
  showCloseButton = true 
}: EventStatisticsProps) {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const isDarkMode = theme === BootstrapColors.black;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [canRefresh, setCanRefresh] = useState(true);
  const [statistics, setStatistics] = useState<EventStatistics | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  // Couleurs dynamiques basées sur le thème
  const backgroundColor = isDarkMode ? BootstrapColors.black : BootstrapColors.light;
  const textColor = isDarkMode ? BootstrapColors.light : BootstrapColors.black;
  const subtitleColor = isDarkMode ? BootstrapColors.light : BootstrapColors.secondary;
  const cardBackground = isDarkMode ? BootstrapColors.black : BootstrapColors.light;

  // Add this helper function within the file or import it if common
const handleApiError = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response) {
      return error.response.data.message || `Erreur du serveur (statut ${error.response.status})`;
    } else if (error.request) {
      return 'Erreur de réseau. Impossible de contacter le serveur.';
    }
  }
  return 'Une erreur inattendue est survenue.';
};

const fetchStatistics = useCallback(async () => {
    console.log('fetchStatistics called for eventId:', eventId); // Log 1
    // Simulation de chargement avec délai
    await new Promise(resolve => setTimeout(resolve, 800));

    if (typeof eventId !== 'string' || eventId.trim() === '') {
      console.log('Invalid eventId:', eventId); // Log 2
      setError(t('invalidEventId'));
      setLoading(false);
      return;
    }

    try {
      setError(null);
      
      const userToken = await AsyncStorage.getItem('userToken');
      console.log('userToken:', userToken ? 'found' : 'not found'); // Log 3
      if (!userToken) {
        throw new Error(t('userNotAuthenticated'));
      }

      const API_BASE_URL = Constants.expoConfig.extra.EXPO_PUBLIC_API_URL;
      console.log('API_BASE_URL:', API_BASE_URL); // Log 4
      if (!API_BASE_URL) {
        throw new Error(t('apiBaseUrlNotDefined'));
      }

      const apiUrl = `${API_BASE_URL}/api/dashboard/event-statistics/${eventId}`;
      console.log('Fetching from URL:', apiUrl); // Log 5
      
      const requestHeaders = {
        Authorization: `Bearer ${userToken}`,
      };
      console.log('Request Headers:', requestHeaders); // Log 9

      const response = await axios.get(apiUrl, {
        headers: requestHeaders,
      });
      
      const stats = { ...response.data, currency: response.data.currency || '' };
      console.log('API Response Stats:', stats); // Log 6

      setStatistics(stats);
      
      // Animation d'entrée des cartes
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
      
      
    } catch (error) {
      const errorMessage = t('failedToLoadStatistics'); 
      setError(errorMessage);
      console.error('Error in fetchStatistics:', error); // Log 7
    } finally {
      setLoading(false);
      setRefreshing(false);
      console.log('fetchStatistics finished. Loading:', false, 'Refreshing:', false); // Log 8
    }
  }, [eventId, t, fadeAnim, scaleAnim]);

  useEffect(() => {
    let isMounted = true;
    
    const fetchData = async () => {
      if (isMounted) {
        await fetchStatistics();
      }
    };
    
    fetchData();
    
    return () => {
      isMounted = false;
    };
  }, [fetchStatistics]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchStatistics();
  }, [fetchStatistics]);

  const handleScroll = useCallback((e: any) => {
    const y = e.nativeEvent.contentOffset?.y ?? 0;
    setCanRefresh(y <= 0);
  }, []);

  const renderStatCard = useCallback((
    label: string, 
    value: string | number, 
    icon?: string, 
    isCurrency?: boolean, 
    currencySymbol?: string, 
    currencyValue?: number
  ) => {
    const displayValue = isCurrency && currencyValue !== undefined
      ? `${currencySymbol}${currencyValue.toFixed(2)}`
      : value;

    return (
      <Animated.View 
        style={[
          styles.statisticCard, 
          { 
            backgroundColor: cardBackground,
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
        accessible={true}
        accessibilityLabel={`${label}: ${value}`}
        accessibilityRole="text"
      >
        {icon && (
          <Icon 
            name={icon} 
            size={24} 
            color={isDarkMode ? BootstrapColors.primary : BootstrapColors.primary}
            style={styles.cardIcon}
          />
        )}
        <Text 
          style={[
            styles.statisticLabel, 
            { color: isDarkMode ? BootstrapColors.light : BootstrapColors.secondary }
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {label}
        </Text>
        <Text 
          style={[
            styles.statisticValue, 
            { color: isDarkMode ? BootstrapColors.primary : BootstrapColors.primary }
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {displayValue}
        </Text>
      </Animated.View>
    );
  }, [isDarkMode, cardBackground, fadeAnim, scaleAnim, statistics?.currency]);

  if (loading && !refreshing) {
    return <CircularLoadingScreen />;
  }

  if (error && !statistics) {
    return (
      <View style={[styles.container, styles.errorContainer, { backgroundColor }]}>
        <Icon name="error-outline" size={50} color={BootstrapColors.danger} />
        <Text style={[styles.errorText, { color: textColor }]}>{error}</Text>
        <TouchableOpacity 
          style={[styles.retryButton, { backgroundColor: BootstrapColors.primary }]}
          onPress={fetchStatistics}
        >
          <Text style={styles.retryButtonText}>{t('retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

    return (
      <View style={styles.scrollViewWrapper}>
        <GestureScrollView
                style={[styles.container, { backgroundColor }]}
                // Allow nested scrolling when this screen is used inside a bottom sheet
                nestedScrollEnabled={true}
                // Let taps pass to children (good for buttons inside the scroll) and keep keyboard behaviour
                keyboardShouldPersistTaps="handled"
                // Ensure this ScrollView captures touches before the parent sheet so scrolling is reliable
                onStartShouldSetResponderCapture={() => true}
                onMoveShouldSetResponderCapture={() => true}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                // Provide a bottom padding so last items are accessible when scrolled to bottom
                // and allow content to grow so scrolling behaves consistently
                contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
                refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              enabled={canRefresh}
              tintColor={isDarkMode ? BootstrapColors.light : BootstrapColors.primary}
              colors={[BootstrapColors.primary]}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <View style={styles.titleContainer}>
                <Text style={[styles.title, { color: textColor }]}>
                  {t('eventStatistics.headerTitle')}
                </Text>
                <Text style={[styles.subtitle, { color: subtitleColor }]}>
                  {t('eventStatistics.eventId')}: {eventId.substring(0, 8)}...
                </Text>
              </View>
              
              {showCloseButton && (
                <TouchableOpacity 
                  style={styles.closeButton}
                  onPress={onClose}
                  accessibilityLabel={t('close')}
                  accessibilityRole="button"
                >
                  <Icon 
                    name="close" 
                    size={24} 
                    color={isDarkMode ? BootstrapColors.light : BootstrapColors.black}
                  />
                </TouchableOpacity>
              )}
            </View>
          </View>
  
          {statistics && (
            <View>
              <View style={styles.statisticsContainer}>
                {renderStatCard(t('eventStatistics.totalTickets'), statistics.totalTickets, 'confirmation-number')}
                {renderStatCard(t('eventStatistics.ticketsSold'), statistics.ticketsSold, 'local-offer')}
                {renderStatCard(t('eventStatistics.revenue'), statistics.revenue.toFixed(2), 'attach-money', true, statistics.currency, statistics.revenue)}
                {renderStatCard(t('eventStatistics.views'), statistics.views, 'visibility')}
                
                {statistics.firstEntryScannedTickets !== undefined && (
                  renderStatCard(
                    t('eventStatistics.firstEntryScannedTickets'), 
                    statistics.firstEntryScannedTickets, 
                    'qr-code-scanner'
                  )
                )}
                
                {statistics.averageTicketPrice !== undefined && (
                  renderStatCard(
                    t('eventStatistics.avgTicketPrice'), 
                    statistics.averageTicketPrice.toFixed(2), 
                    'money', 
                    true, 
                    statistics.currency, 
                    statistics.averageTicketPrice
                  )
                )}
              </View>

                {statistics.scanners && statistics.scanners.length > 0 && (
                  <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionTitle, { color: textColor }]}>
                      {t('eventStatistics.scannersDetails')}
                    </Text>
                    {statistics.scanners.map((scanner) => (
                      <View key={scanner.id} style={[styles.scannerCard, { backgroundColor: cardBackground }]}>
                        <Icon name="person" size={20} color={isDarkMode ? BootstrapColors.primary : BootstrapColors.primary} style={styles.scannerIcon} />
                        <Text style={[styles.scannerName, { color: textColor }]}>
                          {scanner.name}
                        </Text>
                        <Text style={[styles.scannerTickets, { color: subtitleColor }]}>
                          {t('eventStatistics.ticketsScannedBy', { count: scanner.scannedTickets })}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
                
                {statistics.totalTickets > 0 && (
                  <View style={[styles.progressContainer, { backgroundColor: isDarkMode ? 'rgba(255,255,0,0.05)' : 'rgba(0,0,0,0.03)' }]}>
                    <Text style={[styles.progressLabel, { color: textColor }]}>
                      {t('eventStatistics.salesProgress')}
                    </Text>
                    <View style={styles.progressBar}>
                      <View 
                        style={[
                          styles.progressFill, 
                          { 
                            width: `${(statistics.ticketsSold / statistics.totalTickets) * 100}%`,
                            backgroundColor: BootstrapColors.success
                          }
                        ]} 
                      />
                    </View>
                    <Text style={[styles.progressText, { color: textColor }]}>
                      {statistics.ticketsSold} / {statistics.totalTickets} ({((statistics.ticketsSold / statistics.totalTickets) * 100).toFixed(1)}%)
                    </Text>
                  </View>
                )}
            </View>
          )}
        </GestureScrollView>
      </View>
    );
  }
  
  const styles = StyleSheet.create({
    container: {
      flex: 1,
      padding: 20,
    },
    scrollViewWrapper: {
      flex: 1,
      minHeight: 1, // Pour s'assurer que le ScrollView a une hauteur pour se dimensionner
    },  header: {
    marginBottom: 15,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  titleContainer: {
    flex: 1,
    marginRight: 10,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    opacity: 0.7,
  },
  closeButton: {
    padding: 5,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statisticsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statisticCard: {
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    width: '48%',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
    minHeight: 120,
    justifyContent: 'center',
  },
  cardIcon: {
    marginBottom: 10,
  },
  statisticLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statisticValue: {
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  progressContainer: {
    width: '100%',
    borderRadius: 10,
    padding: 15,
    marginTop: 10,
  },
  progressLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  progressBar: {
    height: 10,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 5,
    overflow: 'hidden',
    marginBottom: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  progressText: {
    fontSize: 14,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    textAlign: 'center',
    marginVertical: 20,
  },
  retryButton: {
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
    marginTop: 10,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionContainer: {
    marginTop: 20,
    marginBottom: 10,
    width: '100%',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  scannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },
  scannerIcon: {
    marginRight: 10,
  },
  scannerName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
  },
  scannerTickets: {
    fontSize: 14,
    fontWeight: 'normal',
  },
});