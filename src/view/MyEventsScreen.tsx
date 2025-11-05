import React, { useState, useEffect, useRef, useCallback, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StyleSheet,
  Alert
} from 'react-native';
import Head from './../component/HeadTab';
import { BootstrapColors } from '../constant/couleur';
import { Icon } from '@rneui/base';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';

import { Image } from 'expo-image';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';
import { eventsData } from '../constant/constant';

type RootStackParamList = {
  details: { eventId: string };
  EventForm: { eventId?: string };
  ScannerMenu: { eventId: string };
};

interface MyEventsScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList>;
}

const MyEventsScreen = ({ navigation }: MyEventsScreenProps) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const styles = getStyles(currentTheme);

  const [myEvents, setMyEvents] = useState(eventsData.filter(event => event.userId === 'user-1'));
  const [authorizedEvents, setAuthorizedEvents] = useState(eventsData.filter(event => event.authorizedUsers?.includes('user-1')));
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const actionSheetRef = useRef<ActionSheetRef>(null);

  const handleDeleteEvent = (eventId: string, eventName: string) => {
    Alert.alert("Supprimer l'événement", `Êtes-vous sûr de vouloir supprimer "${eventName}" ?`, [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer", onPress: () => {
            setMyEvents(myEvents.filter(event => event.id !== eventId));
            Alert.alert("Succès", "L'événement a été supprimé (simulation).");
        }, style: 'destructive' }
    ]);
  };

  const formatDate = (date: any): string => {
    return date;
  };

  const handleManageEvent = (eventId: string) => {
    setSelectedEventId(eventId);
    actionSheetRef.current?.show();
  };

  return (
    <SafeAreaView style={styles.container}>
      <Head title="Mes Événements" open={() => {}} />
      <View style={styles.contentContainer}>
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {authorizedEvents.length > 0 && (
            <View style={styles.authorizedSection}>
              <Text style={styles.sectionTitle}>Événements Autorisés</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {authorizedEvents.map(event => (
                  <View key={event.id} style={styles.authorizedEventCard}>
                    <Image source={event.image} style={styles.authorizedEventImage} />
                    <View style={styles.authorizedEventContent}>
                      <Text style={styles.authorizedEventName} numberOfLines={2}>{event.nom}</Text>
                      <TouchableOpacity style={[styles.actionButton, styles.scannerButton]} onPress={() => navigation.navigate('ScannerMenu', { eventId: event.id })}>
                        <Icon name="qr-code-scanner" type="material" size={16} color="#fff" />
                        <Text style={styles.buttonText}>Scanner</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Mes Événements</Text>
            <Text style={styles.eventsCount}>{myEvents.length} événement{myEvents.length !== 1 ? 's' : ''}</Text>
          </View>

          {myEvents.length === 0 ? (
            <View style={styles.emptyState}>
              <Icon name="calendar-blank" type="material-community" size={60} color={currentTheme.textColor} style={{opacity: 0.7}}/>
              <Text style={styles.emptyStateTitle}>Aucun événement</Text>
              <Text style={styles.emptyStateText}>Vous n\'avez pas encore créé d\'événements</Text>
              <TouchableOpacity style={styles.createEventButton} onPress={() => navigation.navigate('EventForm')}> 
                <Text style={styles.createEventButtonText}>Créer un événement</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.eventsGrid}>
              {myEvents.map((event) => (
                <View key={event.id} style={styles.eventCard}>
                  <View style={styles.imageContainer}>
                    <Image source={event.image} style={styles.eventImage}/>
                    <View style={styles.dateBadge}>
                      <Text style={styles.dateDay}>{formatDate(event.date).split(' ')[0]}</Text>
                      <Text style={styles.dateMonth}>{formatDate(event.date).split(' ')[1]?.toUpperCase()}</Text>
                    </View>
                  </View>
                  <View style={styles.eventContent}>
                    <View style={styles.eventHeader}>
                      <View style={styles.location}>
                        <Icon name="map-marker" type="material-community" size={14} color={currentTheme.textColor} style={{opacity: 0.7}}/>
                        <Text style={styles.eventAddress} numberOfLines={1}>{event.adresse}</Text>
                      </View>
                      <Text style={styles.eventName} numberOfLines={2}>{event.nom}</Text>
                    </View>
                    <View style={styles.actionButtons}>
                      <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={() => handleManageEvent(event.id)}>
                        <Icon name="settings" type="material-community" size={16} color={BootstrapColors.light} />
                        <Text style={styles.buttonText}>Gérer</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => handleDeleteEvent(event.id, event.nom)}>
                        <Icon name="delete" type="material-community" size={16} color={BootstrapColors.light} />
                        <Text style={styles.buttonText}>Supprimer</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
      <ActionSheet ref={actionSheetRef}>
        <View style={styles.actionSheetContainer}>
          <TouchableOpacity style={styles.actionSheetButton} onPress={() => { actionSheetRef.current?.hide(); navigation.navigate('ScannerMenu', { eventId: selectedEventId }); }}>
            <Icon name="qr-code-scanner" type="material" size={24} color={currentTheme.textColor}/>
            <Text style={styles.actionSheetButtonText}>Scanner</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionSheetButton} onPress={() => { actionSheetRef.current?.hide(); navigation.navigate('EventForm', { eventId: selectedEventId }); }}>
            <Icon name="pencil" type="material-community" size={24} color={currentTheme.textColor}/>
            <Text style={styles.actionSheetButtonText}>Modifier</Text>
          </TouchableOpacity>
        </View>
      </ActionSheet>
    </SafeAreaView>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: currentTheme.backgroundColor },
  contentContainer: { flex: 1, paddingHorizontal: 10, paddingBottom: 20 },
  scrollView: { flex: 1 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 10 },
  sectionTitle: { fontSize: 22, fontWeight: 'bold', color: currentTheme.textColor },
  eventsCount: { fontSize: 14, color: currentTheme.textColor, opacity: 0.8, backgroundColor: currentTheme.cardBackground, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  eventsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  eventCard: { width: '48%', backgroundColor: currentTheme.cardBackground, borderRadius: 12, marginBottom: 15, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 3, elevation: 3 },
  imageContainer: { position: 'relative', height: 120 },
  eventImage: { width: '100%', height: '100%', borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  dateBadge: { position: 'absolute', top: 8, left: 8, backgroundColor: currentTheme.backgroundColor, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 6, alignItems: 'center', minWidth: 35, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 2, elevation: 2 },
  dateDay: { fontSize: 12, fontWeight: '600', color: currentTheme.textColor },
  dateMonth: { fontSize: 10, fontWeight: 'bold', color: currentTheme.textColor },
  eventContent: { padding: 10 },
  eventHeader: { marginBottom: 10 },
  location: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  eventAddress: { fontSize: 11, color: currentTheme.textColor, opacity: 0.7, marginLeft: 4 },
  eventName: { fontSize: 14, fontWeight: 'bold', color: currentTheme.textColor, lineHeight: 16 },
  actionButtons: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  actionButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 6, paddingHorizontal: 4, borderRadius: 6, gap: 4 },
  editButton: { backgroundColor: BootstrapColors.primary },
  deleteButton: { backgroundColor: BootstrapColors.danger },
  buttonText: { color: BootstrapColors.light, fontSize: 10, fontWeight: '600' },
  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 60, paddingHorizontal: 20 },
  emptyStateTitle: { fontSize: 20, fontWeight: 'bold', color: currentTheme.textColor, opacity: 0.8, marginTop: 20, marginBottom: 10, textAlign: 'center' },
  emptyStateText: { fontSize: 16, color: currentTheme.textColor, opacity: 0.7, textAlign: 'center', lineHeight: 22, marginBottom: 20 },
  createEventButton: { backgroundColor: BootstrapColors.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 8, marginTop: 10 },
  createEventButtonText: { color: BootstrapColors.light, fontSize: 16, fontWeight: 'bold' },
  actionSheetContainer: { padding: 20, backgroundColor: currentTheme.cardBackground },
  actionSheetButton: { flexDirection: 'row', alignItems: 'center', paddingVertical: 15 },
  actionSheetButtonText: { fontSize: 18, marginLeft: 15, color: currentTheme.textColor },
  authorizedSection: { marginBottom: 20 },
  authorizedEventCard: { width: 150, marginRight: 15, borderRadius: 10, backgroundColor: currentTheme.cardBackground, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.2, shadowRadius: 2, elevation: 3 },
  authorizedEventImage: { width: '100%', height: 100, borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  authorizedEventContent: { padding: 8 },
  authorizedEventName: { fontSize: 12, fontWeight: 'bold', textAlign: 'center', marginBottom: 8, color: currentTheme.textColor },
  scannerButton: { backgroundColor: BootstrapColors.success },
});

export default MyEventsScreen;