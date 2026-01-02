import { DrawerNavigationProp } from '@react-navigation/drawer';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Icon } from '@rneui/base';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  ColorValue,
  Dimensions,
  Easing,
  Image,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import * as Animatable from 'react-native-animatable';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import ShareTicketModal from '../component/ShareTicketModal';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import * as authService from '../services/authService';
import { API_BASE_URL } from '../services/eventService';
import ticketService from '../services/ticketService';
import userService from '../services/userService';
import { TicketModelType } from './ticketModels';

const { width, height } = Dimensions.get('window');

type RootStackParamList = {
  Ticket: { name: string; photo: string; ticketType: 'VIP' | 'Standard'; event: string; date: string; time: string; location: string; ticketId: string; ticketModelId?: TicketModelType; };
  Home: undefined;
};

type DrawerParamList = {
  Home: undefined;
};

type MyTicketsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Ticket' | 'Home'>;
type CombinedNavigationProp = MyTicketsScreenNavigationProp & DrawerNavigationProp<DrawerParamList>;

type UserTicket = {
  id: string;
  userId: string;
  eventId: string;
  ticketCategoryId: string;
  quantity: number;
  purchaseDate: Date;
  ticketId: string;
  ticketType: 'VIP' | 'Standard';
  eventTitle: string;
  eventDate: Date;
  eventStartDate: Date;
  eventEndDate: Date | null;
  eventLocation: string;
  userName: string;
  userPhoto: string;
  ticketModelId: TicketModelType;
  status: string;
  eventPhoto: string | null;
};

const getStatusColor = (status: string): ColorValue => {
  switch (status) {
    case 'valid': return '#28a745';
    case 'used': return '#ffc107';
    case 'expired': return '#dc3545';
    case 'pending': return '#17a2b8';
    default: return '#6c757d';
  }
};

const getTicketTypeIcon = (ticketType: string) => {
  switch (ticketType) {
    case 'VIP': return 'crown';
    case 'Standard': return 'ticket';
    default: return 'ticket';
  }
};

