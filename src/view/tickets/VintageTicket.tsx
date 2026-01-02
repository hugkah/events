import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import QRCode from 'react-native-qrcode-svg';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { getModelColors, parseLocalizedDate } from './../ticketModels';

type TicketProps = {
  name: string;
  photo: any; // require() (number) ou objet { uri: string }
  ticketType: string;
  event: string;
  date: string;
  location: string;
  ticketId: string;
};

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.85;
const CARD_HEIGHT = CARD_WIDTH * 0.63;

const VintageTicket: React.FC<TicketProps> = ({ 
  name, photo, ticketType, event, date, location, ticketId 
}) => {
  const { t, i18n } = useTranslation();
  const isVIP = ticketType === 'VIP';
  
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = savedScale.value * e.scale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onStart(() => {
      if (scale.value !== 1) {
        scale.value = withTiming(1);
        savedScale.value = 1;
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const composedGesture = Gesture.Simultaneous(pinchGesture, doubleTap);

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

  const Stamp = ({ text, style }: { text: string; style?: any }) => (
    <View style={[styles.stamp, style]}>
      <Text style={styles.stampText}>{text}</Text>
    </View>
  );

  const Perforation = () => (
    <View style={styles.perforation}>
      {Array(20).fill(0).map((_, i) => (
        <View key={i} style={styles.perfHole} />
      ))}
    </View>
  );

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        <LinearGradient
          colors={['#F5E8C7', '#D4C9A8']}
          style={styles.background}
        >
          <View style={styles.cardContainer}>
            
            {/* Texture papier vieilli */}
            <View style={styles.paperTexture} />
            
            {/* En-tête vintage */}
            <View style={styles.header}>
              <Text style={styles.title}>{t('ticket.vintage.entryTicket')}</Text>
              <Text style={styles.eventName}>{event.toUpperCase()}</Text>
              {isVIP && <Stamp text={t('ticket.vintage.vip')} style={styles.vipStamp} />}
            </View>

            {/* Perforations supérieures */}
            <Perforation />

            {/* Corps principal */}
            <View style={styles.body}>
              {/* Portrait ovale vintage */}
              <View style={styles.portraitSection}>
                <View style={styles.portraitFrame}>
                  <Image source={photo} style={styles.portrait} />
                </View>
                <Text style={styles.nameLabel}>{name.toUpperCase()}</Text>
              </View>

              {/* Séparateur dentelé */}
              <View style={styles.separator} />

              {/* Informations billet */}
              <View style={styles.infoGrid}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{t('ticket.vintage.event')}</Text>
                  <Text style={styles.infoValue}>{event}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{t('ticket.vintage.date')}</Text>
                  <Text style={styles.infoValue}>{formattedDate}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{t('ticket.vintage.location')}</Text>
                  <Text style={styles.infoValue}>{location}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{t('ticket.vintage.ticketNo')}</Text>
                  <Text style={styles.infoValue}>{ticketId}</Text>
                </View>
              </View>

              {/* QR code avec cadre vintage */}
              <View style={styles.qrSection}>
                <View style={styles.qrFrame}>
                  <QRCode
                    value={ticketId}
                    size={CARD_WIDTH * 0.16}
                    backgroundColor="#FFF8E7"
                    color="#8B4513"
                  />
                </View>
                <Text style={styles.qrText}>{t('ticket.vintage.validation')}</Text>
              </View>
            </View>

            {/* Perforations inférieures */}
            <Perforation />

            {/* Pied de page avec tampons */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>{t('ticket.vintage.singleEntry')}</Text>
              <Stamp text={t('ticket.vintage.nonRefundable')} style={styles.stampBottom} />
              <Stamp text={t('ticket.vintage.yearRange')} style={[styles.stampBottom, styles.stampDate]} />
            </View>
          </View>
        </LinearGradient>
      </Animated.View>
    </GestureDetector>
  );
};

VintageTicket.displayName = 'VintageTicket';

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  background: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cardContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    backgroundColor: '#FDF6E3',
    borderRadius: 16,
    borderWidth: 8,
    borderColor: '#D2B48C',
    shadowColor: '#8B4513',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
    position: 'relative',
    overflow: 'visible',
  },
  paperTexture: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(255,248,231,0.3)',
    opacity: 0.7,
  },
  header: {
    padding: 20,
    alignItems: 'center',
    backgroundColor: 'rgba(139,69,19,0.1)',
    borderBottomWidth: 3,
    borderBottomColor: 'rgba(210,180,140,0.5)',
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    color: '#8B4513',
    letterSpacing: 2,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  eventName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#5D4037',
    letterSpacing: 1.5,
  },
  vipStamp: {
    position: 'absolute',
    top: 8,
    right: 8,
    transform: [{ rotate: '12deg' }],
  },
  body: {
    flex: 1,
    padding: 24,
    justifyContent: 'space-between',
  },
  portraitSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  portraitFrame: {
    width: 76,
    height: 92,
    borderRadius: 38,
    borderWidth: 6,
    borderColor: '#D2B48C',
    padding: 4,
    backgroundColor: '#FFF8E7',
    shadowColor: '#8B4513',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  portrait: {
    width: '100%',
    height: '100%',
    borderRadius: 34,
  },
  nameLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#5D4037',
    marginTop: 8,
    letterSpacing: 1,
  },
  separator: {
    height: 4,
    backgroundColor: '#D2B48C',
    borderRadius: 2,
    marginVertical: 16,
  },
  infoGrid: {
    flex: 1,
    justifyContent: 'space-around',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#8B4513',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '600',
    color: '#5D4037',
    textAlign: 'right',
    maxWidth: '60%',
  },
  qrSection: {
    alignItems: 'center',
  },
  qrFrame: {
    backgroundColor: '#FFF8E7',
    padding: 12,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: '#D2B48C',
    shadowColor: '#8B4513',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  qrText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8B4513',
    marginTop: 8,
    letterSpacing: 1,
  },
  perforation: {
    flexDirection: 'row',
    position: 'absolute',
    height: 12,
  },
  perfHole: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#D2B48C',
    marginHorizontal: 1,
  },
  footer: {
    padding: 16,
    alignItems: 'center',
    backgroundColor: 'rgba(210,180,140,0.2)',
    borderTopWidth: 3,
    borderTopColor: 'rgba(139,69,19,0.3)',
  },
  footerText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#5D4037',
    marginBottom: 8,
    textAlign: 'center',
  },
  stamp: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,0,0,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(139,0,0,0.6)',
    borderRadius: 8,
  },
  stampText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#8B0000',
    letterSpacing: 1,
  },
  stampBottom: {
    transform: [{ rotate: '-8deg' }],
  },
  stampDate: {
    marginTop: 4,
    backgroundColor: 'rgba(139,69,19,0.3)',
    borderColor: 'rgba(139,69,19,0.7)',
  },
});

export default React.memo(VintageTicket);
