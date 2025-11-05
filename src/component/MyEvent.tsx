import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Alert, Dimensions } from 'react-native'
import { BootstrapColors } from '../constant/couleur';
import { Icon } from '@rneui/base';
import { stylesApp } from '../style/style';
import { Image } from 'expo-image';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase/firebaseConfig';

const { width } = Dimensions.get('window');

const MyEvent = ({ id, image, nom, adresse, date, navigation }) => {
  const adresseAbrege = adresse ? adresse.substring(0, 25) : '';
  const dateParts = date ? date.split(' ') : [];
  const jour = dateParts.length > 0 ? dateParts[0] : '';
  const mois = dateParts.length > 1 ? dateParts[1].toUpperCase().substring(0, 3) : '';

  const handleEdit = () => {
    navigation.navigate('EventFormScreen', { eventId: id });
  };

  const handleDelete = () => {
    Alert.alert(
      "Supprimer l'événement",
      "Êtes-vous sûr de vouloir supprimer cet événement ?",
      [
        {
          text: "Annuler",
          style: "cancel"
        },
        { 
          text: "Supprimer", 
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "events", id));
              Alert.alert("Succès", "L'événement a été supprimé.");
            } catch (error) {
              console.error("Error deleting document: ", error);
              Alert.alert("Erreur", "Une erreur est survenue lors de la suppression de l'événement.");
            }
          },
          style: 'destructive' 
        }
      ]
    );
  };

  return (
    <TouchableOpacity 
      onPress={() => navigation.navigate('DetailsEvent', { eventId: id })} 
      style={styles.container}
    >
      {/* Image avec date superposée */}
      <View style={styles.imageContainer}>
        <Image source={image} style={styles.image} />
        <View style={styles.dateBadge}>
          <Text style={styles.dateDay}>{jour}</Text>
          <Text style={styles.dateMonth}>{mois}</Text>
        </View>
      </View>

      {/* Contenu principal */}
      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.location}>
            <Icon 
              name="map-marker-radius" 
              size={16} 
              color="#666" 
              type="material-community" 
            />
            <Text style={styles.adresse}>{adresseAbrege}</Text>
          </View>
          <Text style={styles.nom} numberOfLines={2}>{nom}</Text>
        </View>

        {/* Boutons d'action */}
        <View style={styles.actions}>
          <TouchableOpacity 
            onPress={handleEdit} 
            style={[styles.button, styles.editButton]}
          >
            <Text style={styles.buttonText}>Modifier</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            onPress={handleDelete} 
            style={[styles.button, styles.deleteButton]}
          >
            <Text style={styles.buttonText}>Supprimer</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: BootstrapColors.light,
    borderRadius: 12,
    marginVertical: 8,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 160,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  dateBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: BootstrapColors.white,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    minWidth: 40,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  dateDay: {
    fontSize: 14,
    fontWeight: '600',
    color: BootstrapColors.black,
  },
  dateMonth: {
    fontSize: 12,
    fontWeight: 'bold',
    color: BootstrapColors.black,
  },
  content: {
    padding: 12,
  },
  header: {
    marginBottom: 12,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  adresse: {
    fontSize: 14,
    color: '#666',
    marginLeft: 4,
  },
  nom: {
    fontSize: 18,
    fontWeight: 'bold',
    color: BootstrapColors.danger,
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  button: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButton: {
    backgroundColor: BootstrapColors.primary,
  },
  deleteButton: {
    backgroundColor: BootstrapColors.danger,
  },
  buttonText: {
    color: BootstrapColors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default MyEvent;