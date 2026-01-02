import { Avatar, Icon } from '@rneui/base';
import { Image } from 'expo-image';
import { useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Dimensions, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CircularLoadingScreen from '../component/CircularLoadingScreen';
import HeadTab from '../component/HeadBack';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import eventService, { API_BASE_URL } from '../services/eventService';
import ticketService from '../services/ticketService';
import { stylesApp } from '../style/style';

const { width, height } = Dimensions.get('window');

type TicketCategory = {
  id: string | number;
  name: string;
  price: number;
  quantity: number;
  description?: string;
  features?: string[];
  model_id?: string; // Add model_id here
};

export type EventData = {
  id: string | number;
  title: string;
  image_url: string;
  start_date: string;
  end_date?: string;
  location: string;
  latitude?: number; // Added for proximity filtering
  longitude?: number; // Added for proximity filtering
  category?: string;
  currency?: string;
  description?: string;
  ticket_categories?: TicketCategory[];
};

const DetailsEventScreen = ({ route, navigation }: any) => {
  const { eventId } = route.params;
  const [event, setEvent] = useState<EventData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTickets, setSelectedTickets] = useState<{[key: string]: number}>({});
  const [showTicketSelector, setShowTicketSelector] = useState(false);
  
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const { t, i18n } = useTranslation();

  const SERVER_ROOT_URL = API_BASE_URL.replace('/api', '');

  const fetchEvent = async () => {
    setLoading(true);
    try {
      const fetchedEvent = await eventService.getEventById(eventId);
      setEvent(fetchedEvent);
        } catch (error) {
          Alert.alert(t('common.error'), t('detailsEvent.alerts.loadError'));
        } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [eventId]);

  const getCurrencySymbol = (currencyCode: string | undefined) => {
    if (!currencyCode) return t('common.defaultCurrencySymbol'); // Default to Euro
    const symbols: { [key: string]: string } = {
      XOF: 'FCFA',
      EUR: '€',
      USD: '$',
      CAD: 'C$',
    };
    return symbols[currencyCode] || currencyCode;
  };

  const updateTicketQuantity = (categoryId: string | number, quantity: number) => {
    if (!event?.ticket_categories) return;

    const category = event.ticket_categories.find((cat: TicketCategory) => cat.id === categoryId);
    if (!category) return;

    const availableTickets = category.quantity;
    const newQuantity = Math.max(0, Math.min(quantity, availableTickets));
    
    const newSelectedTickets = {
      ...selectedTickets,
      [categoryId]: newQuantity
    };

    if (newQuantity === 0) {
      delete newSelectedTickets[categoryId];
    }

    setSelectedTickets(newSelectedTickets);
  };

  const getTotalPrice = () => {
    if (!event?.ticket_categories) return 0;
    
    return Object.entries(selectedTickets).reduce((total, [categoryId, quantity]) => {
      const category = event.ticket_categories?.find((cat: TicketCategory) => cat.id.toString() === categoryId);
      return total + (category?.price || 0) * quantity;
    }, 0);
  };

  const getTotalTickets = () => {
    return Object.values(selectedTickets).reduce((sum, quantity) => sum + quantity, 0);
  };

  const handlePurchase = async () => {
    if (getTotalTickets() === 0) {
      Alert.alert(t('common.error'), t('detailsEvent.alerts.selectAtLeastOneTicket'));
      return;
    }

    if (!event) {
      Alert.alert(t('common.error'), t('detailsEvent.alerts.eventNotAvailable'));
      return;
    }

    setLoading(true); // Start loading when purchase begins

    try {
      const purchasePromises = Object.entries(selectedTickets).map(async ([categoryId, quantity]) => {
        const category = event.ticket_categories?.find((cat: TicketCategory) => cat.id.toString() === categoryId);
        if (!category) {
          console.warn(`Category with ID ${categoryId} not found.`);
          return;
        }

        // Create 'quantity' number of tickets for this category
        for (let i = 0; i < quantity; i++) {
          await ticketService.createTicket({
            event_id: event.id as number, 
            ticket_type: category.name, 
          });
        }
      });

      await Promise.all(purchasePromises);

      // Re-fetch event details to update available ticket quantities
      await fetchEvent();

      Alert.alert(
        t('detailsEvent.alerts.purchaseSuccessTitle'),
        t('detailsEvent.alerts.purchaseSuccessMessage', { totalTickets: getTotalTickets(), totalPrice: getTotalPrice(), currencySymbol: getCurrencySymbol(event.currency), eventTitle: event.title }),
        [
          { text: t('common.ok'), onPress: () => navigation.navigate('MyTickets' as never) }
        ]
      );
    } catch (error: any) {
  
      Alert.alert(t('detailsEvent.alerts.purchaseErrorTitle'), error.message || t('detailsEvent.alerts.purchaseErrorMessage'));
    } finally {
      setLoading(false); // Stop loading after purchase attempt
    }
  };

  const handleOpenMap = () => {
    if (event?.location) {
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(event.location)}`;
      Linking.openURL(url).catch(err => {});
    } else {
      Alert.alert(t('common.information'), t('detailsEvent.alerts.locationNotSpecified'));
    }
  };

  if (loading) {
    return <CircularLoadingScreen />;
  }

  if (!event) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: currentTheme.backgroundColor }}>
        <Text style={{ color: currentTheme.textColor }}>{t('detailsEvent.loadErrorScreen')}</Text>
      </View>
    );
  }

const formatDate = (dateString: string) => {
    if (!dateString) return { date: t('detailsEvent.dateNotAvailable'), time: t('detailsEvent.timeNotAvailable') };
    
    const parsedDate = dateString ? new Date(dateString) : null;
    
    if (!parsedDate || isNaN(parsedDate.getTime())) {
      return { date: t('evenement.dateNotAvailable'), time: t('evenement.timeNotAvailable') };
    }

    return {
      date: new Intl.DateTimeFormat(i18n.language, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(parsedDate),
      time: new Intl.DateTimeFormat(i18n.language, { hour: '2-digit', minute: '2-digit' }).format(parsedDate),
    };
  };
  
  const { date: formattedStartDate, time: formattedStartTime } = formatDate(event.start_date);
  const { date: formattedEndDate, time: formattedEndTime } = event.end_date ? formatDate(event.end_date) : { date: null, time: null };

  const isPast = event && (
    (event.end_date && new Date(event.end_date) < new Date()) ||
    (!event.end_date && new Date(event.start_date) < new Date())
  );



  const imageSource = event.image_url 
    ? { uri: `${SERVER_ROOT_URL}${event.image_url}` } 
    : require('../../assets/images/splash-icon.png');
  
  const currencySymbol = getCurrencySymbol(event.currency);

  return (
    <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <HeadTab title={event.title} />
     
      <View style={styles.scrollContainer}>
        <ScrollView 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[ 
            styles.scrollContent,
            { paddingBottom: getTotalTickets() > 0 ? 120 : 80 }
          ]}
        >
          <View style={styles.imageContainer}>
            <Image 
              source={imageSource} 
              style={styles.image}
              contentFit="cover"
            />
            <View style={[styles.inviter, { backgroundColor: currentTheme.backgroundColor }]}>
              <View style={styles.inviterContent}>
                <View style={styles.avatarsContainer}>
                  <Avatar
                    size={40}
                    rounded
                    source={{ uri: "https://randomuser.me/api/portraits/men/36.jpg" }}
                  />
                  <Avatar
                    size={40}
                    rounded
                    source={{ uri: "https://randomuser.me/api/portraits/women/36.jpg" }}
                    containerStyle={styles.avatarOverlap}
                  />
                  <Avatar
                    size={40}
                    rounded
                    source={{ uri: "https://randomuser.me/api/portraits/men/37.jpg" }}
                    containerStyle={styles.avatarOverlap}
                  />
                  <Text style={[styles.inviterText, { color: currentTheme.textColor }]}>{t('detailsEvent.inviterCount', { count: 20 })}</Text>
                </View>
                <TouchableOpacity style={styles.inviteButton}>
                  <Text style={stylesApp.buttonText}>{t('common.invite')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
          
          <View style={styles.contentContainer}>
            <Text style={[styles.eventTitle, { color: currentTheme.textColor }]}>
              {event.title}
            </Text>
            
            <View style={styles.info}>
              <View style={[styles.infoIcone, { backgroundColor: currentTheme.headerColor }]}>
                <Icon
                  name="calendar"
                  color={currentTheme.headerTextColor}
                  size={20}
                  type="ionicon"
                />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={[styles.infoTitle, { color: currentTheme.textColor }]}>
                  {formattedStartDate}
                </Text>
                <Text style={[styles.infoSubtitle, { color: currentTheme.textColor }]}>
                  {t('detailsEvent.startDatePrefix')} {formattedStartTime}
                  {formattedEndDate && `${t('detailsEvent.endDatePrefix')} ${formattedEndTime}`}
                </Text>
              </View>
            </View>
            
            
            <TouchableOpacity onPress={handleOpenMap} style={styles.info}>
              <View style={[styles.infoIcone, { backgroundColor: currentTheme.headerColor }]}>
                <Icon
                  name="map-marker-radius"
                  color={currentTheme.headerTextColor}
                  size={25}
                  type="material-community"
                />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={[styles.infoTitle, { color: BootstrapColors.primary }]}>
                  {event.location || t('detailsEvent.locationNotSpecified')}
                </Text>
              </View>
            </TouchableOpacity>

            {event.category && (
              <View style={styles.info}>
                <View style={[styles.infoIcone, { backgroundColor: currentTheme.headerColor }]}>
                  <Icon
                    name="tag"
                    color={currentTheme.headerTextColor}
                    size={20}
                    type="material-community"
                  />
                </View>
                <View style={styles.infoTextContainer}>
                  <Text style={[styles.infoTitle, { color: currentTheme.textColor }]}>
                    {event.category}
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View style={styles.descriptionContainer}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>{t('detailsEvent.moreInformation')}</Text>
            <Text style={[styles.description, { color: currentTheme.textColor }]}>
              {event.description || t('detailsEvent.noDescriptionAvailable')}
            </Text>
          </View>

          {event.ticket_categories && event.ticket_categories.length > 0 && (
            isPast ? (
              <View style={[styles.ticketSection, { backgroundColor: theme === 'light' ? BootstrapColors.light : currentTheme.backgroundColor }]}>
                <Text style={[styles.ticketSectionTitle, { color: currentTheme.textColor }]}>
                  {t('detailsEvent.ticketing')}
                </Text>
                <Text style={{ color: currentTheme.textColor, textAlign: 'center', marginVertical: 20 }}>
                  {t('detailsEvent.ticketingNotAvailable')}
                </Text>
              </View>
            ) : (
            <View style={[styles.ticketSection, { backgroundColor: theme === 'light' ? BootstrapColors.light : currentTheme.backgroundColor }]}>
              <Text style={[styles.ticketSectionTitle, { color: currentTheme.textColor }]}>
                {t('detailsEvent.ticketing')}
              </Text>
              
              <TouchableOpacity 
                style={[styles.ticketSelectorToggle, { 
                  backgroundColor: theme === 'light' ? BootstrapColors.light : '#343a40',
                  borderColor: theme === 'light' ? BootstrapColors.default : '#495057'
                }]}
                onPress={() => setShowTicketSelector(!showTicketSelector)}
              >
                <Text style={[styles.ticketSelectorToggleText, { color: BootstrapColors.primary }]}>
                  {showTicketSelector ? t('detailsEvent.hideTickets') : t('detailsEvent.viewAvailableTickets')}
                </Text>
                <Icon
                  name={showTicketSelector ? "chevron-up" : "chevron-down"}
                  type="material-community"
                  color={BootstrapColors.primary}
                  size={20}
                />
              </TouchableOpacity>

              {showTicketSelector && (
                <View style={styles.ticketCategoriesContainer}>
                  {event.ticket_categories.map((category: TicketCategory) => {
                    const availableTickets = category.quantity;
                    const currentQuantity = selectedTickets[category.id] || 0;
                    
                    return (
                      <View key={category.id} style={[styles.ticketCategory, { 
                        backgroundColor: theme === 'light' ? BootstrapColors.light : '#343a40',
                        borderColor: theme === 'light' ? BootstrapColors.default : '#495057'
                      }]}>
                        <View style={styles.ticketHeader}>
                          <View style={styles.ticketInfo}>
                            <Text style={[styles.ticketName, { color: currentTheme.textColor }]}>
                              {category.name}
                            </Text>
                            <Text style={styles.ticketPrice}>
                              {category.price === 0 ? t('detailsEvent.free') : `${category.price} ${currencySymbol}`}
                            </Text>
                            <Text style={[styles.ticketDescription, { color: currentTheme.textColor }]}>
                              {category.description || ''}
                            </Text>
                          </View>
                          
                          <View style={styles.quantitySelector}>
                            <TouchableOpacity 
                              style={[ 
                                styles.quantityButton,
                                currentQuantity <= 0 && styles.quantityButtonDisabled
                              ]}
                              onPress={() => updateTicketQuantity(category.id, currentQuantity - 1)}
                              disabled={currentQuantity <= 0}
                            >
                              <Icon name="minus" type="material-community" size={16} color={BootstrapColors.light} />
                            </TouchableOpacity>
                            
                            <Text style={styles.quantityText}>
                              {currentQuantity}
                            </Text>
                            
                            <TouchableOpacity 
                              style={[ 
                                styles.quantityButton,
                                currentQuantity >= availableTickets && styles.quantityButtonDisabled
                              ]}
                              onPress={() => updateTicketQuantity(category.id, currentQuantity + 1)}
                              disabled={currentQuantity >= availableTickets}
                            >
                              <Icon name="plus" type="material-community" size={16} color={BootstrapColors.light} />
                            </TouchableOpacity>
                          </View>
                        </View>
                        
                        <Text style={styles.availabilityText}>
                          {t('detailsEvent.availability_other', { count: availableTickets })}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              )}

              {getTotalTickets() > 0 && (
                <View style={[styles.selectionSummary, { backgroundColor: currentTheme.headerColor }]}>
                  <Text style={[styles.summaryText, { color: currentTheme.headerTextColor }]}>
                    {t('detailsEvent.selectedTickets_other', { count: getTotalTickets() })}
                  </Text>
                  <Text style={[styles.totalPrice, { color: currentTheme.headerTextColor }]}>
                    {t('detailsEvent.totalPrefix')} {getTotalPrice()} {currencySymbol}
                  </Text>
                </View>
              )}
            </View>
            )
          )}
        </ScrollView>
      </View>

      {!isPast && (
      <View style={[ 
        styles.footer,
        {
          height: getTotalTickets() > 0 ? 100 : 80,
          backgroundColor: currentTheme.backgroundColor,
          borderTopColor: theme === 'light' ? BootstrapColors.default : '#495057'
        }
      ]}>
        <TouchableOpacity 
          style={[ 
            styles.purchaseButton,
            { opacity: getTotalTickets() > 0 ? 1 : 0.6 }
          ]}
          onPress={handlePurchase}
          disabled={getTotalTickets() === 0}
        >
          <View style={styles.purchaseButtonContent}>
            <View>
              <Text style={styles.purchaseButtonText}>
                {getTotalTickets() > 0 ? t('detailsEvent.proceedToPayment') : t('detailsEvent.selectTickets')}
              </Text>
              {getTotalTickets() > 0 && (
                <Text style={styles.purchaseButtonSubtext}>
                  {t('detailsEvent.ticket_other', { count: getTotalTickets() })} • {getTotalPrice()} {currencySymbol}
                </Text>
              )}
            </View>
            <Icon
              name="arrow-right"
              color={BootstrapColors.light}
              size={25}
              type="feather"
            />
          </View>
        </TouchableOpacity>
      </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 250,
  },
  inviter: {
    borderRadius: 60,
    position: 'absolute',
    bottom: -30,
    width: '88%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    height: 70,
    justifyContent: 'center',
  },
  inviterContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  avatarsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarOverlap: {
    marginLeft: -15,
  },
  inviterText: {
    marginLeft: 10,
    fontSize: 12,
    fontWeight: '500',
  },
  inviteButton: {
    backgroundColor: BootstrapColors.success,
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentContainer: {
    paddingHorizontal: 20,
    marginTop: 50,
    marginBottom: 20,
  },
  eventTitle: {
    fontWeight: 'bold',
    fontSize: 24,
    marginBottom: 20,
    lineHeight: 28,
  },
  infoIcone: {
    padding: 5,
    justifyContent: 'center',
    alignItems: 'center',
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 12,
  },
  info: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoTitle: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  infoSubtitle: {
    fontSize: 14,
    marginTop: 2,
  },
  descriptionContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontWeight: 'bold',
    fontSize: 18,
    marginBottom: 12,
  },
  description: {
    textAlign: 'justify',
    fontSize: 14,
    lineHeight: 22,
  },
  ticketSection: {
    padding: 20,
    marginHorizontal: 10,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  ticketSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  ticketSelectorToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
  },
  ticketSelectorToggleText: {
    fontWeight: '600',
    fontSize: 16,
  },
  ticketCategoriesContainer: {
    marginTop: 15,
  },
  ticketCategory: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  ticketInfo: {
    flex: 1,
    marginRight: 15,
  },
  ticketName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  ticketPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: BootstrapColors.primary,
    marginBottom: 8,
  },
  ticketDescription: {
    fontSize: 14,
    marginBottom: 8,
    lineHeight: 18,
  },
  featuresList: {
    marginTop: 5,
  },
  featureText: {
    fontSize: 12,
    marginBottom: 2,
    lineHeight: 16,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: BootstrapColors.primary,
    borderRadius: 25,
    padding: 8,
  },
  quantityButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityButtonDisabled: {
    opacity: 0.4,
  },
  quantityText: {
    color: BootstrapColors.light,
    fontWeight: 'bold',
    marginHorizontal: 12,
    fontSize: 16,
    minWidth: 20,
    textAlign: 'center',
  },
  availabilityText: {
    fontSize: 12,
    color: BootstrapColors.success,
    marginTop: 10,
    fontWeight: '500',
    textAlign: 'center',
  },
  selectionSummary: {
    padding: 16,
    borderRadius: 10,
    marginTop: 15,
    borderLeftWidth: 4,
    borderLeftColor: BootstrapColors.primary,
  },
  summaryText: {
    fontWeight: '500',
    fontSize: 14,
  },
  totalPrice: {
    fontWeight: 'bold',
    fontSize: 18,
    marginTop: 5,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    justifyContent: 'center',
  },
  purchaseButton: {
    width: '100%',
    backgroundColor: BootstrapColors.primary,
    borderRadius: 12,
    padding: 16,
  },
  purchaseButtonContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  purchaseButtonText: {
    color: BootstrapColors.light,
    fontWeight: 'bold',
    fontSize: 16,
  },
  purchaseButtonSubtext: {
    color: BootstrapColors.light,
    fontSize: 12,
    marginTop: 4,
    opacity: 0.9,
  },
});

export default DetailsEventScreen;
