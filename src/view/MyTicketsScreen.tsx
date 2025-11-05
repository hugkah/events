import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Icon } from '@rneui/base';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

type RootStackParamList = {
  Ticket: { name: string; photo: string; ticketType: 'VIP' | 'Standard'; event: string; date: string; location: string; ticketId: string; };
  Home: undefined;
};

type MyTicketsScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Ticket' | 'Home'>;

type UserTicket = {
  id: string;
  userId: string;
  eventId: string;
  ticketCategoryId: string;
  quantity: number;
  purchaseDate: any;
  ticketId: string;
  ticketType: 'VIP' | 'Standard';
  eventTitle: string;
  eventDate: any;
  eventLocation: string;
  userName: string;
  userPhoto: string;
};

const mockTickets: UserTicket[] = [
  {
    id: 'ticket-1',
    userId: 'user-1',
    eventId: '1',
    ticketCategoryId: 'standard',
    quantity: 2,
    purchaseDate: new Date(),
    ticketId: 'TICKET-12345',
    ticketType: 'Standard',
    eventTitle: 'Concert de Rock',
    eventDate: new Date('2025-11-15T19:00:00'),
    eventLocation: '123 Rue de la Musique, Paris',
    userName: 'John Doe',
    userPhoto: 'https://randomuser.me/api/portraits/men/36.jpg',
  },
  {
    id: 'ticket-2',
    userId: 'user-1',
    eventId: '2',
    ticketCategoryId: 'vip',
    quantity: 1,
    purchaseDate: new Date(),
    ticketId: 'TICKET-67890',
    ticketType: 'VIP',
    eventTitle: 'Festival de Jazz',
    eventDate: new Date('2025-11-20T18:00:00'),
    eventLocation: '456 Avenue du Swing, Lyon',
    userName: 'John Doe',
    userPhoto: 'https://randomuser.me/api/portraits/men/36.jpg',
  },
];

const MyTicketsScreen = () => {
  const navigation = useNavigation<MyTicketsScreenNavigationProp>();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const styles = getStyles(currentTheme);

  const [groupedTickets, setGroupedTickets] = useState<any>({});

  useEffect(() => {
    const grouped = mockTickets.reduce((acc, ticket) => {
      const eventId = ticket.eventId;
      if (!acc[eventId]) {
        acc[eventId] = { eventTitle: ticket.eventTitle, eventDate: ticket.eventDate, eventLocation: ticket.eventLocation, tickets: [] };
      }
      acc[eventId].tickets.push(ticket);
      return acc;
    }, {} as any);
    setGroupedTickets(grouped);
  }, []);

  const handleViewTicket = (ticket: UserTicket) => {
    navigation.navigate('Home' as never, {
      screen: 'Ticket',
      params: { name: ticket.userName, photo: ticket.userPhoto, ticketType: ticket.ticketType, event: ticket.eventTitle, date: ticket.eventDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }), location: ticket.eventLocation, ticketId: ticket.ticketId }
    } as never);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" type="material-community" color={currentTheme.headerTextColor} size={24} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mes Tickets</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={styles.scrollViewContent}>
        {Object.keys(groupedTickets).length === 0 ? (
          <View style={styles.emptyState}>
            <Icon name="ticket-confirmation-outline" type="material-community" size={80} color={currentTheme.textColor} style={{opacity: 0.7}}/>
            <Text style={styles.emptyStateText}>Vous n\'avez pas encore acheté de tickets.</Text>
            <TouchableOpacity style={styles.browseEventsButton} onPress={() => navigation.navigate('Home' as never)}>
              <Text style={styles.browseEventsButtonText}>Parcourir les événements</Text>
            </TouchableOpacity>
          </View>
        ) : (
          Object.values(groupedTickets).map((group: any) => (
            <View key={group.eventTitle} style={styles.eventGroup}>
              <View style={styles.eventGroupHeader}>
                <Text style={styles.eventGroupTitle}>{group.eventTitle}</Text>
                <Text style={styles.eventGroupDate}>{group.eventDate.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
              </View>
              {group.tickets && group.tickets.map((ticket: UserTicket) => (
                <TouchableOpacity key={ticket.id} style={styles.ticketCard} onPress={() => handleViewTicket(ticket)}>
                  <View style={styles.ticketHeader}>
                    <Text style={styles.ticketEventTitle}>{ticket.eventTitle}</Text>
                    <Text style={[styles.ticketTypeLabel, { backgroundColor: ticket.ticketType === 'VIP' ? '#FFD700' : BootstrapColors.primary }]}>{ticket.ticketType}</Text>
                  </View>
                  <View style={styles.ticketDetails}>
                    <View style={styles.detailRow}>
                      <Icon name="ticket" type="material-community" size={16} color={currentTheme.textColor} style={styles.detailIcon} />
                      <Text style={styles.detailText}>{ticket.quantity} x {ticket.ticketType} Ticket</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Icon name="qrcode" type="material-community" size={16} color={currentTheme.textColor} style={styles.detailIcon} />
                      <Text style={styles.detailText}>ID: {ticket.ticketId}</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: currentTheme.backgroundColor },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 15, backgroundColor: currentTheme.headerColor, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  backButton: { padding: 8, borderRadius: 20, backgroundColor: 'rgba(255, 255, 255, 0.2)', marginTop:20 },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: currentTheme.headerTextColor, marginTop:20 },
  loadingText: { marginTop: 10, fontSize: 16, textAlign: 'center', color: currentTheme.textColor },
  errorText: { marginTop: 20, fontSize: 16, color: BootstrapColors.danger, textAlign: 'center' },
  scrollViewContent: { paddingBottom: 20, paddingHorizontal: 20 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 50, paddingBottom: 50 },
  emptyStateText: { fontSize: 18, textAlign: 'center', marginTop: 20, marginBottom: 30, color: currentTheme.textColor, opacity: 0.7 },
  browseEventsButton: { backgroundColor: BootstrapColors.primary, paddingVertical: 12, paddingHorizontal: 25, borderRadius: 10 },
  browseEventsButtonText: { color: BootstrapColors.light, fontSize: 16, fontWeight: 'bold' },
  eventGroup: { marginBottom: 20 },
  eventGroupHeader: { marginBottom: 10 },
  eventGroupTitle: { fontSize: 20, fontWeight: 'bold', color: currentTheme.textColor },
  eventGroupDate: { fontSize: 14, color: currentTheme.textColor, opacity: 0.7 },
  ticketCard: { backgroundColor: currentTheme.cardBackground, borderColor: currentTheme.borderColor, borderRadius: 15, borderWidth: 1, marginBottom: 15, padding: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: currentTheme.borderColor },
  ticketEventTitle: { fontSize: 18, fontWeight: 'bold', flex: 1, marginRight: 10, color: currentTheme.textColor },
  ticketTypeLabel: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, color: BootstrapColors.light, fontWeight: 'bold', fontSize: 12 },
  ticketDetails: { marginTop: 10 },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  detailIcon: { marginRight: 10, width: 20 },
  detailText: { fontSize: 14, color: currentTheme.textColor },
});

export default MyTicketsScreen;
