import { Icon } from '@rneui/base';
import * as ImagePicker from 'expo-image-picker';
import React, { useContext, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { BootstrapColors } from '../constant/couleur';
import { auth, db } from '../utils/mockFirebase';


import DropDownPicker from 'react-native-dropdown-picker';
import { categories } from '../constant/couleur';

import DateTimePicker from '@react-native-community/datetimepicker';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

type TicketCategory = {
  id: string;
  name: string;
  price: number;
  description: string;
  availableQuantity: number;
  soldQuantity: number;
  features: string[];
};

const EventFormScreen = ({ navigation, route }: any) => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;

  const { eventId } = route.params || {};
  const [isEditing, setIsEditing] = useState(!!eventId);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
  });
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [items, setItems] = useState(categories.map(c => ({label: c.name, value: c.name})));
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [ticketCategories, setTicketCategories] = useState<TicketCategory[]>([
    {
      id: '1',
      name: 'Standard',
      price: 0,
      description: 'Accès général à l\'événement',
      availableQuantity: 100,
      soldQuantity: 0,
      features: ['Accès à l\'événement']
    }
  ]);

  useEffect(() => {
    if (isEditing) {
      const fetchEvent = async () => {
        const docRef = db.collection("events").doc(eventId);
        const docSnap = await docRef.get();
        if (docSnap.exists()) {
          const eventData = docSnap.data();
          if (eventData?.userId !== auth.currentUser?.uid) {
            Alert.alert('Accès non autorisé', 'Vous ne pouvez pas modifier un événement que vous n\'avez pas créé.');
            navigation.goBack();
            return;
          }
          if (eventData) {
            setFormData({
              title: eventData.title,
              description: eventData.description,
              location: eventData.location,
            });
          }
          setImage(eventData?.imageUrl || null);
          setCategory(eventData?.category || null);
          if (eventData?.date && eventData.date.toDate) {
            setDate(eventData.date.toDate());
            setTime(eventData.date.toDate());
          }
          if (eventData?.ticketCategories) {
            setTicketCategories(eventData.ticketCategories);
          }
        }
      };
      fetchEvent();
    }
  }, [isEditing, eventId]);

  const onDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || date;
    setShowDatePicker(Platform.OS === 'ios');
    setDate(currentDate);
  };

  const onTimeChange = (event: any, selectedTime?: Date) => {
    const currentTime = selectedTime || time;
    setShowTimePicker(Platform.OS === 'ios');
    setTime(currentTime);
  };

  const requestPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission requise',
        'Désolé, nous avons besoin de la permission d\'accéder à votre galerie pour sélectionner une image.'
      );
      return false;
    }
    return true;
  };

  const handleImagePicker = async () => {
    const hasPermission = await requestPermission();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0].uri) {
        setImage(result.assets[0].uri);
      }
    } catch (error) {
      console.log('Erreur lors de la sélection de l\'image:', error);
      Alert.alert('Erreur', 'Impossible de sélectionner une image');
    }
  };

  const addTicketCategory = () => {
    const newCategory: TicketCategory = {
      id: Date.now().toString(),
      name: '',
      price: 0,
      description: '',
      availableQuantity: 50,
      soldQuantity: 0,
      features: []
    };
    setTicketCategories([...ticketCategories, newCategory]);
  };

  const removeTicketCategory = (id: string) => {
    if (ticketCategories.length > 1) {
      setTicketCategories(ticketCategories.filter(cat => cat.id !== id));
    } else {
      Alert.alert('Erreur', 'Au moins une catégorie de ticket est requise');
    }
  };

  const updateTicketCategory = (id: string, field: keyof TicketCategory, value: any) => {
    setTicketCategories(ticketCategories.map(cat => 
      cat.id === id ? { ...cat, [field]: value } : cat
    ));
  };

  const addFeatureToCategory = (categoryId: string) => {
    setTicketCategories(ticketCategories.map(cat => 
      cat.id === categoryId 
        ? { ...cat, features: [...cat.features, 'Nouvel avantage'] }
        : cat
    ));
  };

  const updateFeature = (categoryId: string, featureIndex: number, value: string) => {
    setTicketCategories(ticketCategories.map(cat => {
      if (cat.id === categoryId) {
        const newFeatures = [...cat.features];
        newFeatures[featureIndex] = value;
        return { ...cat, features: newFeatures };
      }
      return cat;
    }));
  };

  const removeFeature = (categoryId: string, featureIndex: number) => {
    setTicketCategories(ticketCategories.map(cat => {
      if (cat.id === categoryId) {
        const newFeatures = cat.features.filter((_, index) => index !== featureIndex);
        return { ...cat, features: newFeatures };
      }
      return cat;
    }));
  };

  const handleSubmit = async () => {
    if (!formData.title.trim() || !formData.location.trim()) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs obligatoires (*)');
      return;
    }

    for (const ticketCategory of ticketCategories) {
      if (!ticketCategory.name.trim()) {
        Alert.alert('Erreur', 'Veuillez remplir le nom de toutes les catégories de tickets');
        return;
      }
      if (ticketCategory.availableQuantity <= 0) {
        Alert.alert('Erreur', 'La quantité disponible doit être supérieure à 0');
        return;
      }
    }

    const userId = auth.currentUser?.uid;
    if (!userId) {
      Alert.alert('Erreur', 'Vous devez être connecté pour créer un événement.');
      return;
    }

    setLoading(true);

    try {
      const eventDateTime = new Date(date);
      eventDateTime.setHours(time.getHours());
      eventDateTime.setMinutes(time.getMinutes());
      eventDateTime.setSeconds(0);
      eventDateTime.setMilliseconds(0);

      const eventData = {
        title: formData.title,
        description: formData.description,
        location: formData.location,
        category: category,
        date: eventDateTime,
        userId: userId,
        imageUrl: image,
        ticketCategories: ticketCategories,
        minPrice: Math.min(...ticketCategories.map(cat => cat.price)),
        maxPrice: Math.max(...ticketCategories.map(cat => cat.price)),
        isFree: ticketCategories.every(cat => cat.price === 0)
      };

      if (isEditing) {
        const docRef = db.collection("events").doc(eventId);
        await docRef.update(eventData);
      } else {
        await db.collection("events").add({
          ...eventData,
          createdAt: new Date(),
        });
      }

      setLoading(false);
      Alert.alert(
        'Succès 🎉',
        `Votre événement a été ${isEditing ? 'modifié' : 'créé'} avec succès!`, 
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (e) {
      setLoading(false);
      console.error("Error adding/updating document: ", e);
      Alert.alert('Erreur', `Une erreur est survenue lors de la ${isEditing ? 'modification' : 'création'} de l\'événement.`);
    }
  };

  const updateFormData = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const clearForm = () => {
    setFormData({
      title: '',
      description: '',
      location: '',
    });
    setImage(null);
    setDate(new Date());
    setTime(new Date());
    setCategory(null);
    setTicketCategories([{
      id: '1',
      name: 'Standard',
      price: 0,
      description: 'Accès général à l\'événement',
      availableQuantity: 100,
      soldQuantity: 0,
      features: ['Accès à l\'événement']
    }]);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={[styles.header, { backgroundColor: currentTheme.headerColor }]}>
          <TouchableOpacity 
            style={[styles.backButton, { backgroundColor: currentTheme.headerTextColor }]}
            onPress={() => navigation.goBack()}
          >
            <Icon name="chevron-left" type="font-awesome-5" color={currentTheme.headerColor} size={20} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{isEditing ? "Modifier un événement" : "Créer un événement"}</Text>
          <TouchableOpacity onPress={()=>{}}>
            <Text style={[styles.clearText, { color: currentTheme.headerTextColor }]}>Effacer</Text>
          </TouchableOpacity>
        </View>

        <ScrollView 
          contentContainerStyle={styles.scrollContentContainer}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.section, { backgroundColor: currentTheme.cardBackground }]}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>Image de l\'événement</Text>
            <TouchableOpacity style={[styles.imageContainer, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor }]} onPress={handleImagePicker}>
              {image ? (
                <View style={styles.imageWrapper}>
                  <Image source={{ uri: image }} style={styles.image} />
                  <View style={styles.imageOverlay}>
                    <Icon name="camera" type="font-awesome" color={BootstrapColors.light} size={16} />
                    <Text style={styles.overlayText}>Changer</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Icon 
                    name="camera" 
                    type="font-awesome" 
                    color={BootstrapColors.primary} 
                    size={32} 
                  />
                  <Text style={[styles.imageText, { color: currentTheme.textColor, opacity: 0.7 }]}>Ajouter une image</Text>
                  <Text style={[styles.imageSubText, { color: currentTheme.textColor, opacity: 0.7 }]}>Recommandé: 16:9</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={[styles.section, { backgroundColor: currentTheme.cardBackground }]}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>Informations de base</Text>
            
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: currentTheme.textColor }]}>
                Titre de l\'événement *
              </Text>
              <TextInput
                style={[styles.input, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor }]}
                placeholder="Donnez un titre attrayant..."
                placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                value={formData.title}
                onChangeText={(text) => updateFormData('title', text)}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: currentTheme.textColor }]}>Description</Text>
              <TextInput
                style={[styles.input, styles.textArea, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor, color: currentTheme.textColor }]}
                placeholder="Décrivez votre événement en détail..."
                placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={formData.description}
                onChangeText={(text) => updateFormData('description', text)}
              />
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: currentTheme.cardBackground }]}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>Date et Lieu</Text>
            
            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.flex]}>
                <Text style={[styles.label, { color: currentTheme.textColor }]}>
                  Date *
                </Text>
                <TouchableOpacity 
                  onPress={() => setShowDatePicker(true)} 
                  style={[styles.input, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor }]} 
                >
                  <Text style={{ color: currentTheme.textColor }}>{date.toLocaleDateString('fr-FR')}</Text>
                </TouchableOpacity>
                {showDatePicker && (
                  <DateTimePicker
                    testID="datePicker"
                    value={date}
                    mode="date"
                    is24Hour={true}
                    display="default"
                    onChange={onDateChange}
                  />
                )}
              </View>
              
              <View style={styles.spacer} />
              
              <View style={[styles.inputGroup, styles.flex]}>
                <Text style={[styles.label, { color: currentTheme.textColor }]}>Heure</Text>
                <TouchableOpacity 
                  onPress={() => setShowTimePicker(true)} 
                  style={[styles.input, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor }]} 
                >
                  <Text style={{ color: currentTheme.textColor }}>{time.toLocaleTimeString('fr-FR', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}</Text>
                </TouchableOpacity>
                {showTimePicker && (
                  <DateTimePicker
                    testID="timePicker"
                    value={time}
                    mode="time"
                    is24Hour={true}
                    display="default"
                    onChange={onTimeChange}
                  />
                )}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: currentTheme.textColor }]}>
                Lieu *
              </Text>
              <TextInput
                style={[styles.input, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor }]}
                placeholder="Où se déroule l\'événement?"
                placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                value={formData.location}
                onChangeText={(text) => updateFormData('location', text)}
              />
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: currentTheme.cardBackground }]}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>Catégorie de l\'événement</Text>
            
            <View style={styles.inputGroup}>
              <DropDownPicker
                open={open}
                value={category}
                items={items}
                setOpen={setOpen}
                setValue={setCategory}
                setItems={setItems}
                placeholder="Choisir une catégorie"
                listMode="MODAL"
                style={[styles.dropdown, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor } ]}
                dropDownContainerStyle={[styles.dropdownList, { backgroundColor: currentTheme.cardBackground, borderColor: currentTheme.borderColor } ]}
                labelStyle={[styles.dropdownLabel, { color: currentTheme.textColor } ]}
                modalContentContainerStyle={[styles.dropdownModal, { backgroundColor: currentTheme.cardBackground } ]}
              />
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: currentTheme.cardBackground }]}>
            <Text style={[styles.sectionTitle, { color: currentTheme.textColor }]}>Billeterie</Text>
            <Text style={[styles.sectionSubtitle, { color: currentTheme.textColor }]}>
              Configurez les différents types de billets disponibles
            </Text>

            {ticketCategories.map((ticketCategory, index) => (
              <View key={ticketCategory.id} style={[styles.ticketCategoryCard, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor }]}>
                <View style={styles.ticketCategoryHeader}>
                  <Text style={[styles.ticketCategoryTitle, { color: currentTheme.textColor }]}>
                    Catégorie {index + 1} {ticketCategory.name && `- ${ticketCategory.name}`}
                  </Text>
                  {ticketCategories.length > 1 && (
                    <TouchableOpacity 
                      onPress={() => removeTicketCategory(ticketCategory.id)}
                      style={styles.removeButton}
                    >
                      <Icon name="close" type="material-community" size={20} color={BootstrapColors.danger} />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.ticketFormRow}>
                  <View style={[styles.inputGroup, { flex: 2 }]}>
                    <Text style={[styles.label, { color: currentTheme.textColor }]}>Nom de la catégorie *</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor, color: currentTheme.textColor }]}
                      placeholder="VIP, Couple, Standard..."
                      value={ticketCategory.name}
                      onChangeText={(text) => updateTicketCategory(ticketCategory.id, 'name', text)}
                    />
                  </View>
                  
                  <View style={styles.spacer} />
                  
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={[styles.label, { color: currentTheme.textColor }]}>Prix (€) *</Text>
                    <View style={styles.priceInputContainer}>
                      <Text style={styles.currencySymbol}>€</Text>
                      <TextInput
                        style={[styles.input, styles.priceInput, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor, color: currentTheme.textColor }]}
                        placeholder="0.00"
                        keyboardType="decimal-pad"
                        value={ticketCategory.price.toString()}
                        onChangeText={(text) => updateTicketCategory(ticketCategory.id, 'price', parseFloat(text) || 0)}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: currentTheme.textColor }]}>Description</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor, color: currentTheme.textColor }]}
                    placeholder="Description des avantages..."
                    value={ticketCategory.description}
                    onChangeText={(text) => updateTicketCategory(ticketCategory.id, 'description', text)}
                  />
                </View>

                <View style={styles.ticketFormRow}>
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={[styles.label, { color: currentTheme.textColor }]}>Quantité disponible *</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor, color: currentTheme.textColor }]}
                      placeholder="100"
                      keyboardType="numeric"
                      value={ticketCategory.availableQuantity.toString()}
                      onChangeText={(text) => updateTicketCategory(ticketCategory.id, 'availableQuantity', parseInt(text) || 0)}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <View style={styles.featuresHeader}>
                    <Text style={[styles.label, { color: currentTheme.textColor }]}>Avantages inclus</Text>
                    <TouchableOpacity 
                      style={styles.addFeatureButton}
                      onPress={() => addFeatureToCategory(ticketCategory.id)}
                    >
                      <Icon name="plus" type="material-community" size={16} color={BootstrapColors.primary} />
                      <Text style={styles.addFeatureText}>Ajouter</Text>
                    </TouchableOpacity>
                  </View>
                  
                  {ticketCategory.features.map((feature, featureIndex) => (
                    <View key={featureIndex} style={styles.featureItem}>
                      <TextInput
                        style={[styles.input, styles.featureInput, { backgroundColor: currentTheme.backgroundColor, borderColor: currentTheme.borderColor, color: currentTheme.textColor }]}
                        placeholder="Avantage (ex: Accès VIP, Boisson offerte...)"
                        value={feature}
                        onChangeText={(text) => updateFeature(ticketCategory.id, featureIndex, text)}
                      />
                      <TouchableOpacity 
                        style={styles.removeFeatureButton}
                        onPress={() => removeFeature(ticketCategory.id, featureIndex)}
                      >
                        <Icon name="close" type="material-community" size={16} color={BootstrapColors.danger} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </View>
            ))}

            <TouchableOpacity 
              style={styles.addCategoryButton}
              onPress={addTicketCategory}
            >
              <Icon name="plus" type="material-community" color={BootstrapColors.primary} size={20} />
              <Text style={styles.addCategoryText}>Ajouter une catégorie de ticket</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.cancelButton, loading && styles.buttonDisabled]}
              onPress={() => navigation.goBack()}
              disabled={loading}
            >
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.submitButton,
                loading && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="small" color={BootstrapColors.light} />
                  <Text style={styles.submitButtonText}>{isEditing ? 'Modification...' : 'Création...'}</Text>
                </View>
              ) : (
                <View style={styles.submitContent}>
                  <Icon name="check" type="font-awesome" color={BootstrapColors.light} size={16} />
                  <Text style={styles.submitButtonText}>{isEditing ? "Modifier l'événement" : "Créer l'Événement"}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionSubtitle: {
    fontSize: 13,
    fontWeight: '400',
    marginBottom: 10,
    opacity: 0.8,
  },
  keyboardAvoidingContainer: {
    flex: 1,
  },
  scrollContentContainer: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 25,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    marginTop: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 20,
  },
  clearText: {
    fontSize: 14,
    opacity: 0.9,
    marginTop: 20,
  },
  section: {
    marginHorizontal: 20,
    marginTop: 20,
    padding: 20,
    borderRadius: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  imageContainer: {
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  imageWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  overlayText: {
    color: BootstrapColors.light,
    fontSize: 12,
    marginLeft: 5,
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  imageText: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  imageSubText: {
    marginTop: 4,
    fontSize: 12,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  flex: {
    flex: 1,
  },
  spacer: {
    width: 12,
  },
  dropdown: {
    borderWidth: 1,
    borderRadius: 10,
  },
  dropdownList: {
    borderWidth: 1,
  },
  dropdownLabel: {
    fontWeight: "bold",
  },
  dropdownModal: {
  },
  priceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  currencySymbol: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
    fontSize: 15,
    fontWeight: '500',
  },
  priceInput: {
    paddingLeft: 30,
  },
  actionButtons: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginTop: 30,
    marginBottom: 20,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: 'transparent',
    borderWidth: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  submitButton: {
    flex: 2,
    backgroundColor: BootstrapColors.success,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  submitContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  ticketCategoryCard: {
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
  },
  ticketCategoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  ticketCategoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  removeButton: {
    padding: 5,
  },
  ticketFormRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  addCategoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 15,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 10,
  },
  addCategoryText: {
    fontWeight: '600',
    marginLeft: 10,
  },
  featuresHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  addFeatureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
  },
  addFeatureText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 5,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureInput: {
    flex: 1,
    marginRight: 8,
  },
  removeFeatureButton: {
    padding: 8,
    borderRadius: 8,
  },
});

export default EventFormScreen;
