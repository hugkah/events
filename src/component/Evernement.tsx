import { Icon } from '@rneui/base';
import { Image } from 'expo-image';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import { useAuth } from '../context/AuthContext';
import { stylesApp } from '../style/style';

import { useRouter } from 'expo-router';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

const Evernement = ({ id, imageSource, title, location, event_date, navigation, liked, onLikeToggle, isLive }) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const { t, i18n } = useTranslation();
  const { isSignedIn } = useAuth(); // Destructure isSignedIn
  const router = useRouter(); // Initialize router

  const handleLikePress = () => {
    if (!isSignedIn) {
      // If not signed in, redirect to login
      router.push('/(auth)/login');
      Alert.alert(t('evenement.alerts.loginRequiredTitle'), t('evenement.alerts.loginRequiredMessage'));
      return;
    }
    onLikeToggle(id, liked);
  };

  const handleParticipate = () => {
    navigation.navigate('DetailsEvent', { eventId: id });
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return { jour: '', mois: '' };
    
    const parsedDate = dateString ? new Date(dateString) : null;

    if (!parsedDate) { // Check if parsedDate is null (invalid)
      return { jour: '', mois: '' };
    }
    
    const jour = new Intl.DateTimeFormat(i18n.language, { day: 'numeric' }).format(parsedDate);
    const mois = new Intl.DateTimeFormat(i18n.language, { month: 'short' }).format(parsedDate).toUpperCase();
    return { jour, mois };
  };

  const { jour, mois } = formatDate(event_date);
  const adresseAbrege = location ? location.substring(0, 18) : '';

  return(
    <TouchableOpacity 
      onPress={() => navigation.navigate('DetailsEvent', { eventId: id })} 
      style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}
      activeOpacity={0.7}
    >
      <Image 
        source={imageSource} 
        style={styles.image} 
        contentFit="cover"
        transition={300}
      />
      
      {isLive && (
        <View style={styles.liveBadge}>
          <Text style={styles.liveBadgeText}>LIVE</Text>
        </View>
      )}
      
      <View style={styles.date}>
        <Text style={{color: BootstrapColors.black, fontSize: 12}}>{jour}</Text>
        <Text style={{fontWeight: 'bold', color: BootstrapColors.black, fontSize: 12}}>{mois}</Text>
      </View>

      <TouchableOpacity 
        onPress={handleLikePress} 
        style={styles.like}
      >
        <Icon 
          name={liked ? "heart" : "heart-o"} 
          size={20} 
          color={liked ? "red" : "#555"} 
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
          {title}
        </Text>
      </View>

      <View style={styles.buttonsContainer}>
        <TouchableOpacity 
          onPress={handleParticipate} 
          style={[stylesApp.button, styles.participateButton]} 
        >
          <Text style={stylesApp.buttonText}>{t('evenement.participateButton')}</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          onPress={handleLikePress} 
          style={[styles.likeButton, liked && styles.likedButton]}
        >
          <Icon 
            name={liked ? "heart" : "heart-o"} 
            size={16} 
            color={liked ? "white" : BootstrapColors.primary} 
            type="font-awesome"  
          />
          <Text style={[styles.likeText, liked && styles.likedText]}>
            {liked ? t('evenement.likedText') : t('evenement.likeText')}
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
    backgroundColor: BootstrapColors.light,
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
  },
  liveBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    backgroundColor: BootstrapColors.danger,
    borderRadius: 5,
    paddingHorizontal: 6,
    paddingVertical: 3,
    zIndex: 1, // Pour s'assurer qu'il est au-dessus de l'image
  },
  liveBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  }
});

export default Evernement;