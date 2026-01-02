import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Dimensions, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { getModelColors, parseLocalizedDate } from './ticketModels';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.85;
const CARD_HEIGHT = CARD_WIDTH * 0.63;

interface Props {
  name: string;
  photo: any; // Peut être un require() (number) ou un objet { uri: string }
  ticketType: string;
  event: string;
  date: string;
  location: string;
  ticketId: string;
}

const ClassicTicket: React.FC<Props> = ({ name, photo, ticketType, event, date, location, ticketId }) => {
  const { t, i18n } = useTranslation();
  const isVIP = ticketType === 'VIP';
  const colors = getModelColors('classic', isVIP);

  if (!colors) return null;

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


  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#f8f9fa', '#e9ecef']}
        style={styles.background}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.cardContainer}>
          {/* Security Background */}
          <View style={styles.securityBackground}>
            <Text style={styles.microText}>
              {Array(50).fill(`SECURE-TICKET-${ticketId}`).join(' • ')}
            </Text>
          </View>

          {/* Header */}
          <LinearGradient
            colors={colors.gradient as any}
            style={styles.cardHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Text style={styles.cardTitle}>{t('ticket.classic.cardParticipant')}</Text>
            <Text style={styles.cardSubtitle}>{event}</Text>
          </LinearGradient>

          {/* Body */}
          <View style={styles.cardBody}>
            {/* Left Section */}
            <View style={styles.leftSection}>
              <View style={styles.nameAbovePhotoContainer}>
                <Text style={[styles.nameAbovePhotoText, { color: colors.primary }]}>
                  {name.toUpperCase()}
                </Text>
              </View>
              <View style={[styles.photoContainer, { borderColor: colors.primary }]}>
                <Image source={photo} style={styles.identityPhoto} />
                <View style={[styles.photoBadge, { backgroundColor: colors.accent }]}>
                  <Text style={[styles.photoBadgeText, { color: colors.primary }]}>
                    {isVIP ? '★' : '●'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Separator */}
            <View style={styles.separatorContainer}>
              <View style={[styles.separator, { backgroundColor: colors.primary }]} />
            </View>

            {/* Right Section */}
            <View style={styles.rightSection}>
              <View style={styles.eventInfo}>
                <Text style={[styles.eventLabel, { color: colors.primary }]}>{t('ticket.classic.eventLabel')}</Text>
                <Text style={[styles.eventValue, { color: colors.primary }]}>{event}</Text>
                
                <Text style={[styles.eventLabel, { color: colors.primary }]}>{t('ticket.classic.dateLabel')}</Text>
                <Text style={[styles.eventValue, { color: colors.primary }]}>{formattedDate}</Text>

                
                <Text style={[styles.eventLabel, { color: colors.primary }]}>{t('ticket.classic.locationLabel')}</Text>
                <Text style={[styles.eventValue, { color: colors.primary }]}>{location}</Text>
                
                <Text style={[styles.eventLabel, { color: colors.primary }]}>{t('ticket.classic.ticketIdLabel')}</Text>
                <Text style={[styles.eventValue, { color: colors.primary }]}>{ticketId}</Text>
              </View>

              {/* QR Code */}
              <View style={styles.qrSection}>
                <LinearGradient
                  colors={colors.gradient as any}
                  style={styles.qrFrame}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={styles.qrContainer}>
                    <QRCode
                      value={ticketId}
                      size={CARD_WIDTH * 0.18}
                      backgroundColor="#FFFFFF"
                      color={colors.primary}
                    />
                  </View>
                </LinearGradient>
                <Text style={[styles.qrText, { color: colors.primary }]}>
                  {isVIP ? t('ticket.classic.scanVip') : t('ticket.classic.scanMe')}
                </Text>
              </View>
            </View>
          </View>
          
          {/* Footer */}
          <LinearGradient
            colors={['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.cardFooter}
          >
            <Text style={styles.footerText}>
              {isVIP ? t('ticket.classic.vipTicketExclusive') : t('ticket.classic.standardTicket')} • {t('ticket.classic.validOnlyFor')} {event.toUpperCase()}
            </Text>
          </LinearGradient>

          {/* Badge */}
          <View style={styles.badgeContainer}>
            <LinearGradient
              colors={isVIP ? ['#FFD700', '#FFA500', '#FFD700'] : ['#C0C0C0', '#E8E8E8', '#C0C0C0']}
              style={styles.badgeGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.shineEffect} />
              {isVIP && (
                <>
                </>
              )}
              <View style={[
                styles.badgeContent,
                { backgroundColor: isVIP ? 'rgba(255, 215, 0, 0.9)' : 'rgba(192, 192, 192, 0.9)' }
              ]}>
                <Text style={[styles.badgeText, { color: isVIP ? '#8B4513' : '#2C3E50' }]}>
                  {ticketType}
                </Text>
              </View>
            </LinearGradient>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  background: { flex: 1, justifyContent: 'center', alignItems: 'center', width: '100%', padding: 20 },
  cardContainer: { width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: '#FFFFFF', borderRadius: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#ddd', position: 'relative' },
  securityBackground: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.05, zIndex: 0 },
  microText: { fontSize: 4, color: '#000', transform: [{ rotate: '-45deg' }], marginLeft: -100, marginTop: -100, fontWeight: '100' },
  badgeContainer: { position: 'absolute', top: 5, right: 15, zIndex: 10 },
  badgeGradient: { borderRadius: 15, padding: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 5 },
  shineEffect: { position: 'absolute', top: 0, left: '-50%', width: '50%', height: '100%', backgroundColor: 'rgba(255, 255, 255, 0.3)', transform: [{ skewX: '-20deg' }], zIndex: 1 },
  badgeContent: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 13, borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.5)' },
  badgeText: { fontSize: 8, fontWeight: 'bold', marginRight: 4, letterSpacing: 1 },
  star: { position: 'absolute', zIndex: 2 },
  star1: { top: -5, left: -5 },
  star2: { top: -5, right: -5 },
  star3: { bottom: -5, left: -5 },
  star4: { bottom: -5, right: -5 },
  starIcon: { fontSize: 10, color: '#FFD700', textShadowColor: 'rgba(0, 0, 0, 0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
  cardHeader: { paddingVertical: 8, paddingHorizontal: 15, borderBottomWidth: 2, borderBottomColor: '#fff', zIndex: 3, position: 'relative' },
  cardTitle: { fontSize: 14, fontWeight: 'bold', color: '#FFFFFF', textAlign: 'center', letterSpacing: 1 },
  cardSubtitle: { fontSize: 10, color: '#FFFFFF', textAlign: 'center', opacity: 0.9 },
  cardBody: { flex: 1, flexDirection: 'row', padding: 12, zIndex: 3, position: 'relative' },
  leftSection: { flex: 3, flexDirection: 'row', alignItems: 'center' },
  photoContainer: { borderWidth: 2, borderRadius: 4, padding: 2, marginRight: 10, position: 'relative' },
  identityPhoto: { width: 70, height: 80, borderRadius: 2 },
  photoBadge: { position: 'absolute', bottom: -5, right: -5, width: 16, height: 16, borderRadius: 8, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#fff' },
  photoBadgeText: { fontSize: 8, fontWeight: 'bold' },
  nameAbovePhotoContainer: { position: 'absolute', top: 98, left: 0, right: 20, alignItems: 'center', justifyContent: 'center', paddingVertical: 5 },
  nameAbovePhotoText: { fontSize: 9, fontWeight: 'bold', letterSpacing: 1 },
  separatorContainer: { position: 'relative', justifyContent: 'center', marginHorizontal: 8 },
  separator: { width: 1, height: '80%', alignSelf: 'center', opacity: 0.5 },
  separatorStar: { position: 'absolute', backgroundColor: '#fff', borderRadius: 6, width: 12, height: 12, justifyContent: 'center', alignItems: 'center', borderWidth: 1 },
  separatorStar1: { top: '20%', left: -6 },
  separatorStar2: { bottom: '20%', left: -6 },
  rightSection: { flex: 4, flexDirection: 'row', justifyContent: 'space-between' },
  eventInfo: { flex: 2, justifyContent: 'center' },
  eventLabel: { fontSize: 7, fontWeight: 'bold', marginTop: 3, letterSpacing: 0.5 },
  eventValue: { fontSize: 9, marginBottom: 5, fontWeight: '500' },
  qrSection: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  qrFrame: { borderRadius: 8, padding: 3, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3, elevation: 3 },
  qrContainer: { backgroundColor: '#FFFFFF', borderRadius: 5, padding: 4 },
  qrText: { fontSize: 7, fontWeight: 'bold', marginTop: 4, letterSpacing: 0.5 },
  cardFooter: { paddingVertical: 4, paddingHorizontal: 10, position: 'relative', zIndex: 3 },
  footerText: { fontSize: 6, color: '#FFFFFF', textAlign: 'center', fontWeight: 'bold', letterSpacing: 0.3, zIndex: 4, position: 'relative' },
});

export default React.memo(ClassicTicket);