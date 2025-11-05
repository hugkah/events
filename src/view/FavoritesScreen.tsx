import React, { useContext, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import Evenement2 from '../component/Evernement2';
import HeadTab from '../component/HeadTab';
import { eventsData } from '../constant/constant';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

const FavoritesScreen = ({ navigation }: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  const [likedEvents, setLikedEvents] = useState(eventsData.filter(event => event.liked));

  return (
    <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <HeadTab showSearch={false} title="Favoris" open={() => {}} />
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
      >
        {likedEvents.length > 0 ? (
          likedEvents.map((event) => (
            <Evenement2
              key={event.id}
              id={event.id}
              image={event.image}
              nom={event.nom}
              adresse={event.adresse}
              date={event.date}
              navigation={navigation}
              liked={true}
            />
          ))
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={{ color: currentTheme.textColor }}>You have no favorite events yet.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
});

export default FavoritesScreen;