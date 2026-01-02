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

const NeonTicket: React.FC<TicketProps> = ({
  name, photo, ticketType, event, date, location, ticketId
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

  const neonColors = isVIP
    ? ['#ff6ec4', '#7873f5']
    : ['#00fff7', '#00d2ff'];

  const glowColor = isVIP ? '#ff6ec4' : '#00fff7';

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

  const StarIcon = () => <Text style={styles.starIcon}>★</Text>;

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        <LinearGradient
          colors={['#000000', '#141414']}
          style={styles.background}
        >
          <View style={[styles.cardContainer, { borderColor: glowColor, shadowColor: glowColor }]}>
            {/* Header */}
            <Text style={[styles.eventName, { textShadowColor: glowColor }]}>{event.toUpperCase()}</Text>

            {/* Body */}
            <View style={styles.body}>
              <View style={[styles.photoContainer, { shadowColor: glowColor }]}>
                <Image source={photo} style={styles.photo} />
                <View style={[styles.photoBadge, { backgroundColor: glowColor }]}>
                  <Text style={styles.photoBadgeText}>{isVIP ? '★' : '●'}</Text>
                </View>
              </View>

              <View style={styles.infoContainer}>
                <Text style={[styles.name, { color: glowColor }]}>{name}</Text>
                <Text style={[styles.ticketType, { color: glowColor }]}>
                  {isVIP ? t('ticket.type.vip') : t('ticket.type.standard')}
                </Text>
                <Text style={styles.label}>{t('ticket.neon.date')}</Text>
                <Text style={styles.value}>{formattedDate}</Text>
                <Text style={styles.label}>{t('ticket.neon.location')}</Text>
                <Text style={styles.value}>{location}</Text>
                <Text style={styles.label}>{t('ticket.neon.ticketId')}</Text>
                <Text style={styles.value}>{ticketId}</Text>
              </View>

              <View style={[styles.qrSection, { shadowColor: glowColor }]}>
                <QRCode value={ticketId} size={CARD_WIDTH * 0.18} color={glowColor} />
                <Text style={[styles.qrText, { color: glowColor }]}>{t('ticket.neon.scanner')}</Text>
              </View>
            </View>

            {/* Footer */}
            <LinearGradient
              colors={neonColors as [string, string]}
              style={styles.footer}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.footerText}>
                {isVIP ? t('ticket.neon.vipTicket') : t('ticket.neon.standardTicket')} - {event.toUpperCase()}
              </Text>
            </LinearGradient>

          </View>
        </LinearGradient>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  background: { flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center' },
  cardContainer: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: 24,
    borderWidth: 3,
    padding: 20,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 15,
    backgroundColor: '#111',
    overflow: 'hidden',
  },
  eventName: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 3,
    marginBottom: 10,
    color: '#fff',
    textAlign: 'center',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 10,
  },
  body: { flex: 1, flexDirection: 'row', justifyContent: 'space-between' },
  photoContainer: {
    width: 80,
    height: 100,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#222',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 10,
  },
  photo: { width: '100%', height: '100%' },
  photoBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#f0f',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoBadgeText: { color: '#111', fontWeight: 'bold', fontSize: 10 },
  infoContainer: { flex: 1.5, paddingHorizontal: 16 },
  name: { fontSize: 20, fontWeight: 'bold', marginBottom: 4, color: '#fff' },
  ticketType: { fontSize: 14, fontWeight: '600', marginBottom: 16, color: '#fff' },
  label: {
    fontSize: 10,
    color: '#aaa',
    letterSpacing: 2,
    marginTop: 8,
  },
  value: {
    fontSize: 12,
    color: '#eee',
    fontWeight: '600',
  },
  qrSection: { alignItems: 'center', justifyContent: 'center' },
  qrText: {
    color: '#fff',
    fontWeight: '700',
    marginTop: 8,
    letterSpacing: 1.2,
    fontSize: 10,
  },
  footer: {
    paddingVertical: 10,
    borderRadius: 24,
    marginTop: 10,
  },
  footerText: {
    textAlign: 'center',
    color: '#111',
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  starIcon: {
    fontSize: 12,
    color: '#ff6ec4',
    textShadowColor: '#ff6ec4',
    textShadowRadius: 8,
    fontWeight: 'bold',
    marginHorizontal: 4,
  },
});

export default React.memo(NeonTicket);
