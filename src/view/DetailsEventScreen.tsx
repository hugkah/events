import { Avatar, Icon } from '@rneui/base';
import { format } from 'date-fns';
import React, { useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import HeadTab from '../component/HeadBack';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import { stylesApp } from '../style/style';
import { eventsData } from '../constant/constant'; // Import eventsData

const { width, height } = Dimensions.get('window');

type TicketCategory = {
  id: string;
  name: string;
  price: number;
  description: string;
  availableQuantity: number;
  soldQuantity: number;
  features: string[];
};

// Simplified EventData type to match mock data
type EventData = {
  id: string;
  nom: string; // Corresponds to title in Firestore
  image: string; // Corresponds to imageUrl in Firestore
  date: string;
  adresse: string; // Corresponds to location in Firestore
  categorie?: string; // Corresponds to category in Firestore
  description?: string;
  liked?: boolean; // From mock data
  // Add a default ticket category for mock data
  ticketCategories?: TicketCategory[];
};

const DetailsEventScreen = ({ route, navigation }: any) => {
  const { eventId } = route.params;
  const [event, setEvent] = useState<EventData | null>(null);
  const [selectedTickets, setSelectedTickets] = useState<{[key: string]: number}>({});
  const [showTicketSelector, setShowTicketSelector] = useState(false);
  
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  useEffect(() => {
    // Find the event from mock data
    const foundEvent = eventsData.find(e => e.id === eventId);

    if (foundEvent) {
      // Map mock data to EventData structure, adding a default ticket category
      setEvent({
        id: foundEvent.id,
        nom: foundEvent.nom,
        image: foundEvent.image,
        date: foundEvent.date,
        adresse: foundEvent.adresse,
        categorie: foundEvent.categorie,
        description: "Ceci est une description d'événement simulée pour " + foundEvent.nom + ".",
        liked: foundEvent.liked,
        ticketCategories: [
          {
            id: 'standard',
            name: 'Standard',
            price: 25,
            description: 'Accès général à l\'événement',
            availableQuantity: 100,
            soldQuantity: 0,
            features: ['Accès à toutes les zones publiques']
          },
          {
            id: 'vip',
            name: 'VIP',
            price: 75,
            description: 'Accès VIP avec avantages exclusifs',
            availableQuantity: 20,
            soldQuantity: 0,
            features: ['Accès prioritaire', 'Zone VIP', 'Boissons gratuites']
          }
        ]
      });
    } else {
      Alert.alert('Erreur', 'Événement non trouvé dans les données simulées.');
    }
  }, [eventId]);

  const updateTicketQuantity = (categoryId: string, quantity: number) => {
    if (!event?.ticketCategories) return;

    const category = event.ticketCategories.find((cat: TicketCategory) => cat.id === categoryId);
    if (!category) return;

    const availableTickets = category.availableQuantity - category.soldQuantity;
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
    if (!event?.ticketCategories) return 0;
    
    return Object.entries(selectedTickets).reduce((total, [categoryId, quantity]) => {
      const category = event.ticketCategories?.find((cat: TicketCategory) => cat.id === categoryId);
      return total + (category?.price || 0) * quantity;
    }, 0);
  };

  const getTotalTickets = () => {
    return Object.values(selectedTickets).reduce((sum, quantity) => sum + quantity, 0);
  };

  const handlePurchase = async () => {
    if (getTotalTickets() === 0) {
      Alert.alert('Erreur', 'Veuillez sélectionner au moins un ticket');
      return;
    }

    if (!event) {
      Alert.alert('Erreur', 'Événement non disponible');
      return;
    }

    // Simulate a successful purchase
    Alert.alert(
      'Achat simulé réussi',
      `Vous avez "acheté" ${getTotalTickets()} ticket(s) pour un total de ${getTotalPrice()} € pour l\'événement "${event.nom}".`,
      [
        { text: 'OK', onPress: () => navigation.navigate('MyTickets' as never) }
      ]
    );
  };

  if (!event) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: currentTheme.backgroundColor }}>
        <Text style={{ color: currentTheme.textColor }}>Chargement de l\'événement...</Text>
      </View>
    );
  }

  // Gestion sécurisée de la date
  let formattedDate = 'Date non disponible';
  let formattedTime = 'Heure non disponible';
  
  // For mock data, date is a string like '15 NOV'
  formattedDate = event.date;
  formattedTime = 'Heure non spécifiée'; // Mock time

  const ticketCategories: TicketCategory[] = event.ticketCategories && event.ticketCategories.length > 0
    ? event.ticketCategories
    : [
      {
        id: 'default',
        name: 'General',
        price: 0, // Default price for mock
        description: 'Accès général à l\'événement',
        availableQuantity: 100,
        soldQuantity: 0,
        features: ['Accès à l\'événement']
      }
    ];

  return (
    <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <HeadTab title={event.nom} />
     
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
              source={event.image || require('../../assets/images/splash-icon.png')} 
              style={styles.image}
              resizeMode="cover"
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
                    source={{ uri: "https://randomuser.me/api/portraits/men/36.jpg" }}
                    containerStyle={styles.avatarOverlap}
                  />
                  <Avatar
                    size={40}
                    rounded
                    source={{ uri: "https://randomuser.me/api/portraits/men/36.jpg" }}
                    containerStyle={styles.avatarOverlap}
                  />
                  <Text style={[styles.inviterText, { color: currentTheme.textColor }]}>+ 20 inscrits</Text>
                </View>
                <TouchableOpacity style={styles.inviteButton}>
                  <Text style={stylesApp.buttonText}>INVITER</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
          
          <View style={styles.contentContainer}>
            <Text style={[styles.eventTitle, { color: currentTheme.textColor }]}>
              {event.nom}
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
                  {formattedDate}
                </Text>
                <Text style={[styles.infoSubtitle, { color: currentTheme.textColor }]}>
                  {formattedTime}
                </Text>
              </View>
            </View>
            
            <View style={styles.info}>
              <View style={[styles.infoIcone, { backgroundColor: currentTheme.headerColor }]}>
                <Icon
                  name="map-marker-radius"
                  color={currentTheme.headerTextColor}
                  size={25}
                  type="material-community"
                />
              </View>
              <View style={styles.infoTextContainer}>
                <Text style={[styles.infoTitle, { color: currentTheme.textColor }]}>
                  {event.adresse || 'Lieu non spécifié'}
                </Text>
              </View>
            </View>

            {event.categorie && (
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
                    {event.categorie}
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View style={styles.descriptionContainer}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>
              Plus d\'informations
            </Text>
            <Text style={[styles.description, { color: currentTheme.textColor }]}>
              {event.description || "Aucune description disponible."}
            </Text>
          </View>

          <View style={[styles.ticketSection, { backgroundColor: theme === 'light' ? BootstrapColors.light : currentTheme.backgroundColor }]}>
            <Text style={[styles.ticketSectionTitle, { color: currentTheme.textColor }]}>
              Billeterie
            </Text>
            
            <TouchableOpacity 
              style={[styles.ticketSelectorToggle, { 
                backgroundColor: theme === 'light' ? BootstrapColors.light : '#343a40',
                borderColor: theme === 'light' ? BootstrapColors.default : '#495057'
              }]}
              onPress={() => setShowTicketSelector(!showTicketSelector)}
            >
              <Text style={[styles.ticketSelectorToggleText, { color: BootstrapColors.primary }]}>
                {showTicketSelector ? 'Masquer les billets' : 'Voir les billets disponibles'}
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
                {ticketCategories.map((category: TicketCategory) => {
                  const availableTickets = category.availableQuantity - category.soldQuantity;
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
                            {category.price === 0 ? 'GRATUIT' : `${category.price} €`}
                          </Text>
                          <Text style={[styles.ticketDescription, { color: currentTheme.textColor }]}>
                            {category.description}
                          </Text>
                          
                          {category.features && category.features.length > 0 && (
                            <View style={styles.featuresList}>
                              {category.features.map((feature, index) => (
                                <Text key={index} style={[styles.featureText, { color: currentTheme.textColor }]}>
                                  • {feature}
                                </Text>
                              ))}
                            </View>
                          )}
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
                        {availableTickets} place{availableTickets > 1 ? 's' : ''} disponible{availableTickets > 1 ? 's' : ''}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}

            {getTotalTickets() > 0 && (
              <View style={[styles.selectionSummary, { backgroundColor: currentTheme.headerColor }]}>
                <Text style={[styles.summaryText, { color: currentTheme.headerTextColor }]}>
                  {getTotalTickets()} billet{getTotalTickets() > 1 ? 's' : ''} sélectionné{getTotalTickets() > 1 ? 's' : ''}
                </Text>
                <Text style={[styles.totalPrice, { color: currentTheme.headerTextColor }]}>
                  Total : {getTotalPrice()} €
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>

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
                {getTotalTickets() > 0 ? 'PROCÉDER AU PAIEMENT' : 'SÉLECTIONNER DES BILLETS'}
              </Text>
              {getTotalTickets() > 0 && (
                <Text style={styles.purchaseButtonSubtext}>
                  {getTotalTickets()} billet{getTotalTickets() > 1 ? 's' : ''} • {getTotalPrice()} €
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
