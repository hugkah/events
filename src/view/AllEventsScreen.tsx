import React, { useContext } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import Head from './../component/HeadTab';

import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Evenement2 from '../component/Evernement2';
import { eventsData } from '../constant/constant';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

type RootStackParamList = {
  details: { eventId: string };
  DetailsEvent: { eventId: string };
};

interface AllEventsScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList>;
}

const AllEventsScreen = ({ navigation }: AllEventsScreenProps) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  const formatDate = (date: any): string => {
    return date;
  };

  const handleEventPress = (eventId: string) => {
    try {
      navigation.navigate('DetailsEvent', { eventId });
    } catch (error) {
      navigation.navigate('details', { eventId });
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <Head open={() => {}} />
      
      <View style={styles.contentContainer}>
        <ScrollView 
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>Tous les Événements</Text>
            <View style={styles.eventsCountBadge}>
              <Text style={styles.eventsCount}>
                {eventsData.length}
              </Text>
            </View>
          </View>

          {eventsData.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyStateTitle, { color: currentTheme.textColor }]}>Aucun événement disponible</Text>
              <Text style={[styles.emptyStateText, { color: currentTheme.textColor }]}>
                Aucun événement n\'a été créé pour le moment.
              </Text>
            </View>
          ) : (
            <View style={styles.eventsList}>
              {eventsData.map((event) => (
                <View key={event.id} style={styles.eventCardWrapper}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => handleEventPress(event.id)}
                    style={styles.eventTouchable}
                  >
                    <Evenement2
                      id={event.id}
                      image={event.image}
                      nom={event.nom}
                      adresse={event.adresse}
                      date={formatDate(event.date)}
                      navigation={navigation}
                      liked={event.liked || false}
                    />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    flex: 1,
    paddingHorizontal: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
    paddingHorizontal: 5,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  eventsCountBadge: {
    backgroundColor: BootstrapColors.primary,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 30,
    alignItems: 'center',
  },
  eventsCount: {
    fontSize: 14,
    color: BootstrapColors.light,
    fontWeight: 'bold',
  },
  eventsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingBottom: 80,
  },
  eventCardWrapper: {
    width: '100%',
    marginBottom: 15,
  },
  eventTouchable: {
    width: '100%',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 20,
  },
});

export default AllEventsScreen;
