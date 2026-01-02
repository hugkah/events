import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import QRCode from 'react-native-qrcode-svg';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { parseLocalizedDate } from './../ticketModels';

// Réutilisation des types de props existants
type TicketProps = {
  name: string;
  photo: any;
  ticketType: string;
  event: string;
  date: string;
  time: string;
  location: string;
  ticketId: string;
};

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.9;
// Hauteur légèrement augmentée pour mieux intégrer les informations
const CARD_HEIGHT = CARD_WIDTH * 0.6; 

const MinimalTicket: React.FC<TicketProps> = ({ 
  name, photo, ticketType, event, date, time, location, ticketId 
}) => {
  const { t, i18n } = useTranslation();
  const isVIP = ticketType === 'VIP';
  
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = savedScale.value * e.scale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = savedTranslateX.value + e.translationX;
        translateY.value = savedTranslateY.value + e.translationY;
      }
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onStart(() => {
      if (scale.value !== 1 || translateX.value !== 0 || translateY.value !== 0) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

  const composedGesture = Gesture.Simultaneous(pinchGesture, panGesture, doubleTap);
  
  // Utilisation d'une couleur d'accentuation en fonction du type
  const accentColor = isVIP ? '#C6A700' : '#4A90E2'; 

  const parsedDate = parseLocalizedDate(date, i18n.language);
  let formattedDate: string;
  if (parsedDate) {
    if (i18n.language.startsWith('en')) { // For English, format as YYYY/MM/DD
      formattedDate = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(parsedDate);
      formattedDate = formattedDate.replace(/-/g, '/'); // Replace hyphens with slashes
    } else { // Default to French format (DD/MM/YYYY)
      formattedDate = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(parsedDate);
    }
  } else {
    formattedDate = t('ticket.unknownDate');
  }

  // For time, it's safer to parse with a dummy date if 'time' is just "HH:MM"
  const parsedTime = new Date(`2000-01-01T${time}`);
  const formattedTime = !isNaN(parsedTime.getTime()) 
    ? new Intl.DateTimeFormat(i18n.language, { hour: 'numeric', minute: 'numeric' }).format(parsedTime) 
    : ''; // Empty string or a specific placeholder for invalid time


  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        {/* CARD CONTAINER : Le ticket lui-même */}
        <View style={styles.cardContainer}>
          
          {/* Section gauche - Informations principales et LIGNE POINTILLÉE */}
          <View style={[styles.leftSection, { borderColor: accentColor }]}>
            
            {/* En-tête du type de ticket */}
            <View style={styles.typeHeader}>
              <Text style={[styles.eventTitle, { color: accentColor }]}>{event}</Text>
              <Text style={styles.ticketType}>
                {isVIP ? t('ticket.type.vip') : t('ticket.type.standard')} {t('ticket.minimal.ticketSuffix')}
              </Text>
            </View>
            
            {/* Informations en colonne (Utilisation des données réelles) */}
            <View style={styles.infoGrid}>
              <InfoRow label={t('ticket.minimal.date')} value={formattedDate} accentColor={accentColor} />
              <InfoRow label={t('ticket.minimal.time')} value={formattedTime} accentColor={accentColor} />
              <InfoRow label={t('ticket.minimal.location')} value={location} accentColor={accentColor} />
            </View>
          </View>
          
          {/* Section droite - Talon et QR Code */}
          <View style={styles.rightSection}>
            <Text style={styles.idLabel}>{t('ticket.minimal.id')} {ticketId}</Text>
            <View style={styles.qrContainer}>
              <QRCode
                value={ticketId}
                size={CARD_WIDTH * 0.28} // Taille ajustée pour le talon
                backgroundColor="transparent"
                color="#000000"
              />
            </View>
            <Text style={styles.userName}>{name}</Text>
          </View>
          
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

// Composant InfoRow mis à jour pour accepter une couleur d'accentuation
const InfoRow: React.FC<{ label: string; value: string; accentColor: string }> = ({ label, value, accentColor }) => (
  <View style={styles.infoRow}>
    <Text style={[styles.infoLabel, { color: accentColor }]}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 20,
    backgroundColor: '#174308ff'
  },
  cardContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    flexDirection: 'row',
    backgroundColor: '#753e8fff', // Fond blanc pour l'effet ticket
    borderRadius: 12, // Coins plus arrondis
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 12,
  },
  leftSection: {
    flex: 3, // Prend 3/4 de la largeur
    backgroundColor: '#F7F7F7',
    padding: 20,
    justifyContent: 'space-between',
    // Ligne pointillée : borderRightStyle est la clé
    borderRightWidth: 2, 
 //   borderRightStyle: 'dashed', 
    // La couleur de bordure sera définie dynamiquement dans le composant
  },
  rightSection: {
    flex: 1, // Prend 1/4 (le talon)
    backgroundColor: '#639529ff',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: 15,
    paddingHorizontal: 5,
  },

  // Style de l'en-tête (Gauche)
  typeHeader: {
    marginBottom: 10,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  ticketType: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
    letterSpacing: 1.5,
  },

  // Style de la grille d'informations (Gauche)
  infoGrid: {
    paddingTop: 10,
  },
  infoRow: {
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '600',
    // La couleur sera définie dynamiquement
    letterSpacing: 1,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333', // Texte foncé sur fond clair
  },

  // Style du Talon (Droite)
  idLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#666666',
    textAlign: 'center',
    marginBottom: 5,
  },
  qrContainer: {
    backgroundColor: '#FFFFFF',
    padding: 5,
    borderRadius: 4,
  },
  userName: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'center',
    marginTop: 10,
  },
});

export default React.memo(MinimalTicket);