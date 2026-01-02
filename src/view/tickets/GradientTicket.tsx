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
const CARD_WIDTH = width * 0.95;
const CARD_HEIGHT = CARD_WIDTH * 0.63;

const GradientTicket: React.FC<TicketProps> = ({ 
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
  
  // Dégradés arc-en-ciel dynamiques
  const vipGradient = ['#FF0080', '#FF8C00', '#FFD700', '#00FF00', '#0080FF', '#8A2BE2'];
  const standardGradient = ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4facfe', '#00f2fe'];
  
  const activeGradient = isVIP ? vipGradient : standardGradient;
  const primaryColor = isVIP ? '#FFD700' : '#4facfe';
  const glowColor = isVIP ? '#FF4500' : '#00f2fe';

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

  const StarIcon = () => <Text style={styles.starIcon}>✦</Text>;
  
  const SecurityBackground = () => (
    <View style={styles.securityBackground}>
      <Text style={styles.microText}>
        {Array(25).fill(`GRADIENT-${ticketId}-${event.replace(/\s/g, '-')}`).join(' ⋆ ')}
      </Text>
    </View>
  );

  const TicketBadge = () => (
    <View style={styles.badgeContainer}>
      <LinearGradient
        colors={activeGradient as any} // Cast as any pour éviter les soucis de typage strict sur les tableaux
        style={styles.badgeGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.shineEffect} />
        <LinearGradient
          colors={['rgba(255,255,255,0.8)', 'rgba(255,255,255,0.2)']}
          style={styles.badgeInnerGlow}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.badgeContent}>
            <Text style={[styles.badgeText, { color: '#FFFFFF', textShadowColor: glowColor }]}>
              {isVIP ? t('ticket.type.vip') : t('ticket.type.standard')}
            </Text>
            {isVIP && <StarIcon />}
          </View>
        </LinearGradient>
      </LinearGradient>
    </View>
  );

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        <LinearGradient
          colors={['#1a1a2e', '#16213e', '#0f0f23']}
          style={styles.background}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.cardContainer}>
            <Image source={photo} style={styles.cardBackgroundImage} resizeMode="cover" />
            <SecurityBackground />
            
            {/* Header avec dégradé prismatique */}
            <LinearGradient
              colors={activeGradient as any}
              style={styles.cardHeader}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Text style={styles.cardTitle}>{t('ticket.gradient.premiumTicket')}</Text>
              <Text style={styles.cardSubtitle}>{event}</Text>
            </LinearGradient>

            {/* Corps avec bordures lumineuses */}
            <View style={styles.cardBody}>
              {/* Section droite */}
              <View style={styles.rightSectionFull}>
                <View style={styles.eventInfo}>
                  <Text style={[styles.eventLabel, { color: primaryColor, textShadowColor: glowColor }]}>{t('ticket.gradient.event')}</Text>
                  <Text style={[styles.eventValue, { color: '#FFFFFF' }]}>{event}</Text>
                  <Text style={[styles.eventLabel, { color: primaryColor, textShadowColor: glowColor }]}>{t('ticket.gradient.date')}</Text>
                  <Text style={[styles.eventValue, { color: '#FFFFFF' }]}>{formattedDate}</Text>
                  <Text style={[styles.eventLabel, { color: primaryColor, textShadowColor: glowColor }]}>{t('ticket.gradient.location')}</Text>
                  <Text style={[styles.eventValue, { color: '#FFFFFF' }]}>{location}</Text>
                  <Text style={[styles.eventLabel, { color: primaryColor, textShadowColor: glowColor }]}>{t('ticket.gradient.id')}</Text>
                  <Text style={[styles.eventValue, { color: '#FFFFFF' }]}>{ticketId}</Text>
                </View>

                <View style={styles.qrSection}>
                  <LinearGradient
                    colors={activeGradient as any}
                    style={styles.qrFrame}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                  >
                    <View style={styles.qrContainer}>
                      <QRCode
                        value={ticketId}
                        size={CARD_WIDTH * 0.18}
                        backgroundColor="rgba(255,255,255,0.95)"
                        color={'#000000ff'}
                      />
                    </View>
                  </LinearGradient>
                  <Text style={[styles.qrText, { color: '#000000ff', textShadowColor: glowColor }]}>
                    {isVIP ? t('ticket.gradient.vipScan') : t('ticket.gradient.validate')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Footer arc-en-ciel */}
            <LinearGradient
              colors={activeGradient as any}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.cardFooter}
            >
              <Text style={[styles.footerText, { textShadowColor: glowColor }]}>
                {isVIP ? t('ticket.gradient.vipExclusive') : t('ticket.gradient.gradientPremium')} • {event.toUpperCase()}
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
  separator: { width: 3, height: '100%', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 2 },
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  background: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  cardContainer: {
    width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: 'transparent',
    borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5, shadowRadius: 16, elevation: 15, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', position: 'relative',
  },
  securityBackground: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.04, zIndex: 0,
  },
  microText: {
    fontSize: 3, color: 'rgba(255,255,255,0.3)', transform: [{ rotate: '-45deg' }],
    marginLeft: -90, fontWeight: '100',
  },
  badgeContainer: { position: 'absolute', top: 10, right: 15, zIndex: 10 },
  badgeGradient: {
    borderRadius: 22, padding: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5, shadowRadius: 8, elevation: 8,
  },
  shineEffect: {
    position: 'absolute', top: 0, left: '-30%', width: '30%', height: '100%',
    backgroundColor: 'rgba(255,255,255,0.5)', transform: [{ skewX: '-20deg' }], zIndex: 1,
  },
  badgeInnerGlow: { borderRadius: 18, overflow: 'hidden' },
  badgeContent: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5,
    borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.2)',
  },
  badgeText: { fontSize: 10, fontWeight: '800', letterSpacing: 1.5, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  starIcon: { fontSize: 10, color: '#FFD700' },
  cardHeader: { paddingVertical: 12, paddingHorizontal: 18, zIndex: 3 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#FFFFFF', textAlign: 'center', letterSpacing: 2 },
  cardSubtitle: { fontSize: 12, color: 'rgba(255,255,255,0.95)', textAlign: 'center', fontWeight: '600' },
  cardBody: { flex: 1, flexDirection: 'row', padding: 18, zIndex: 3 },
  leftSection: { flex: 2.5, justifyContent: 'center', alignItems: 'center' },
  nameGradientContainer: { position: 'absolute', top: 115 },
  nameAbovePhotoContainer: {
    paddingHorizontal: 20, paddingVertical: 8, borderRadius: 12, shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4,
  },
  nameAbovePhotoText: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, color: '#1a1a2e' },
  photoGlowContainer: { position: 'relative' },
  photoOuterGlow: {
    borderRadius: 16, padding: 4, position: 'absolute', top: -4, left: -4, right: -4, bottom: -4,
    zIndex: -1,
  },
  photoContainer: { borderWidth: 3, borderRadius: 12, padding: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6, backgroundColor: '#FFFFFF' },
  identityPhoto: { width: 74, height: 84, borderRadius: 10 },
  photoBadge: {
    position: 'absolute', bottom: -8, right: -8, width: 20, height: 20, borderRadius: 10,
    justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff', shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.6, shadowRadius: 3, elevation: 4,
  },
  photoBadgeText: { fontSize: 10, fontWeight: 'bold' },
  separatorContainer: { position: 'relative', justifyContent: 'center', marginHorizontal: 14 },
  separatorGradient: { width: 3, height: '88%', alignSelf: 'center', borderRadius: 2 },
  separatorStar: { position: 'absolute', backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 8, width: 16, height: 16, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#fff' },
  separatorStar1: { top: '28%' }, separatorStar2: { bottom: '28%' },
  rightSectionFull: { flex: 1, flexDirection: 'column', justifyContent: 'space-around' },
  eventInfo: { 
    flex: 10, 
    justifyContent: 'center', 
    backgroundColor: 'rgba(0,0,0,0.4)', // Fond sombre semi-transparent
    padding: 10,
    borderRadius: 8,
    marginBottom: -30,
    marginTop: -20,
    marginRight: 200,
  },
  eventLabel: { fontSize: 9, fontWeight: '700', marginTop: 5, letterSpacing: 1 },
  eventValue: { fontSize: 11, marginBottom: 7, fontWeight: '600', letterSpacing: 0.5 },
  qrSection: { flex: 1.2, alignItems: 'center', 
    marginLeft: 230,
    justifyContent: 'center'
   },
  qrFrame: { borderRadius: 12, padding: 5, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 6, elevation: 6 },
  qrContainer: { backgroundColor: 'rgba(255,255,255,0.98)', borderRadius: 8, padding: 10 },
  qrText: { fontSize: 9, fontWeight: '800', marginTop: 6, letterSpacing: 1.2 },
  cardFooter: { paddingVertical: 10, paddingHorizontal: 20 },
  footerText: { fontSize: 9, textAlign: 'center', fontWeight: '800', letterSpacing: 0.8, textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  cardBackgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    borderRadius: 20, // Should match cardContainer's borderRadius
    zIndex: -2, // Below securityBackground's zIndex: 0
  },
});

export default React.memo(GradientTicket);