const MyTicketsScreen = () => {
  const navigation = useNavigation<CombinedNavigationProp>();
  const { t, i18n } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const styles = getStyles(currentTheme, insets);

  const [groupedTickets, setGroupedTickets] = useState<any>({});
  const [fadeAnim] = useState(new Animated.Value(0));
  const [slideAnim] = useState(new Animated.Value(30));
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isShareModalVisible, setIsShareModalVisible] = useState(false);
  const [selectedTicketToShareId, setSelectedTicketToShareId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');
  const [tabAnim] = useState(new Animated.Value(0));
  const [segmentWidth, setSegmentWidth] = useState(0);
  const [visibleGroupCount, setVisibleGroupCount] = useState(10);
  
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerHeight = 150;

  const handleTabChange = (tab: 'upcoming' | 'past') => {
    setActiveTab(tab);
    setVisibleGroupCount(10);
    Animated.spring(tabAnim, {
      toValue: tab === 'upcoming' ? 0 : 1,
      tension: 100,
      friction: 15,
      useNativeDriver: false,
    }).start();
  };
  
  const tabTranslateX = tabAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, segmentWidth / 2],
  });
  
  const primaryGradient: [ColorValue, ColorValue] = [currentTheme.BootstrapColors.primary, currentTheme.BootstrapColors.primary];
  const headerBackgroundGradient: [ColorValue, ColorValue] = [currentTheme.BootstrapColors.info, currentTheme.BootstrapColors.info];
  const vipGradient: [ColorValue, ColorValue] = ['#FFD700', '#FFA500'];
  const emptyGradient: [ColorValue, ColorValue] = [`${currentTheme.BootstrapColors.primary}20` as ColorValue, `${currentTheme.BootstrapColors.primary}40` as ColorValue];

  const fetchTickets = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const userId = await authService.getUserId();
      if (!userId) {
        setGroupedTickets({});
        return;
      }
      const currentUserProfile = await userService.getUserProfile(userId);
      const backendTickets = await ticketService.getMyTickets({ status: activeTab });
      const userFullPhotoUrl = currentUserProfile?.photo_url
        ? `${API_BASE_URL.replace('/api', '')}${currentUserProfile.photo_url}`
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(currentUserProfile?.display_name || currentUserProfile?.email || 'Guest')}&background=0D8ABC&color=fff`;

      const enrichedTickets: UserTicket[] = backendTickets.map((ticket: any) => {
        const evDate = ticket.event_date ? new Date(ticket.event_date) : new Date();
        const evEnd = ticket.end_date ? new Date(ticket.end_date) : null;
        const now = new Date();
        let derivedStatus = 'unknown';
        if (evEnd && evEnd < now) {
          derivedStatus = 'expired';
        } else if (ticket.is_validated === true || ticket.is_validated === 1) {
          derivedStatus = 'used';
        } else {
          derivedStatus = 'valid';
        }

        return {
          id: ticket.id,
          userId,
          eventId: ticket.event_id,
          ticketCategoryId: ticket.ticketCategoryId,
          quantity: ticket.quantity || 1,
          purchaseDate: ticket.purchase_date ? new Date(ticket.purchase_date) : new Date(),
          ticketId: ticket.qr_code,
          ticketType: ticket.ticket_type,
          eventTitle: ticket.title || t('myTickets.eventUnknown'),
          eventDate: evDate,
          eventStartDate: evDate,
          eventEndDate: evEnd,
          eventLocation: ticket.location || t('myTickets.locationUnknown'),
          ticketModelId: ticket.ticket_model_id || ticket.ticket_model_id || 'classic',
          userName: currentUserProfile?.display_name || t('myTickets.userUnknown'),
          userPhoto: userFullPhotoUrl,
          status: derivedStatus,
          eventPhoto: ticket.image_url ? `${API_BASE_URL.replace('/api', '')}${ticket.image_url}` : null,
        } as UserTicket;
      });

      const grouped = enrichedTickets.reduce((acc, ticket) => {
        const eventId = ticket.eventId;
        if (!acc[eventId]) {
          acc[eventId] = { eventId, eventTitle: ticket.eventTitle, eventDate: ticket.eventDate, eventLocation: ticket.eventLocation, tickets: [] };
        }
        acc[eventId].tickets.push(ticket);
        return acc;
      }, {} as any);
      setGroupedTickets(grouped);
    } catch (error) {
      console.error('Error fetching tickets:', error);
      setGroupedTickets({});
    } finally {
      if (isRefresh) setRefreshing(false);
      else setLoading(false);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true })
      ]).start();
    }
  }, [t, fadeAnim, slideAnim, activeTab]);

  const handleShareSuccess = useCallback(() => { fetchTickets(false); }, [fetchTickets]);
  useFocusEffect(useCallback(() => { fetchTickets(false); }, [fetchTickets, activeTab]));

  const handleViewTicket = (ticket: UserTicket) => {
    navigation.navigate('Ticket', {
      name: ticket.userName, photo: ticket.userPhoto, ticketType: ticket.ticketType,
      event: ticket.eventTitle,
      date: ticket.eventDate.toLocaleDateString(i18n.language, { day: 'numeric', month: 'long', year: 'numeric' }),
      time: ticket.eventDate.toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }),
      location: ticket.eventLocation, ticketId: ticket.ticketId, ticketModelId: ticket.ticketModelId || 'classic',
    });
  };

  const LoadingSkeleton = () => (
    <View style={styles.skeletonContainer}>
      <View style={[styles.skeletonHeader, { backgroundColor: theme === 'light' ? '#f0f0f0' : '#2a2a2a' }]} />
      {[1, 2, 3].map((item) => (
        <View key={item} style={styles.skeletonEventGroup}>
          <View style={[styles.skeletonEventHeader, { backgroundColor: theme === 'light' ? '#f0f0f0' : '#2a2a2a' }]} />
          <View style={[styles.skeletonTicketCard, { backgroundColor: theme === 'light' ? '#f0f0f0' : '#2a2a2a' }]} />
        </View>
      ))}
    </View>
  );

  const TicketCard = ({ ticket, index }: { ticket: UserTicket; index: number }) => {
    const handleShareTicket = () => { setSelectedTicketToShareId(ticket.id); setIsShareModalVisible(true); };
    const cardAnimation = useRef(new Animated.Value(0)).current;
    useEffect(() => { Animated.spring(cardAnimation, { toValue: 1, tension: 50, friction: 7, delay: index * 100, useNativeDriver: true }).start(); }, []);
    const now = new Date();
    const isOldTicket = ticket.status === 'expired' || (ticket.eventEndDate && ticket.eventEndDate < now) || (ticket.eventDate && ticket.eventDate < now);
    return (
      <View style={styles.ticketCardWrapper}>
        <View style={[styles.ticketCard, { backgroundColor: currentTheme.cardBackground }]}>
          {ticket.ticketType === 'VIP' && (
            <LinearGradient colors={vipGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.vipBadge}>
              <Icon name="crown" type="material-community" size={16} color="#000" />
              <Text style={styles.vipText}>VIP</Text>
            </LinearGradient>
          )}
          <View style={styles.ticketCardContent}>
            <View style={styles.ticketCardHeader}>
              <View style={styles.ticketIconContainer}>
                {ticket.eventPhoto ? <Image source={{ uri: ticket.eventPhoto }} style={styles.ticketIconImage} /> : <LinearGradient colors={primaryGradient} style={styles.ticketIconGradient} />}
              </View>
              <View style={styles.ticketTitleContainer}>
                <Text style={styles.ticketCardEventTitle} numberOfLines={2}>{ticket.eventTitle || t('evenement.noNameEvent')}</Text>
              </View>
            </View>
            <View style={styles.ticketCardDetails}>
              <View style={styles.ticketDetailRow}>
                <Icon name="map-marker" type="material-community" size={14} color={currentTheme.textColor} style={{ opacity: 0.6 }} />
                <Text style={styles.ticketLocation} numberOfLines={1}>{ticket.eventLocation}</Text>
              </View>
              <View style={styles.ticketInfoRow}>
                <View style={[styles.ticketTypeBadge, { borderColor: currentTheme.BootstrapColors.primary }]}>
                  <Text style={[styles.ticketTypeText, { color: currentTheme.BootstrapColors.primary }]}>{ticket.ticketType}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(ticket.status) }]}>
                  <Icon name={ticket.status === 'valid' ? 'check-circle' : ticket.status === 'used' ? 'clock-check' : 'clock-alert'} type="material-community" size={12} color="#FFF" />
                  <Text style={styles.statusText}>{t(`ticketStatus.${ticket.status || 'unknown'}`)}</Text>
                </View>
              </View>
            </View>
            <View style={styles.ticketCardFooter}>
              <TouchableOpacity style={[styles.viewButton, { flex: 1, borderColor: currentTheme.borderColor }]} onPress={() => handleViewTicket(ticket)} activeOpacity={0.7}>
                <Icon name="eye" type="material-community" size={18} color={currentTheme.BootstrapColors.primary} />
                <Text style={[styles.viewButtonText, { color: currentTheme.textColor }]}>{t('myTickets.viewTicket')}</Text>
              </TouchableOpacity>
              {!isOldTicket && (
                <TouchableOpacity style={styles.shareIcon} onPress={handleShareTicket} activeOpacity={0.7}>
                  <Icon name="share-variant" type="material-community" size={24} color={currentTheme.textColor} />
                </TouchableOpacity>
              )}
            </View>
          </View>
          <View style={[styles.ticketCardBorder, { backgroundColor: ticket.ticketType === 'VIP' ? '#FFD700' : currentTheme.BootstrapColors.primary }]} />
        </View>
      </View>
    );
  };

  const renderList = () => {
    const sortedGroups = Object.values(groupedTickets)
      .sort((a: any, b: any) => {
        const now = new Date();
        const dateA = a.eventDate;
        const dateB = b.eventDate;
        if (activeTab === 'upcoming') {
          return dateA.getTime() - dateB.getTime();
        } else {
          return dateB.getTime() - dateA.getTime();
        }
      });
  
    const visibleGroups = sortedGroups.slice(0, visibleGroupCount);
  
    if (sortedGroups.length === 0) {
      return (
        <Animatable.View animation="fadeIn" duration={800} style={styles.emptyState}>
          <View style={styles.emptyIconContainer}>
            <LinearGradient colors={emptyGradient} style={styles.emptyIconGradient}>
              <Icon name="ticket-confirmation-outline" type="material-community" size={80} color={currentTheme.BootstrapColors.primary} />
            </LinearGradient>
          </View>
          <Text style={[styles.emptyStateTitle, { color: currentTheme.textColor }]}>{t('myTickets.emptyStateTitle')}</Text>
          <Text style={[styles.emptyStateText, { color: currentTheme.textColor, opacity: 0.7 }]}>{t('myTickets.emptyStateText')}</Text>
          <TouchableOpacity style={styles.browseEventsButton} onPress={() => navigation.navigate('Home' as never)} activeOpacity={0.7}>
            <LinearGradient colors={primaryGradient} style={styles.browseButtonGradient}>
              <Icon name="magnify" type="material-community" size={22} color="#FFF" />
              <Text style={styles.browseEventsButtonText}>{t('myTickets.browseEventsButton')}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animatable.View>
      );
    }
  
    return (
      <View style={styles.ticketsList}>
        {visibleGroups.map((group: any, groupIndex: number) => (
          <Animatable.View
            key={group.eventTitle + groupIndex}
            animation={activeTab === 'upcoming' ? 'slideInLeft' : 'slideInRight'}
            duration={600}
            delay={groupIndex * 200}
            style={styles.eventGroup}
          >
            <View style={[styles.eventGroupHeader, { backgroundColor: currentTheme.backgroundColor, borderColor: `${currentTheme.BootstrapColors.primary}40` }]}>
              <View style={styles.eventGroupTitleRow}>
                <View style={[styles.eventGroupIcon, { backgroundColor: `${currentTheme.BootstrapColors.primary}15` }]}>
                  <Icon name="calendar-star" type="material-community" size={24} color={currentTheme.BootstrapColors.primary} />
                </View>
                <View style={styles.eventGroupInfo}>
                  <Text style={[styles.eventGroupTitle, { color: currentTheme.textColor }]} numberOfLines={1}>{group.eventTitle}</Text>
                  <View style={styles.eventGroupMeta}>
                    <Icon name="map-marker" type="material-community" size={12} color={currentTheme.textColor} style={{ opacity: 0.6 }} />
                    <Text style={[styles.eventGroupLocation, { color: currentTheme.textColor, opacity: 0.6 }]} numberOfLines={1}>{group.eventLocation}</Text>
                    <Text style={[styles.eventGroupDate, { color: currentTheme.textColor, opacity: 0.6 }]}>• {group.eventDate.toLocaleDateString(i18n.language, { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
                  </View>
                </View>
              </View>
            </View>
            <View style={styles.eventTicketsList}>
              {group.tickets && group.tickets.map((ticket: UserTicket, ticketIndex: number) => (
                <TicketCard key={ticket.id} ticket={ticket} index={ticketIndex} />
              ))}
            </View>
          </Animatable.View>
        ))}
        {sortedGroups.length > visibleGroupCount && (
          <TouchableOpacity style={styles.loadMoreButton} onPress={() => setVisibleGroupCount(prev => prev + 10)}>
            <Text style={styles.loadMoreButtonText}>{t('myTickets.loadMore')}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView edges={['bottom', 'left', 'right']} style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <StatusBar barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <Animated.View style={[styles.header, { height: headerHeight }]}>
        <LinearGradient colors={headerBackgroundGradient} style={styles.headerGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
          <View style={styles.headerContent}>
            <TouchableOpacity style={[styles.backButton, { backgroundColor: 'rgba(0, 0, 0, 0.05)' }]} onPress={() => navigation.openDrawer()} activeOpacity={0.7}>
              <Icon name="arrow-left" type="material-community" color="#000" size={28} />
            </TouchableOpacity>
            <View style={styles.headerTitleContainer}>
              <Icon name="ticket-confirmation" type="material-community" size={32} color="#000" />
              <Text style={styles.headerTitle}>{t('myTickets.headerTitle')}</Text>
            </View>
            <View style={{ width: 44 }} />
          </View>
        </LinearGradient>
      </Animated.View>

      <Animatable.View animation="fadeInDown" duration={600} style={styles.segmentedControlWrapper}>
        <View style={[styles.segmentedControlBackground, { backgroundColor: currentTheme.cardBackground }]}>
          <View onLayout={(event) => setSegmentWidth(event.nativeEvent.layout.width)} style={[styles.segmentedControl, { backgroundColor: currentTheme.cardBackground }]}>
            {segmentWidth > 0 && (
              <Animated.View style={[styles.animatedTab, { width: segmentWidth / 2, transform: [{ translateX: tabTranslateX }] }]}>
                <LinearGradient colors={primaryGradient} style={styles.segmentButtonGradient} />
              </Animated.View>
            )}
            <TouchableOpacity style={[styles.segmentButton]} onPress={() => handleTabChange('upcoming')} activeOpacity={0.7}>
              <Icon name="calendar-clock" type="material-community" size={20} color={activeTab === 'upcoming' ? '#FFF' : currentTheme.textColor} />
              <Text style={[styles.segmentButtonText, { color: activeTab === 'upcoming' ? '#FFF' : currentTheme.textColor }]}>{t('myTickets.upcomingTickets')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.segmentButton]} onPress={() => handleTabChange('past')} activeOpacity={0.7}>
              <Icon name="history" type="material-community" size={20} color={activeTab === 'past' ? '#FFF' : currentTheme.textColor} />
              <Text style={[styles.segmentButtonText, { color: activeTab === 'past' ? '#FFF' : currentTheme.textColor }]}>{t('myTickets.pastTickets')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animatable.View>

      <ScrollView
        key={activeTab}
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={16}
        contentContainerStyle={styles.scrollViewContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchTickets(true)}
            colors={[currentTheme.BootstrapColors.primary]}
            tintColor={currentTheme.BootstrapColors.primary}
            titleColor={currentTheme.textColor}
            progressBackgroundColor={currentTheme.cardBackground}
          />
        }
      >
        {loading ? <LoadingSkeleton /> : renderList()}
      </ScrollView>
      <ShareTicketModal
        visible={isShareModalVisible}
        onClose={() => setIsShareModalVisible(false)}
        ticketIdToShare={selectedTicketToShareId}
        onShareSuccess={handleShareSuccess}
      />
    </SafeAreaView>
  );
};

const getStyles = (currentTheme: any, insets: any) => StyleSheet.create({
  container: { flex: 1 },
  header: { width: '100%' },
  headerGradient: { flex: 1, borderBottomLeftRadius: 50, borderBottomRightRadius: 50, overflow: 'hidden' },
  headerContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: insets.top + 12 },
  backButton: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  headerTitleContainer: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerTitle: { fontSize: 18, fontWeight: '700', marginLeft: 8 },

  segmentedControlWrapper: { marginHorizontal: 16, marginTop: 12 },
  segmentedControlBackground: { borderRadius: 12, padding: 6, overflow: 'hidden' },
  segmentedControl: { flexDirection: 'row', position: 'relative', borderRadius: 12, alignItems: 'center' },
  animatedTab: { position: 'absolute', height: '100%', left: 0, top: 0, borderRadius: 10, overflow: 'hidden' },
  segmentButtonGradient: { flex: 1, height: '100%' },
  segmentButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 6 },
  segmentButtonText: { marginLeft: 8, fontWeight: '600' },

  scrollViewContent: { paddingHorizontal: 16, paddingBottom: 40, paddingTop: 12 },

  // Empty state
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingTop: 40 },
  emptyIconContainer: { marginBottom: 18 },
  emptyIconGradient: { borderRadius: 80, padding: 18, alignItems: 'center', justifyContent: 'center' },
  emptyStateTitle: { fontSize: 20, fontWeight: '700', marginBottom: 6 },
  emptyStateText: { fontSize: 14, textAlign: 'center', maxWidth: 340, marginBottom: 18 },
  browseEventsButton: { borderRadius: 12, overflow: 'hidden' },
  browseButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, paddingHorizontal: 18 },
  browseEventsButtonText: { color: '#fff', fontWeight: '700', marginLeft: 8 },

  // Skeleton
  skeletonContainer: { paddingHorizontal: 16, paddingTop: 12 },
  skeletonHeader: { height: 120, borderRadius: 12, marginBottom: 12 },
  skeletonEventGroup: { marginBottom: 14 },
  skeletonEventHeader: { height: 38, borderRadius: 8, marginBottom: 8 },
  skeletonTicketCard: { height: 88, borderRadius: 10 },

  ticketsList: { marginTop: 8 },
  eventGroup: { marginBottom: 18, borderRadius: 12, overflow: 'hidden' },
  eventGroupHeader: { padding: 12, borderBottomWidth: 1, borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  eventGroupTitleRow: { flexDirection: 'row', alignItems: 'center' },
  eventGroupIcon: { width: 46, height: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  eventGroupInfo: { flex: 1 },
  eventGroupTitle: { fontSize: 16, fontWeight: '700' },
  eventGroupMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  eventGroupLocation: { fontSize: 12 },
  eventGroupDate: { fontSize: 12 },
  eventTicketsList: { padding: 12, backgroundColor: 'transparent' },

  ticketCardWrapper: { marginBottom: 12 },
  ticketCard: { flexDirection: 'row', borderRadius: 12, overflow: 'hidden', position: 'relative', borderWidth: 1 },
  vipBadge: { position: 'absolute', right: 12, top: 12, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 20, flexDirection: 'row', alignItems: 'center' },
  vipText: { marginLeft: 6, fontWeight: '700' },
  ticketCardContent: { flex: 1, padding: 12, paddingRight: 48 },
  ticketCardHeader: { flexDirection: 'row', alignItems: 'center' },
  ticketIconContainer: { width: 56, height: 56, borderRadius: 10, overflow: 'hidden', marginRight: 10, alignItems: 'center', justifyContent: 'center' },
  ticketIconImage: { width: 56, height: 56, resizeMode: 'cover' },
  ticketIconGradient: { width: 56, height: 56, borderRadius: 10 },
  ticketTitleContainer: { flex: 1 },
  ticketCardEventTitle: { fontSize: 15, fontWeight: '700' },
  ticketCardDetails: { marginTop: 8 },
  ticketDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  ticketLocation: { fontSize: 12, flex: 1 },
  ticketInfoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ticketTypeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, borderWidth: 1 },
  ticketTypeText: { fontSize: 12, fontWeight: '700' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', marginLeft: 6, fontSize: 12, fontWeight: '600' },
  ticketCardFooter: { marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  viewButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1 },
  viewButtonText: { marginLeft: 8, fontWeight: '700' },
  shareIcon: { padding: 8, marginLeft: 8 },
  ticketCardBorder: { width: 8, position: 'absolute', right: 0, top: 0, bottom: 0 },

  loadMoreButton: { padding: 12, alignItems: 'center', justifyContent: 'center', marginVertical: 8 },
  loadMoreButtonText: { color: currentTheme.BootstrapColors.primary, fontWeight: '700' },
});

export default MyTicketsScreen;