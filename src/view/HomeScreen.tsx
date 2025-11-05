
import { Icon } from '@rneui/base';
import React, { useContext, useEffect, useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { SheetManager } from 'react-native-actions-sheet';
import Categorie from '../component/Categorie';
import Evenement from '../component/Evernement';
import Evenement2 from '../component/Evernement2';
import { eventsData } from '../constant/constant';
import { BootstrapColors, categories } from '../constant/couleur';
import Head from './../component/Head';
import MySheet from './../MySheet/MySheet';

import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import { getBadgeCount, registerForPushNotificationsAsync, setBadgeCount, setupNotificationListeners } from '../utils/NotificationHandler';

import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

type RootStackParamList = {
  details: { eventId: string };
  Event: undefined;
};

interface HomeScreenProps {
  navigation: NativeStackNavigationProp<RootStackParamList>;
}

const HomeScreen = ({ navigation }: HomeScreenProps) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [filteredEvents, setFilteredEvents] = useState(eventsData);
  const [notificationCount, setNotificationCount] = useState(0);

  useEffect(() => {
    if (selectedCategory === 'all') {
      setFilteredEvents(eventsData);
    } else {
      const filtered = eventsData.filter(event => event.categorie === selectedCategory);
      setFilteredEvents(filtered);
    }
  }, [selectedCategory]);

  useEffect(() => {
    registerForPushNotificationsAsync().then(token => {
        if (token) {
            console.log('Expo Push Token:', token);
        }
    });

    getBadgeCount().then(count => {
        setNotificationCount(count);
    });

    const cleanup = setupNotificationListeners(setNotificationCount);

    return () => {
        cleanup();
    };
  }, []);

  const handlerOpen = () => {
    SheetManager.show("mysheet");
  }

  const handleCategoryPress = (category: string) => {
    setSelectedCategory(category);
  };

  const formatDate = (date: any): string => {
    return date;
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      
      <Head 
        open={handlerOpen}
        notificationCount={notificationCount}
        onNotificationPress={() => {
            navigation.navigate('notification');
            setBadgeCount(0);
            setNotificationCount(0);
        }}
      />

      
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesScrollView}
      >
        <View style={styles.categoriesContainer}>
          <Categorie
            key="all"
            name="apps-outline"
            type="ionicon"
            categorie="Toutes"
            onPress={() => handleCategoryPress('all')}
          />
          {categories.map((categorie) => (
            <Categorie
              key={categorie.id}
              name={categorie.nomIcone}
              type={categorie.typeIcone}
              categorie={categorie.name}
              onPress={() => handleCategoryPress(categorie.name)}
            />
          ))}
        </View>   
      </ScrollView> 

      <View style={styles.eventsContainer}>
        <ScrollView 
          style={styles.eventsScrollView} 
          showsVerticalScrollIndicator={false}
        >
          
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>Événements à la mode</Text> 
            <TouchableOpacity style={styles.seeMoreButton}>
              <Text style={[styles.seeMoreText, { color: currentTheme.textColor }]}>Voir plus</Text> 
              <Icon
                name='fast-forward-outline'
                type='material-community'
                size={20}
                color={currentTheme.textColor}
                style={styles.seeMoreIcon}
              />
            </TouchableOpacity>
          </View> 

          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.horizontalScrollView}
          >
            {filteredEvents.length > 0 ? (
              filteredEvents.map((event) => (
                <Evenement
                  key={event.id}
                  id={event.id}
                  image={event.image}
                  nom={event.nom}
                  adresse={event.adresse}
                  date={formatDate(event.date)}
                  navigation={navigation}
                  liked={event.liked}
                />
              ))
            ) : (
              <View style={styles.noEventsContainer}>
                <Text style={[styles.noEventsText, { color: currentTheme.textColor }]}>Aucun événement disponible</Text>
              </View>
            )}
          </ScrollView>

          <View style={styles.invitationContainer}>
            <Text style={styles.invitationTitle}>Inviter des amis</Text>
            <Text style={styles.invitationSubtitle}>pour bénéficier de 20 pts</Text>
            <TouchableOpacity style={[styles.button, styles.inviteButton]}>
              <Text style={styles.buttonText}>INVITER</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.otherEventsSection}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>Tous les événements</Text>
          </View>
          
          <View style={styles.otherEventsContainer}>
            {eventsData.length > 0 ? (
              eventsData.map((event) => (
                <Evenement2
                  key={event.id}
                  id={event.id}
                  image={event.image}
                  nom={event.nom}
                  adresse={event.adresse}
                  date={formatDate(event.date)}
                  navigation={navigation}
                  liked={event.liked}
                />
              ))
            ) : (
              <View style={styles.noEventsContainer}>
                <Text style={[styles.noEventsText, { color: currentTheme.textColor }]}>Aucun événement à afficher</Text>
              </View>
            )}
          </View>

        </ScrollView> 
      </View>

      <MySheet sheetId="mysheet" />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BootstrapColors.default,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: BootstrapColors.secondary,
    fontSize: 16,
  },
  categoriesScrollView: {
    height: '10%',
    top: -18,
    paddingLeft: 10,
    marginRight: 12,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  eventsContainer: {
    height: '71%',
    paddingLeft: 10,
    paddingRight: 10,
  },
  eventsScrollView: {
    marginBottom: 70,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    color: BootstrapColors.black,
    fontSize: 18,
    fontWeight: 'bold',
  },
  seeMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeMoreText: {
    color: BootstrapColors.black,
    fontSize: 14,
  },
  seeMoreIcon: {
    marginRight: 5,
  },
  horizontalScrollView: {
    marginBottom: 20,
  },
  invitationContainer: {
    backgroundColor: BootstrapColors.info,
    marginTop: 10,
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
  },
  invitationTitle: {
    fontWeight: 'bold',
    color: BootstrapColors.black,
    fontSize: 16,
    marginBottom: 5,
  },
  invitationSubtitle: {
    color: BootstrapColors.black,
    fontSize: 14,
    opacity: 0.8,
  },
  button: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inviteButton: {
    backgroundColor: BootstrapColors.success,
    width: 70,
    marginTop: 10,
  },
  buttonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  otherEventsSection: {
    marginBottom: 15,
  },
  otherEventsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  noEventsContainer: {
    width: '100%',
    padding: 20,
    alignItems: 'center',
  },
  noEventsText: {
    color: BootstrapColors.secondary,
    fontSize: 16,
    textAlign: 'center',
  },
});

export default HomeScreen;
