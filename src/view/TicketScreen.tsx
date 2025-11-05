import { RouteProp } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Dimensions, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import QRCode from 'react-native-qrcode-svg';

// --- TYPES ---
type TicketScreenRouteProp = RouteProp<{
  TicketDetails: {
    name: string;
    photo: string;
    ticketType: string;
    event: string;
    date: string;
    location: string;
    ticketId: string;
  };
}, 'TicketDetails'>;

type Props = {
  route: TicketScreenRouteProp;
};

// --- DIMENSIONS ---
const { width, height } = Dimensions.get('window');
const CARD_WIDTH = width * 0.85;
const CARD_HEIGHT = CARD_WIDTH * 0.63; // Ratio ajusté pour ce design

// --- COMPOSANT PRINCIPAL ---
const TicketScreen = ({ route }: Props) => {
  // Décommenter pour les tests si route.params n'est pas disponible
  // const defaultParams = {
  //   name: 'Gérard Larcher',
  //   photo: 'https://via.placeholder.com/150',
  //   ticketType: 'VIP',
  //   event: 'Conférence Tech 2025',
  //   date: '10 DÉCEMBRE 2025',
  //   location: 'Palais des Congrès',
  //   ticketId: 'A1B2-C3D4-E5F6-G7H8',
  // };
  // const { name, photo, ticketType, event, date, location, ticketId } = route.params || defaultParams;
  
  const { name, photo, ticketType, event, date, location, ticketId } = route.params;

  const isVIP = ticketType === 'VIP';

  const gradientColors: readonly [string, string] = isVIP
    ? ['#FFD700', '#FFA500']
    : ['#4682B4', '#6A5ACD'];

  const primaryColor = isVIP ? '#8B4513' : '#2C3E50';
  const secondaryColor = isVIP ? '#DAA520' : '#3498DB';

  // --- SOUS-COMPOSANTS ---

  // Composant pour l'effet étoilé (utilisé pour les petites étoiles décoratives)
  const StarIcon = () => (
    <Text style={styles.starIcon}>★</Text>
  );



  // Motif de fond anti-copie (micro-texte)
  const SecurityBackground = () => (
    <View style={styles.securityBackground}>
      <Text style={styles.microText}>
        {Array(50).fill(`SECURE-TICKET-${ticketId}-${event.replace(/\s/g, '-')}`).join(' • ')}
      </Text>
    </View>
  );

  // Badge dynamique avec style étoilé et brillant (étiquette)
  const TicketBadge = () => (
    <View style={styles.badgeContainer}>
      <LinearGradient
        colors={isVIP ? ['#FFD700', '#FFA500', '#FFD700'] : ['#C0C0C0', '#E8E8E8', '#C0C0C0']}
        style={styles.badgeGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Effet de brillance */}
        <View style={styles.shineEffect} />
        
        {/* Étoiles autour du badge pour VIP */}
        {isVIP && (
          <>
            <View style={[styles.star, styles.star1]}><StarIcon /></View>
            <View style={[styles.star, styles.star2]}><StarIcon /></View>
            <View style={[styles.star, styles.star3]}><StarIcon /></View>
            <View style={[styles.star, styles.star4]}><StarIcon /></View>
          </>
        )}
        
        <View style={[
          styles.badgeContent,
          { backgroundColor: isVIP ? 'rgba(255, 215, 0, 0.9)' : 'rgba(192, 192, 192, 0.9)' }
        ]}>
          <Text style={[
            styles.badgeText,
            { color: isVIP ? '#8B4513' : '#2C3E50' }
          ]}>
            {ticketType}
          </Text>
          {isVIP && <StarIcon />}
        </View>
      </LinearGradient>
    </View>
  );

  // --- RENDER ---
  return (
    <SafeAreaView style={styles.safeArea}>
      <LinearGradient
        colors={['#f8f9fa', '#e9ecef']}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.cardContainer}>
          {/* Motif de fond anti-copie */}
          <SecurityBackground />





          {/* En-tête de la carte */}
          <LinearGradient
            colors={gradientColors}
            style={styles.cardHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.cardTitle}>CARTE PARTICIPANT</Text>
            <Text style={styles.cardSubtitle}>{event}</Text>
          </LinearGradient>

          {/* Corps de la carte */}
          <View style={styles.cardBody}>
            {/* Section gauche - Photo et informations personnelles */}
            <View style={styles.leftSection}>
              <View style={styles.nameAbovePhotoContainer}>
                <Text style={[styles.nameAbovePhotoText, { color: primaryColor }]}>{name.toUpperCase()}</Text>
              </View>
              <View style={[styles.photoContainer, { borderColor: primaryColor }]}>
                <Image 
                  source={{ uri: photo }} 
                  style={styles.identityPhoto} 
                />
                <View style={[
                  styles.photoBadge,
                  { backgroundColor: isVIP ? '#FFD700' : '#C0C0C0' }
                ]}>
                  <Text style={[
                    styles.photoBadgeText,
                    { color: isVIP ? '#8B4513' : '#2C3E50' }
                  ]}>
                    {isVIP ? '★' : '●'}
                  </Text>
                </View>
              </View>
              

            </View>

            {/* Séparateur vertical avec motif */}
            <View style={styles.separatorContainer}>
              <View style={[styles.separator, { backgroundColor: primaryColor }]} />
              {isVIP && (
                <>
                  <View style={[styles.separatorStar, styles.separatorStar1]}><StarIcon /></View>
                  <View style={[styles.separatorStar, styles.separatorStar2]}><StarIcon /></View>
                </>
              )}
            </View>

            {/* Section droite - Détails de l'événement et QR Code */}
            <View style={styles.rightSection}>
              <View style={styles.eventInfo}>
                <Text style={[styles.eventLabel, { color: primaryColor }]}>ÉVÉNEMENT</Text>
                <Text style={[styles.eventValue, { color: primaryColor }]}>{event}</Text>
                
                <Text style={[styles.eventLabel, { color: primaryColor }]}>DATE</Text>
                <Text style={[styles.eventValue, { color: primaryColor }]}>{date}</Text>
                
                <Text style={[styles.eventLabel, { color: primaryColor }]}>LIEU</Text>
                <Text style={[styles.eventValue, { color: primaryColor }]}>{location}</Text>
                
                <Text style={[styles.eventLabel, { color: primaryColor }]}>ID TICKET</Text>
                <Text style={[styles.eventValue, { color: primaryColor }]}>{ticketId}</Text>
                
                {/* NOM retiré de cette section car maintenant affiché dans la section gauche */}
              </View>

              {/* QR Code avec cadre spécial */}
              <View style={styles.qrSection}>
                <LinearGradient
                  colors={isVIP ? ['#FFD700', '#FFA500'] : ['#4682B4', '#6A5ACD']}
                  style={styles.qrFrame}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={styles.qrContainer}>
                    <QRCode
                      value={ticketId}
                      size={CARD_WIDTH * 0.18} // Taille ajustée
                      backgroundColor="#FFFFFF"
                      color={primaryColor}
                    />
                  </View>
                </LinearGradient>
                <Text style={[styles.qrText, { color: primaryColor }]}>
                  {isVIP ? '★ SCAN VIP ★' : 'SCAN ME'}
                </Text>
              </View>
            </View>
          </View>
          
          {/* Pied de carte avec motif de sécurité */}
          <LinearGradient
            colors={['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardFooter}
          >
            <Text style={styles.footerText}>
              {isVIP ? '★ TICKET VIP EXCLUSIF ★' : 'TICKET STANDARD'} • VALABLE UNIQUEMENT POUR {event.toUpperCase()}
            </Text>
            <View style={styles.footerPattern}>
              <Text style={styles.footerPatternText}>✦ ✦ ✦</Text>
            </View>
          </LinearGradient>

          {/* Badge VIP/Standard (positionné en haut à droite) */}
          <TicketBadge />
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

// --- STYLES ---
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  background: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cardContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#ddd',
    position: 'relative',
  },
  // Motif de fond anti-copie
  securityBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.05,
    zIndex: 0,
  },
  microText: {
    fontSize: 4,
    color: '#000',
    transform: [{ rotate: '-45deg' }],
    marginLeft: -100,
    marginTop: -100,
    fontWeight: '100',
  },



  // Placement du badge
  badgeContainer: {
    position: 'absolute', 
    top: 5, 
    right: 15, 
    zIndex: 10,
  },
  badgeGradient: {
    borderRadius: 15,
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  shineEffect: {
    position: 'absolute',
    top: 0,
    left: '-50%',
    width: '50%',
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    transform: [{ skewX: '-20deg' }],
    zIndex: 1,
  },
  badgeContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  badgeText: {
    fontSize: 8,
    fontWeight: 'bold',
    marginRight: 4,
    letterSpacing: 1,
  },
  star: {
    position: 'absolute',
    zIndex: 2,
  },
  star1: { top: -5, left: -5 },
  star2: { top: -5, right: -5 },
  star3: { bottom: -5, left: -5 },
  star4: { bottom: -5, right: -5 },
  starIcon: {
    fontSize: 10,
    color: '#FFD700',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  // Header
  cardHeader: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderBottomWidth: 2,
    borderBottomColor: '#fff',
    zIndex: 3,
    position: 'relative',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 1,
  },
  cardSubtitle: {
    fontSize: 10,
    color: '#FFFFFF',
    textAlign: 'center',
    opacity: 0.9,
  },
  // Body
  cardBody: {
    flex: 1,
    flexDirection: 'row',
    padding: 12,
    zIndex: 3,
    position: 'relative',
  },
  leftSection: {
    flex: 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  photoContainer: {
    borderWidth: 2,
    borderRadius: 4,
    padding: 2,
    marginRight: 10,
    position: 'relative',
  },
  identityPhoto: {
    width: 70,
    height: 80,
    borderRadius: 2,
  },

  photoBadge: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fff',
  },
  photoBadgeText: {
    fontSize: 8,
    fontWeight: 'bold',
  },
  // Styles pour le nom au-dessus de la photo
  nameAbovePhotoContainer: {
    position: 'absolute',
    top: 98,
    left: 0,
    right: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
     //backgroundColor: 'rgba(40, 31, 84, 0.8)', // Fond semi-transparent pour la lisibilité
  },
  nameAbovePhotoText: {
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  // Nouvelle section pour le nom
  nameSection: {
    flex: 1,
    //justifyContent: 'center',
    marginLeft: 20,
  },
  nameLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  nameValue: {
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 0.3,
  },
  personalInfo: {
    flex: 1,
  },
  label: {
    fontSize: 8,
    fontWeight: 'bold',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 10,
    marginBottom: 6,
    letterSpacing: 0.3,
  },

  separatorContainer: {
    position: 'relative',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  separator: {
    width: 1,
    height: '80%',
    alignSelf: 'center',
    opacity: 0.5,
  },
  separatorStar: {
    position: 'absolute',
    backgroundColor: '#fff',
    borderRadius: 6,
    width: 12,
    height: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  separatorStar1: {
    top: '20%',
    left: -6,
  },
  separatorStar2: {
    bottom: '20%',
    left: -6,
  },
  rightSection: {
    flex: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  eventInfo: {
    flex: 2,
    justifyContent: 'center',
  },
  eventLabel: {
    fontSize: 7,
    fontWeight: 'bold',
    marginTop: 3,
    letterSpacing: 0.5,
  },
  eventValue: {
    fontSize: 9,
    marginBottom: 5,
    fontWeight: '500',
  },
  qrSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrFrame: {
    borderRadius: 8,
    padding: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
  },
  qrContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 5,
    padding: 4,
  },
  qrText: {
    fontSize: 7,
    fontWeight: 'bold',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  // Footer
  cardFooter: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    position: 'relative',
    zIndex: 3,
  },
  footerText: {
    fontSize: 6,
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: 'bold',
    letterSpacing: 0.3,
    zIndex: 4,
    position: 'relative',
  },
  footerPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.3,
  },
  footerPatternText: {
    fontSize: 8,
    color: '#FFFFFF',
    letterSpacing: 2,
  },
});

export default TicketScreen;