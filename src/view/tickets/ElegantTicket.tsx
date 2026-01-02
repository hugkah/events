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

const ElegantTicket: React.FC<TicketProps> = ({ 
  name, photo, ticketType, event, date, location, ticketId 
}) => {
  const { t, i18n } = useTranslation();
  const isVIP = ticketType === 'VIP';
  const gradientColors: [string, string] = isVIP 
    ? ['#1A1A1A', '#2D2D2D'] 
    : ['#0F2027', '#203A43'];
  const primaryColor = isVIP ? '#D4AF37' : '#B0BEC5';
  const secondaryColor = isVIP ? '#FFD700' : '#CFD8DC';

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
  const SecurityBackground = () => (
    <View style={styles.securityBackground}>
      <Text style={styles.microText}>
        {Array(30).fill(`ELEGANT-${ticketId}-${event.replace(/\s/g, '-')}`).join(' • ')}
      </Text>
    </View>
  );

  const TicketBadge = () => (
    <View style={styles.badgeContainer}>
      <LinearGradient
        colors={isVIP ? ['#D4AF37', '#FFD700'] : ['#B0BEC5', '#E0E0E0']}
        style={styles.badgeGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.shineEffect} />
        {isVIP && (
          <>
            <View style={[styles.star, styles.star1]}><StarIcon /></View>
            <View style={[styles.star, styles.star2]}><StarIcon /></View>
          </>
        )}
        <View style={[styles.badgeContent, { backgroundColor: isVIP ? 'rgba(212, 175, 55, 0.9)' : 'rgba(176, 190, 197, 0.9)' }]}>
          <Text style={[styles.badgeText, { color: isVIP ? '#1A1A1A' : '#0F2027' }]}>
            {isVIP ? t('ticket.type.vip') : t('ticket.type.standard')}
          </Text>
        </View>
      </LinearGradient>
    </View>
  );

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        <LinearGradient
          colors={['#F5F5F5', '#E8E8E8']}
          style={styles.background}
        >
          <View style={styles.cardContainer}>
            <SecurityBackground />
            
            {/* Header élégant */}
            <LinearGradient
              colors={gradientColors}
              style={styles.cardHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.cardTitle}>{t('ticket.elegant.exclusiveInvitation')}</Text>
              <Text style={styles.cardSubtitle}>{event}</Text>
            </LinearGradient>

            {/* Corps principal */}
            <View style={styles.cardBody}>
              {/* Section gauche - Portrait élégant */}
              <View style={styles.leftSection}>
                <View style={[styles.nameAbovePhotoContainer, { backgroundColor: `rgba(26, 26, 26, 0.8)` }]}>
                  <Text style={[styles.nameAbovePhotoText, { color: secondaryColor }]}>{name.toUpperCase()}</Text>
                </View>
                <View style={[styles.photoContainer, { borderColor: primaryColor }]}>
                  <Image source={photo} style={styles.identityPhoto} />
                  <View style={[styles.photoBadge, { backgroundColor: isVIP ? '#FFD700' : '#3288b4ff' }]}>
                    <Text style={[styles.photoBadgeText, { color: isVIP ? '#1A1A1A' : '#0F2027' }]}>
                      {isVIP ? '★' : '◆'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Séparateur orné */}
              <View style={styles.separatorContainer}>
                <View style={[styles.separator, { backgroundColor: primaryColor }]} />
                {isVIP && (
                  <>
                    <View style={[styles.separatorStar, styles.separatorStar1, { borderColor: primaryColor }]}><StarIcon /></View>
                    <View style={[styles.separatorStar, styles.separatorStar2, { borderColor: primaryColor }]}><StarIcon /></View>
                  </>
                )}
              </View>

              {/* Section droite - Infos + QR */}
              <View style={styles.rightSection}>
                <View style={styles.eventInfo}>
                  <Text style={[styles.eventLabel, { color: '#000000ff' }]}>{t('ticket.elegant.event')}</Text>
                  <Text style={[styles.eventValue, { color: '#000000ff' }]}>{event}</Text>
                  <Text style={[styles.eventLabel, { color: '#000000ff' }]}>{t('ticket.elegant.date')}</Text>
                  <Text style={[styles.eventValue, { color: '#000000ff' }]}>{formattedDate}</Text>
                  <Text style={[styles.eventLabel, { color: '#000000ff' }]}>{t('ticket.elegant.location')}</Text>
                  <Text style={[styles.eventValue, { color: '#000000ff' }]}>{location}</Text>
                  <Text style={[styles.eventLabel, { color: '#000000ff' }]}>{t('ticket.elegant.id')}</Text>
                  <Text style={[styles.eventValue, { color: '#000000ff' }]}>{ticketId}</Text>
                </View>

                <View style={styles.qrSection}>
                  <LinearGradient
                    colors={gradientColors}
                    style={styles.qrFrame}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={styles.qrContainer}>
                      <QRCode
                        value={ticketId}
                        size={CARD_WIDTH * 0.20}
                        backgroundColor="#ffffffd5"
                        color={'#000000ff'}
                      />
                    </View>
                  </LinearGradient>
                  <Text style={[styles.qrText, { color: '#000000ff' }]}>
                    {isVIP ? t('ticket.elegant.vipScan') : t('ticket.elegant.validate')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Footer sophistiqué */}
            <LinearGradient
              colors={['#1A1A1A', '#2D2D2D']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardFooter}
            >
              <Text style={[styles.footerText, { color: secondaryColor }]}>
                {isVIP ? t('ticket.elegant.privilegedAccess') : t('ticket.elegant.authorizedAccess')} • {event.toUpperCase()}
              </Text>
            </LinearGradient>

            <TicketBadge />
          </View>
        </LinearGradient>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  background: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cardContainer: {
    width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: '#ffffffff',
    borderRadius: 16, shadowColor: '#f8f8f8d7', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4, shadowRadius: 12, elevation: 12, overflow: 'hidden',
    borderWidth: 1, borderColor: '#e0e0e0f8', position: 'relative',
  },
  securityBackground: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.03, zIndex: 0,
  },
  microText: {
    fontSize: 3, color: '#676262ff', transform: [{ rotate: '-45deg' }], marginLeft: -80,
    fontWeight: '100',
  },
  badgeContainer: { position: 'absolute', top: 8, right: 8, zIndex: 10 },
  badgeGradient: {
    borderRadius: 18, padding: 3, shadowColor: '#000000ff', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.4, shadowRadius: 6, elevation: 6,
  },
  shineEffect: {
    position: 'absolute', top: 0, left: '-40%', width: '40%', height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.04)', transform: [{ skewX: '-15deg' }], zIndex: 1,
  },
  badgeContent: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4,
    borderRadius: 15, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.6)',
  },
  badgeText: { fontSize: 8, fontWeight: 'bold', letterSpacing: 1.2 },
  star: { position: 'absolute', zIndex: 2 }, star1: { top: -4, left: -4 }, star2: { top: -4, right: -4 },
  starIcon: { fontSize: 9, color: '#FFD700', textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  cardHeader: { paddingVertical: 10, paddingHorizontal: 16, borderBottomWidth: 2, borderBottomColor: 'rgba(255,255,255,0.3)', zIndex: 3 },
  cardTitle: { fontSize: 13, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', letterSpacing: 1.5 },
  cardSubtitle: { fontSize: 11, color: 'rgba(255,255,255,0.95)', textAlign: 'center', fontWeight: '500' },
  cardBody: { flex: 1, flexDirection: 'row', padding: 15, zIndex: 3 },
  leftSection: { flex: 2.5, justifyContent: 'center', alignItems: 'center' },
  nameAbovePhotoContainer: {
    position: 'absolute', top: 110, left: 0, right: 0, alignItems: 'center',
    paddingVertical: 6, borderRadius: 8,
  },
  nameAbovePhotoText: { fontSize: 10, fontWeight: '700', letterSpacing: 1.2 },
  photoContainer: { borderWidth: 3, borderRadius: 8, padding: 3, position: 'relative', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 4 },
  identityPhoto: { width: 72, height: 82, borderRadius: 6 },
  photoBadge: {
    position: 'absolute', bottom: -6, right: -6, width: 18, height: 18, borderRadius: 9,
    justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff', shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.5, shadowRadius: 2, elevation: 3,
  },
  photoBadgeText: { fontSize: 9, fontWeight: 'bold' },
  separatorContainer: { position: 'relative', justifyContent: 'center', marginHorizontal: 12 },
  separator: { width: 2, height: '85%', alignSelf: 'center', borderRadius: 1, opacity: 0.8 },
  separatorStar: { position: 'absolute', backgroundColor: '#fff', borderRadius: 7, width: 14, height: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5 },
  separatorStar1: { top: '25%' }, separatorStar2: { bottom: '25%' },
  rightSection: { flex: 4, flexDirection: 'row', justifyContent: 'space-between',marginTop: 4 },
  eventInfo: { flex: 3, justifyContent: 'center' },
  eventLabel: { fontSize: 8, fontWeight: '600', marginTop: 4, letterSpacing: 0.8 },
  eventValue: { fontSize: 10, marginBottom: 2, fontWeight: '500', letterSpacing: 0.4 },
  qrSection: { flex: 1.2, alignItems: 'center', justifyContent: 'center' },
  qrFrame: { borderRadius: 10, padding: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  qrContainer: { backgroundColor: '#FFFFFF', borderRadius: 7, padding: 5 },
  qrText: { fontSize: 8, fontWeight: '700', marginTop: 5, letterSpacing: 1 },
  cardFooter: { paddingVertical: 8, paddingHorizontal: 16 },
  footerText: { fontSize: 8, textAlign: 'center', fontWeight: '700', letterSpacing: 0.3 },
});

export default React.memo(ElegantTicket);
