import React, { useContext, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import { Icon } from '@rneui/base';
import { stylesApp } from '../style/style';
import { useNavigation } from '@react-navigation/native';
import { Image } from 'expo-image';
import { auth, db } from '../utils/mockFirebase';


import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';

const Evernement = ({ id, image, nom, adresse, date, navigation, liked }) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  const [isLiked, setIsLiked] = useState(liked);
  const [isLoading, setIsLoading] = useState(false);

  const handleLike = async () => {
    const user = auth.currentUser;
    if (!user) {
      Alert.alert('Connexion requise', 'Veuillez vous connecter pour aimer un événement');
      return;
    }

    setIsLoading(true);
    try {
      const likeRef = db.collection("likes").doc(`${user.uid}_${id}`);

      if (isLiked) {
        // Unlike the event
        await likeRef.delete();
        setIsLiked(false);
      } else {
        // Like the event
        await likeRef.set({
          userId: user.uid,
          eventId: id,
          createdAt: new Date()
        });
        setIsLiked(true);
      }
    } catch (error) {
      console.error('Erreur lors de la mise à jour du like:', error);
      Alert.alert('Erreur', 'Impossible de mettre à jour le like');
      setIsLiked(!isLiked);
    } finally {
      setIsLoading(false);
    }
  };

  const handleParticipate = () => {
    // Implémentation de la fonction de participation
    Alert.alert('Participation', 'Fonctionnalité de participation à implémenter');
  };

  const adresseAbrege = adresse ? adresse.substring(0, 18) : '';
  const dateParts = date ? date.split(' ') : [];
  const jour = dateParts.length > 0 ? dateParts[0] : '';
  const mois = dateParts.length > 1 ? dateParts[1].toUpperCase().substring(0, 3) : '';

  return(
    <TouchableOpacity 
      onPress={() => navigation.navigate('DetailsEvent', { eventId: id })} 
      style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}
      activeOpacity={0.7}
    >
      <Image 
        source={image} 
        style={styles.image} 
        contentFit="cover"
        transition={300}
      />
      
      <View style={styles.date}>
        <Text style={{color: BootstrapColors.black, fontSize: 12}}>{jour}</Text>
        <Text style={{fontWeight: 'bold', color: BootstrapColors.black, fontSize: 12}}>{mois}</Text>
      </View>

      <TouchableOpacity 
        onPress={handleLike} 
        style={styles.like}
        disabled={isLoading}
      >
        <Icon 
          name={isLiked ? "heart" : "heart-o"} 
          size={20} 
          color={isLiked ? "red" : "#555"} 
          type="font-awesome"  
        />
      </TouchableOpacity>

      <View style={styles.detailsContainer}>
        <View style={styles.addressContainer}>
          <Icon 
            name="map-marker-radius" 
            size={16} 
            color="#555" 
            type="material-community"  
          />
          <Text style={[styles.adresse, { color: currentTheme.textColor }]} numberOfLines={1}>
            {`${adresseAbrege}...`}
          </Text>
        </View>
        <Text style={[styles.nom, { color: currentTheme.textColor }]} numberOfLines={2}>
          {nom}
        </Text>
      </View>

      <View style={styles.buttonsContainer}>
        <TouchableOpacity 
          onPress={handleParticipate} 
          style={[stylesApp.button, styles.participateButton]} 
        >
          <Text style={stylesApp.buttonText}>Participer</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          onPress={handleLike} 
          style={[styles.likeButton, isLiked && styles.likedButton]}
          disabled={isLoading}
        >
          <Icon 
            name={isLiked ? "heart" : "heart-o"} 
            size={16} 
            color={isLiked ? "white" : BootstrapColors.primary} 
            type="font-awesome"  
          />
          <Text style={[styles.likeText, isLiked && styles.likedText]}>
            {isLiked ? 'Aimé' : 'J\'aime'}
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderColor: '#ccc',
    borderWidth: 1,
    width: 220,
    marginTop: 10,
    backgroundColor: BootstrapColors.light,
    padding: 12,
    borderRadius: 15,
    position: 'relative',
    height: 240,
    marginRight: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: 110,
    borderRadius: 10,
  },
  detailsContainer: {
    flex: 1,
    marginTop: 8,
  },
  addressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  nom: {
    fontSize: 16,
    color: BootstrapColors.danger,
    fontWeight: 'bold',
    marginTop: 4,
  },
  adresse: {
    color: '#666',
    fontSize: 12,
    marginLeft: 4,
    flex: 1,
  },
  date: {
    padding: 6,
    backgroundColor: BootstrapColors.default,
    width: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    position: 'absolute',
    top: 15,
    left: 15,
  },
  like: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 20,
    padding: 4,
  },
  buttonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  participateButton: {
    backgroundColor: BootstrapColors.primary,
    width: 100,
    paddingVertical: 6,
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: BootstrapColors.primary,
    backgroundColor: 'transparent',
    minWidth: 80,
  },
  likedButton: {
    backgroundColor: BootstrapColors.primary,
    borderColor: BootstrapColors.primary,
  },
  likeText: {
    marginLeft: 5,
    fontSize: 12,
    color: BootstrapColors.primary,
    fontWeight: '500',
  },
  likedText: {
    color: 'white',
  }
});

export default Evernement;