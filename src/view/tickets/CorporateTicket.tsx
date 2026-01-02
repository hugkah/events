import { Icon } from '@rneui/base';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Dimensions, ImageStyle, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import QRCode from 'react-native-qrcode-svg';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { getModelColors, parseLocalizedDate } from './../ticketModels';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.85;
const CARD_HEIGHT = CARD_WIDTH * 0.63;

interface Props {
  name: string;
  photo: any; // require() (number) ou objet { uri: string }
  ticketType: string;
  event: string;
  date: string;
  location: string;
  ticketId: string;
}

const CorporateTicket: React.FC<Props> = ({ 
  name, 
  photo, 
  ticketType, 
  event, 
  date, 
  location, 
  ticketId 
}) => {
  const { t, i18n } = useTranslation();
  const isVIP = ticketType === 'VIP';
  const colors = getModelColors('corporate', isVIP);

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

  if (!colors) return null;

  // Composant pour le code-barres visuel
  const BarcodeVisual = ({ color }: { color: string }) => (
    <View style={styles.barcodeVisual}>
      {[...Array(24)].map((_, i) => (
        <View 
          key={i} 
          style={[
            styles.barcodeBar, 
            { 
              backgroundColor: color,
              height: 20 + (Math.random() * 15),
              width: i % 4 === 0 ? 3 : i % 3 === 0 ? 2 : 1 
            }
          ]} 
        />
      ))}
    </View>
  );

  return (
    <GestureDetector gesture={composedGesture}>
      <Animated.View style={[styles.container, animatedStyle]}>
        <View style={styles.background}>
          <View style={[styles.cardContainer, { borderColor: colors.primary }]}>
            
            {/* Indicateur de priorité en haut à droite */}
            <View style={styles.priorityIndicator}>
              <View style={[styles.priorityDot, { 
                backgroundColor: isVIP ? '#FFD700' : '#4CAF50' 
              }]} />
              <Text style={[styles.priorityText, { color: colors.primary }]}>
                {isVIP ? t('ticket.priority.high') : t('ticket.priority.standard')}
              </Text>
            </View>

            {/* En-tête simplifié */}
            <LinearGradient
              colors={colors.gradient as any}
              style={styles.header}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <View style={styles.headerContent}>
                <View style={styles.headerLeft}>
                  <View style={styles.logoContainer}>
                    <Icon name="business" type="material" size={28} color="#fff" />
                  </View>
                  <View style={styles.headerText}>
                    <Text style={styles.headerTitle}>
                      {t('ticket.corporate.officialPass')}
                    </Text>
                    <Text style={styles.headerSubtitle}>
                      {event.split(' - ')[0] || event.substring(0, 30)}
                    </Text>
                  </View>
                </View>
                
                <View style={[styles.typeBadge, { 
                  backgroundColor: isVIP ? colors.accent : colors.secondary 
                }]}>
                  <Icon 
                    name={isVIP ? "star" : "check-circle"} 
                    type="material" 
                    size={12} 
                    color="#fff" 
                    style={styles.badgeIcon}
                  />
                  <Text style={styles.typeBadgeText}>
                    {isVIP ? t('ticket.type.vip') : t('ticket.type.standard')}
                  </Text>
                </View>
              </View>
            </LinearGradient>

            {/* Barre de statut améliorée */}
            <View style={[styles.statusBar, { backgroundColor: isVIP ? colors.accent : colors.secondary }]}>
              <View style={styles.statusContent}>
                <Icon name="verified" type="material" size={16} color="#fff" />
                <Text style={styles.statusText}>
                  {isVIP ? t('ticket.corporate.vipAccess') : t('ticket.corporate.standardAccess')}
                </Text>
                <View style={styles.statusDivider} />
                <Text style={styles.statusSubtext}>
                  {t('ticket.corporate.validEntry')}
                </Text>
              </View>
            </View>

            {/* Corps principal réorganisé */}
            <View style={styles.body}>
              {/* Section participant */}
              <View style={styles.participantSection}>
                <View style={[styles.photoContainer, { borderColor: colors.primary }]}>
                  <Image source={photo} style={styles.photo} />
                  <View style={[styles.photoBadge, { backgroundColor: colors.accent }]}>
                    <Icon name="verified" type="material" size={10} color="#fff" />
                  </View>
                </View>
                
                <View style={styles.participantInfo}>
                  <Text style={[styles.label, { color: colors.secondary }]}>
                    {t('ticket.corporate.holder')}
                  </Text>
                  <Text style={[styles.participantName, { color: colors.primary }]}>
                    {name}
                  </Text>
                  <View style={styles.idContainer}>
                    <Text style={[styles.participantId, { color: colors.secondary }]}>
                      ID: {ticketId.substring(0, 8).toUpperCase()}
                    </Text>
                    <Icon name="content-copy" type="material" size={10} color={colors.secondary} />
                  </View>
                </View>
              </View>

              {/* Séparateur visuel */}
              <View style={[styles.dividerHorizontal, { backgroundColor: colors.primary + '20' }]} />

              {/* Section détails de l'événement */}
              <View style={styles.detailsSection}>
                <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                  {t('ticket.corporate.eventDetails')}
                </Text>
                
                <View style={styles.detailsGrid}>
                  <View style={styles.detailItem}>
                    <View style={[styles.detailIconContainer, { backgroundColor: colors.primary + '15' }]}>
                      <Icon name="event" type="material" size={14} color={colors.primary} />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={[styles.detailLabel, { color: colors.secondary }]}>
                        {t('ticket.corporate.event')}
                      </Text>
                      <Text style={[styles.detailValue, { color: colors.primary }]} numberOfLines={2}>
                        {event}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <View style={[styles.detailIconContainer, { backgroundColor: colors.primary + '15' }]}>
                      <Icon name="calendar-today" type="material" size={14} color={colors.primary} />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={[styles.detailLabel, { color: colors.secondary }]}>
                        {t('ticket.corporate.date')}
                      </Text>
                      <Text style={[styles.detailValue, { color: colors.primary }]}>
                        {formattedDate}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.detailItem}>
                    <View style={[styles.detailIconContainer, { backgroundColor: colors.primary + '15' }]}>
                      <Icon name="place" type="material" size={14} color={colors.primary} />
                    </View>
                    <View style={styles.detailContent}>
                      <Text style={[styles.detailLabel, { color: colors.secondary }]}>
                        {t('ticket.corporate.location')}
                      </Text>
                      <Text style={[styles.detailValue, { color: colors.primary }]} numberOfLines={2}>
                        {location}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Section codes d'accès */}
              <View style={styles.codesSection}>
                <Text style={[styles.codesTitle, { color: colors.primary }]}>
                  {t('ticket.corporate.accessCodes')}
                </Text>
                
                <View style={styles.codesContainer}>
                  {/* QR Code */}
                  <View style={styles.codeGroup}>
                    <Text style={[styles.codeTitle, { color: colors.secondary }]}>
                      {t('ticket.corporate.scanEntry')}
                    </Text>
                    <View style={[styles.qrContainer, { borderColor: colors.primary }]}>
                      <QRCode
                        value={`${ticketId}|${name}|${event}`}
                        size={CARD_WIDTH * 0.18}
                        backgroundColor="#FFFFFF"
                        color={colors.primary}
                      />
                      <View style={[styles.qrBadge, { backgroundColor: colors.accent }]}>
                        <Text style={styles.qrBadgeText}>QR</Text>
                      </View>
                    </View>
                  </View>
                  
                  {/* Diviseur vertical */}
                  <View style={[styles.dividerVertical, { backgroundColor: colors.primary + '20' }]} />
                  
                  {/* Code-barres */}
                  <View style={styles.codeGroup}>
                    <Text style={[styles.codeTitle, { color: colors.secondary }]}>
                      {t('ticket.corporate.barcodeId')}
                    </Text>
                    <View style={[styles.barcodeContainer, { borderColor: colors.primary }]}>
                      <BarcodeVisual color={colors.primary} />
                      <Text style={[styles.barcodeId, { color: colors.primary }]}>
                        {ticketId.replace(/-/g, '').toUpperCase()}
                      </Text>
                      <View style={[styles.barcodeBadge, { backgroundColor: colors.secondary }]}>
                        <Text style={styles.barcodeBadgeText}>ID</Text>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Pied de page informatif */}
            <View style={[styles.footer, { backgroundColor: colors.primary + '10' }]}>
              <View style={styles.footerContent}>
                <Icon name="info" type="material" size={12} color={colors.secondary} />
                <Text style={[styles.footerText, { color: colors.secondary }]}>
                  {t('ticket.corporate.entryInstructions')}
                </Text>
              </View>
            </View>

            {/* Watermark discret */}
            <View style={styles.watermark}>
              <Icon name="business" type="material" size={140} color={colors.primary} style={{ opacity: 0.03 }} />
            </View>
          </View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  } as ViewStyle,
  
  background: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
    padding: 20,
    backgroundColor: '#F5F5F5',
  } as ViewStyle,
  
  cardContainer: {
    width: CARD_WIDTH,
    minHeight: CARD_HEIGHT,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    position: 'relative',
  } as ViewStyle,
  
  priorityIndicator: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    zIndex: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  } as ViewStyle,
  
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  } as ViewStyle,
  
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  } as TextStyle,
  
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
  } as ViewStyle,
  
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  } as ViewStyle,
  
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  } as ViewStyle,
  
  logoContainer: {
    width: 40,
    height: 40,
    borderRadius: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  } as ViewStyle,
  
  headerText: {
    flex: 1,
  } as ViewStyle,
  
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    marginBottom: 2,
  } as TextStyle,
  
  headerSubtitle: {
    fontSize: 11,
    color: '#FFFFFF',
    opacity: 0.9,
    letterSpacing: 0.3,
  } as TextStyle,
  
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  } as ViewStyle,
  
  badgeIcon: {
    marginRight: 4,
  } as TextStyle | ViewStyle,
  
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  } as TextStyle,
  
  statusBar: {
    paddingVertical: 8,
  } as ViewStyle,
  
  statusContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
    marginLeft: 8,
    marginRight: 12,
  } as TextStyle,
  
  statusDivider: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginHorizontal: 8,
  } as ViewStyle,
  
  statusSubtext: {
    fontSize: 10,
    color: '#FFFFFF',
    opacity: 0.9,
  } as TextStyle,
  
  body: {
    padding: 16,
  } as ViewStyle,
  
  participantSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  } as ViewStyle,
  
  photoContainer: {
    position: 'relative',
    borderWidth: 2,
    borderRadius: 8,
    padding: 4,
    marginRight: 16,
  } as ViewStyle,
  
  photo: {
    width: 70,
    height: 70,
    borderRadius: 6,
  } as ImageStyle,
  
  photoBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  } as ViewStyle,
  
  participantInfo: {
    flex: 1,
  } as ViewStyle,
  
  label: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.8,
    marginBottom: 4,
    textTransform: 'uppercase',
  } as TextStyle,
  
  participantName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: 0.3,
  } as TextStyle,
  
  idContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  } as ViewStyle,
  
  participantId: {
    fontSize: 10,
    fontWeight: '600',
    fontFamily: 'monospace',
    marginRight: 6,
    letterSpacing: 1,
  } as TextStyle,
  
  dividerHorizontal: {
    height: 1,
    marginVertical: 12,
  } as ViewStyle,
  
  detailsSection: {
    marginBottom: 16,
  } as ViewStyle,
  
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 0.5,
  } as TextStyle,
  
  detailsGrid: {
    gap: 12,
  } as ViewStyle,
  
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  } as ViewStyle,
  
  detailIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  } as ViewStyle,
  
  detailContent: {
    flex: 1,
  } as ViewStyle,
  
  detailLabel: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 2,
    textTransform: 'uppercase',
  } as TextStyle,
  
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 16,
  } as TextStyle,
  
  codesSection: {
    marginTop: 8,
  } as ViewStyle,
  
  codesTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 12,
    letterSpacing: 0.5,
  } as TextStyle,
  
  codesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  } as ViewStyle,
  
  codeGroup: {
    alignItems: 'center',
    flex: 1,
  } as ViewStyle,
  
  codeTitle: {
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
    letterSpacing: 0.5,
  } as TextStyle,
  
  qrContainer: {
    position: 'relative',
    padding: 8,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  } as ViewStyle,
  
  qrBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  } as ViewStyle,
  
  qrBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  } as TextStyle,
  
  dividerVertical: {
    width: 1,
    height: 70,
    marginHorizontal: 16,
    alignSelf: 'center',
  } as ViewStyle,
  
  barcodeContainer: {
    position: 'relative',
    padding: 12,
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    width: '90%',
  } as ViewStyle,
  
  barcodeVisual: {
    flexDirection: 'row',
    height: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    marginBottom: 6,
  } as ViewStyle,
  
  barcodeBar: {
    borderRadius: 1,
  } as ViewStyle,
  
  barcodeId: {
    fontSize: 9,
    fontWeight: '700',
    fontFamily: 'monospace',
    letterSpacing: 1,
  } as TextStyle,
  
  barcodeBadge: {
    position: 'absolute',
    top: -6,
    left: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  } as ViewStyle,
  
  barcodeBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF',
  } as TextStyle,
  
  footer: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  } as ViewStyle,
  
  footerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,
  
  footerText: {
    fontSize: 10,
    fontWeight: '500',
    marginLeft: 6,
    textAlign: 'center',
    flex: 1,
    letterSpacing: 0.3,
  } as TextStyle,
  
  watermark: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -70 }, { translateY: -70 }],
    zIndex: -1,
  } as ViewStyle,
});

export default React.memo(CorporateTicket);