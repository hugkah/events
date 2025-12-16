import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import React, { useCallback, useContext, useEffect, useState } from 'react';
import MapPicker from '../component/MapPicker';
import { useTranslation } from 'react-i18next';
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
  RefreshControl // Import RefreshControl
} from 'react-native';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { BootstrapColors, categories } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import eventService from '../services/eventService';
import authService from '../services/authService';
import userService from '../services/userService';
import { TicketModelType, getTicketModel } from './ticketModels';
import TicketModelSelector from './TicketModelSelector';
import TicketPreviewModal from './TicketPreviewModal';
import { showToast } from '../utils/toast'; // Import showToast
const userPlaceholderImage = require('../../assets/images/icon.png');

type TicketCategory = {
  id: string;
  name: string;
  price: number;
  description: string;
  quantity: number;
  soldQuantity: number;
  features: string[];
  modelId: TicketModelType;
};

type LocationType = {
  latitude: number;
  longitude: number;
  address?: string;
};

type PaymentMethod = 'mobile_money' | 'bank_transfer' | 'credit_card';
type Currency = 'XOF' | 'EUR' | 'USD' | 'CAD';

interface PaymentDetails {
  mobile_money?: {
    phoneNumber: string;
    fullName: string;
  };
  bank_transfer?: {
    accountName: string;
    accountNumber: string;
    bankName: string;
  };
  credit_card?: {
    cardHolder: string;
    cardNumber: string;
    expiryDate: string;
    cvv: string;
  };
}

const OptimizedTextInput = React.memo(({
  value,
  onChangeText,
  placeholder,
  style,
  placeholderTextColor,
  ...props
}: any) => {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={placeholderTextColor}
      style={style}
      {...props}
    />
  );
});




const TicketCategoryItem = React.memo(({
  ticketCategory,
  index,
  updateTicketCategory,
  removeTicketCategory,
  addFeatureToCategory,
  updateFeature,
  removeFeature,
  selectedPaymentMethods,
  currency,
  theme,
  currentTheme,
  t,
  onPreview, // Ajout de la prop onPreview
  eventPreviewData,
}: any) => {
  const [localState, setLocalState] = useState<TicketCategory>(ticketCategory);
  const [priceInput, setPriceInput] = useState<string>(ticketCategory.price === 0 ? '' : String(ticketCategory.price));
  const [showModelSelector, setShowModelSelector] = useState(false);
  
  useEffect(() => {
    setLocalState(ticketCategory);
    setPriceInput(ticketCategory.price === 0 ? '' : String(ticketCategory.price));
  }, [ticketCategory]);

  const commitPrice = useCallback(() => {
    const parsed = parseFloat(String(priceInput).replace(',', '.')) || 0;
    updateTicketCategory(ticketCategory.id, 'price', parsed);
  }, [priceInput, ticketCategory.id, updateTicketCategory]);

  const handleChange = useCallback((field: keyof TicketCategory, value: any) => {
    setLocalState((prev: TicketCategory) => ({ ...prev, [field]: value }));
    updateTicketCategory(ticketCategory.id, field, value);
  }, [ticketCategory.id, updateTicketCategory]);

  const handleAddFeature = useCallback(() => {
    addFeatureToCategory(ticketCategory.id);
  }, [ticketCategory.id, addFeatureToCategory]);

  const handleRemoveFeature = useCallback((featureIndex: number) => {
    removeFeature(ticketCategory.id, featureIndex);
  }, [ticketCategory.id, removeFeature]);

  const handleUpdateFeature = useCallback((featureIndex: number, value: string) => {
    updateFeature(ticketCategory.id, featureIndex, value);
  }, [ticketCategory.id, updateFeature]);

  const handleRemoveCategory = useCallback(() => {
    removeTicketCategory(ticketCategory.id);
  }, [ticketCategory.id, removeTicketCategory]);

  const handleModelSelect = useCallback((modelId: TicketModelType) => {
    const model = getTicketModel(modelId);
    if (model) {
      handleChange('name', model.name);
      handleChange('description', model.description);
      handleChange('features', [...model.features]);
      handleChange('modelId', modelId);
    }
    setShowModelSelector(false);
  }, [handleChange]);

  const handlePreview = useCallback(() => {
    onPreview(localState);
  }, [localState, onPreview]);

  const currentModel = getTicketModel(localState.modelId);

  // Données utilisées pour les mini aperçus de ticket (liées à la catégorie courante)
  const mockPreviewTicketData = {
    id: ticketCategory.id,
    categoryName: localState.name || `${t('eventForm.ticketCategory')} ${index + 1}`,
    price: localState.price,
  };

  // Données d'événement réelles pour l'aperçu, avec fallbacks visuels
  const mockPreviewEventData = {
    title: eventPreviewData?.title || 'Nom de l\'événement',
    start_date: eventPreviewData?.start_date || new Date().toISOString(),
    location: eventPreviewData?.location || 'Lieu de l\'événement',
    image_url: eventPreviewData?.image_url || 'https://via.placeholder.com/150', // Fallback pour l'image
  };
  const mockQrCodeValue = 'MINI_PREVIEW_QR';
  const mockUserProfileImage = userPlaceholderImage; // Utiliser l'image de placeholder utilisateur

  return (
    <View key={ticketCategory.id} style={[styles.ticketCategoryCard, { 
      backgroundColor: currentTheme.backgroundColor, 
      borderColor: currentTheme.borderColor,
      borderWidth: 1,
      borderLeftColor: BootstrapColors.secondary,
      borderLeftWidth: 4
    }]}>
      <View style={styles.ticketCategoryHeader}>
        <View style={styles.ticketCategoryTitleContainer}>
          <Icon name="ticket-outline" size={20} color={BootstrapColors.secondary} />
          <Text style={[styles.ticketCategoryTitle, { color: currentTheme.textColor }]}>
            {t('eventForm.ticketCategory')} {index + 1}
          </Text>
        </View>
        <TouchableOpacity 
          onPress={handleRemoveCategory}
          style={[styles.removeButton, { backgroundColor: BootstrapColors.danger + '20' }]}
        >
          <Icon name="close" size={20} color={BootstrapColors.danger} />
        </TouchableOpacity>
      </View>

      {/* Sélection de modèle de ticket - AFFICHAGE DIRECT */}
      <View style={[styles.modelSection, { 
        backgroundColor: BootstrapColors.primary + '10',
        borderLeftColor: BootstrapColors.primary,
        borderLeftWidth: 3,
        marginBottom: 16
      }]}>
        <View style={styles.modelHeader}>
          <View style={styles.labelContainer}>
            <Icon name="shape" size={16} color={BootstrapColors.primary} />
            <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Modèle de ticket</Text>
          </View>
          <TouchableOpacity
            style={[styles.previewButton, { backgroundColor: BootstrapColors.info + '20' }]}
            onPress={handlePreview}
          >
            <Icon name="eye-outline" size={16} color={BootstrapColors.primary} />
            <Text style={[styles.previewButtonText, { color: BootstrapColors.primary }]}>Aperçu</Text>
          </TouchableOpacity>
        </View>
        
        {currentModel && (
          <>
            <TouchableOpacity 
              style={styles.modelPreview}
              onPress={() => setShowModelSelector(true)}
              activeOpacity={0.7}
            >
              
              <View style={styles.modelInfo}>
                <Text style={[styles.modelName, { color: currentTheme.textColor, fontWeight: 'bold' }]}>
                  {currentModel.name}
                </Text>
                <Text style={[styles.modelDescription, { color: currentTheme.textColor, opacity: 0.8, fontSize: 12 }]}>
                  {currentModel.description}
                </Text>
              </View>
              <Icon 
                name="chevron-down"
                size={20} 
                color={BootstrapColors.primary} 
              />
            </TouchableOpacity>

            {/* TicketModelSelector : sélection du modèle via modal scrollable */}
            <TicketModelSelector
              visible={showModelSelector}
              onClose={() => setShowModelSelector(false)}
              currentModel={localState.modelId}
              onSelectModel={(modelId: TicketModelType) => {
                handleModelSelect(modelId);
                setShowModelSelector(false);
              }}
            />
          </>
        )}
      </View>


      <View style={styles.inputGroup}>
        <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
          {t('eventForm.ticketCategoryName')}
        </Text>
        <View style={[
          styles.inputWithIcon, 
          { 
            backgroundColor: currentTheme.cardBackground, 
            borderColor: currentTheme.borderColor,
            borderWidth: 1
          }
        ]}>
          <Icon name="ticket-outline" size={16} color={BootstrapColors.secondary} style={styles.inputIcon} />
          <OptimizedTextInput
            style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
            placeholder={t('eventForm.ticketCategoryNamePlaceholder')}
            placeholderTextColor={theme === 'light' ? '#999' : '#777'}
            value={localState.name}
            onChangeText={(text: string) => handleChange('name', text)}
            returnKeyType="next"
          />
        </View>
      </View>
      
      <View style={styles.inputGroup}>
        <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
          {t('eventForm.ticketPrice')}
        </Text>
        <View style={[
          styles.compactPriceInputContainer, 
          { 
            backgroundColor: currentTheme.cardBackground, 
            borderColor: selectedPaymentMethods.length === 0 ? BootstrapColors.info : currentTheme.borderColor,
            borderWidth: 1,
          }
        ]}>
          <Text style={[styles.compactCurrencySymbol, { 
            color: selectedPaymentMethods.length === 0 ? BootstrapColors.info : currentTheme.textColor 
          }]}>
            {currency === 'XOF' ? 'FCFA' : currency === 'EUR' ? '€' : currency === 'USD' ? '$' : 'C$'}
          </Text>
          <OptimizedTextInput
            style={[styles.compactPriceInput, { 
              color: selectedPaymentMethods.length === 0 ? BootstrapColors.info : currentTheme.textColor 
            }]}
            placeholder={selectedPaymentMethods.length === 0 ? "0.00 (gratuit)" : "0.00"}
            placeholderTextColor={selectedPaymentMethods.length === 0 ? BootstrapColors.info + '80' : (theme === 'light' ? '#999' : '#777')}
            keyboardType="decimal-pad"
            value={priceInput}
            onChangeText={(text: string) => setPriceInput(text)}
            onBlur={commitPrice}
            onSubmitEditing={commitPrice}
            maxLength={10}
            editable={selectedPaymentMethods.length > 0}
            returnKeyType="next"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.ticketDescription')}</Text>
        <View style={[
          styles.textAreaContainer, 
          { 
            backgroundColor: currentTheme.cardBackground, 
            borderColor: currentTheme.borderColor,
            borderWidth: 1
          }
        ]}>
          <Icon name="text" size={16} color={BootstrapColors.secondary} style={styles.textAreaIcon} />
          <OptimizedTextInput
            style={[styles.textArea, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
            placeholder={t('eventForm.ticketDescriptionPlaceholder')}
            placeholderTextColor={theme === 'light' ? '#999' : '#777'}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            value={localState.description}
            onChangeText={(text: string) => handleChange('description', text)}
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
          {t('eventForm.ticketQuantity')}
        </Text>
        <View style={[
          styles.inputWithIcon, 
          { 
            backgroundColor: currentTheme.cardBackground, 
            borderColor: currentTheme.borderColor,
            borderWidth: 1
          }
        ]}>
          <Icon name="numeric" size={16} color={BootstrapColors.secondary} style={styles.inputIcon} />
          <OptimizedTextInput
            style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
            placeholder="100"
            keyboardType="numeric"
            value={localState.quantity.toString()}
            onChangeText={(text: string) => handleChange('quantity', parseInt(text) || 0)}
            returnKeyType="next"
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <View style={styles.featuresHeader}>
          <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.ticketFeatures')}</Text>
          <TouchableOpacity 
            style={[styles.addFeatureButton, { backgroundColor: BootstrapColors.secondary + '20' }]}
            onPress={handleAddFeature}
          >
            <Icon name="plus" size={16} color={BootstrapColors.secondary} />
            <Text style={[styles.addFeatureText, { color: BootstrapColors.secondary }]}>{t('eventForm.add')}</Text>
          </TouchableOpacity>
        </View>
        
        {localState.features.map((feature: string, featureIndex: number) => (
          <View key={featureIndex} style={styles.featureItem}>
            <View style={[
              styles.inputWithIcon, 
              styles.featureInput, 
              { 
                backgroundColor: currentTheme.cardBackground, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }
            ]}>
              <Icon name="check" size={16} color={BootstrapColors.secondary} style={styles.inputIcon} />
              <OptimizedTextInput
                style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                placeholder={t('eventForm.featurePlaceholder')}
                placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                value={feature}
                onChangeText={(text: string) => handleUpdateFeature(featureIndex, text)}
                returnKeyType="done"
              />
            </View>
            <TouchableOpacity 
              style={[styles.removeFeatureButton, { backgroundColor: BootstrapColors.danger + '20' }]}
              onPress={() => handleRemoveFeature(featureIndex)}
            >
              <Icon name="close" size={16} color={BootstrapColors.danger} />
            </TouchableOpacity>
          </View>
        ))}
      </View>
    </View>
  );
});

const CategorySelector = ({ 
  selectedCategory, 
  onSelectCategory,
  theme,
  currentTheme 
}: any) => {
  const { t } = useTranslation();
  
  return (
    <View style={styles.categorySelectorContainer}>
      <Text style={[styles.sectionTitle, { color: currentTheme.textColor, marginBottom: 15 }]}>
        <Icon name="tag" size={16} color={BootstrapColors.primary} /> {t('eventForm.eventCategory')}
      </Text>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.categoriesScroll}
        contentContainerStyle={styles.categoriesScrollContent}
      >
        {categories.map((cat) => (
          <TouchableOpacity
            key={cat.id}
            style={[
              styles.categoryChip,
              { 
                backgroundColor: selectedCategory === cat.name 
                  ? BootstrapColors.primary 
                  : currentTheme.backgroundColor,
                borderColor: selectedCategory === cat.name 
                  ? BootstrapColors.primary 
                  : currentTheme.borderColor,
              }
            ]}
            onPress={() => onSelectCategory(cat.name)}
          >
            <Icon 
              name={cat.nomIcone} 
              size={20} 
              color={selectedCategory === cat.name ? '#fff' : currentTheme.textColor} 
            />
            <Text style={[
              styles.categoryChipText,
              { 
                color: selectedCategory === cat.name ? '#fff' : currentTheme.textColor 
              }
            ]}>
              {cat.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const CurrencySelector = ({ 
  selectedCurrency, 
  onSelectCurrency,
  theme,
  currentTheme 
}: any) => {
  const { t } = useTranslation();
  
  const currencies = [
    { 
      value: 'XOF', 
      label: 'FCFA',
      icon: 'currency-cny',
      color: BootstrapColors.success
    },
    { 
      value: 'EUR', 
      label: '€',
      icon: 'currency-eur',
      color: BootstrapColors.primary
    },
    { 
      value: 'USD', 
      label: '$',
      icon: 'currency-usd',
      color: BootstrapColors.info
    },
    { 
      value: 'CAD', 
      label: 'C$',
      icon: 'currency-cny',
      color: BootstrapColors.warning
    },
  ];

  return (
    <View style={styles.currencySelectorContainer}>
      <View style={[styles.labelContainer, { marginBottom: 10 }]}>
        <Icon name="currency-sign" size={16} color={BootstrapColors.primary} />
        <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Devise</Text>
      </View>
      <View style={styles.currencyButtons}>
        {currencies.map((currency) => {
          const isSelected = selectedCurrency === currency.value;
          
          return (
            <TouchableOpacity
              key={currency.value}
              style={[
                styles.currencyButton,
                { 
                  backgroundColor: isSelected 
                    ? currency.color 
                    : currentTheme.backgroundColor,
                  borderColor: isSelected 
                    ? currency.color 
                    : currentTheme.borderColor,
                }
              ]}
              onPress={() => onSelectCurrency(currency.value)}
            >
              <Icon 
                name={currency.icon} 
                size={20} 
                color={isSelected ? '#fff' : currency.color} 
              />
              <Text style={[
                styles.currencyButtonText,
                { 
                  color: isSelected ? '#fff' : currentTheme.textColor 
                }
              ]}>
                {currency.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const PaymentMethodItem = ({ 
  method, 
  isSelected, 
  onToggle, 
  isExpanded, 
  onToggleDetails,
  paymentDetails,
  onUpdateDetails,
  theme,
  currentTheme 
}: any) => {
  const { t } = useTranslation();
  
  const methodConfig = {
    mobile_money: { 
      label: t('eventForm.paymentMethods.mobileMoney'), 
      icon: 'cellphone', 
      color: BootstrapColors.success,
      description: 'Paiement par mobile money'
    },
    bank_transfer: { 
      label: t('eventForm.paymentMethods.bankTransfer'), 
      icon: 'bank-transfer', 
      color: BootstrapColors.primary,
      description: 'Virement bancaire'
    },
    credit_card: { 
      label: t('eventForm.paymentMethods.creditCard'), 
      icon: 'credit-card', 
      color: BootstrapColors.warning,
      description: 'Carte de crédit/débit'
    },
  };

  const config = methodConfig[method as PaymentMethod];

  const renderDetails = () => {
    switch (method) {
      case 'mobile_money':
        return (
          <View style={styles.paymentDetailsContent}>
            <View style={styles.inputGroup}>
              <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                Nom et prénom
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="account" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder="Ex: Jean Dupont"
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={paymentDetails?.fullName || ''}
                  onChangeText={(text: string) => onUpdateDetails('mobile_money', 'fullName', text)}
                />
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                Numéro de téléphone
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="phone" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder="Ex: +2250123456789"
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={paymentDetails?.phoneNumber || ''}
                  onChangeText={(text: string) => onUpdateDetails('mobile_money', 'phoneNumber', text)}
                  keyboardType="phone-pad"
                />
              </View>
            </View>
          </View>
        );
      
      case 'bank_transfer':
        return (
          <View style={styles.paymentDetailsContent}>
            <View style={styles.inputGroup}>
              <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                Nom du titulaire du compte
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="account" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder={t('eventForm.bankTransfer.accountHolderNamePlaceholder')}
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={paymentDetails?.accountName || ''}
                  onChangeText={(text: string) => onUpdateDetails('bank_transfer', 'accountName', text)}
                />
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                Numéro de compte
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="credit-card" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder={t('eventForm.bankTransfer.accountNumberPlaceholder')}
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={paymentDetails?.accountNumber || ''}
                  onChangeText={(text: string) => onUpdateDetails('bank_transfer', 'accountNumber', text)}
                />
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                Nom de la banque
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="bank" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder={t('eventForm.bankTransfer.bankNamePlaceholder')}
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={paymentDetails?.bankName || ''}
                  onChangeText={(text: string) => onUpdateDetails('bank_transfer', 'bankName', text)}
                />
              </View>
            </View>
          </View>
        );
      
      case 'credit_card':
        return (
          <View style={styles.paymentDetailsContent}>
            <View style={styles.inputGroup}>
              <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                Nom sur la carte
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="card-account-details" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder={t('eventForm.creditCard.cardHolderNamePlaceholder')}
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={paymentDetails?.cardHolder || ''}
                  onChangeText={(text: string) => onUpdateDetails('credit_card', 'cardHolder', text)}
                />
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                Numéro de carte
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="credit-card" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder={t('eventForm.creditCard.cardNumberPlaceholder')}
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={paymentDetails?.cardNumber || ''}
                  onChangeText={(text: string) => onUpdateDetails('credit_card', 'cardNumber', text)}
                  keyboardType="numeric"
                />
              </View>
            </View>
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                  Date d'expiration
                </Text>
                <View style={[styles.inputWithIcon, { 
                  backgroundColor: currentTheme.backgroundColor, 
                  borderColor: currentTheme.borderColor,
                  borderWidth: 1
                }]}>
                  <Icon name="calendar" size={16} color={config.color} style={styles.inputIcon} />
                  <OptimizedTextInput
                    style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                    placeholder="MM/AA"
                    placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                    value={paymentDetails?.expiryDate || ''}
                    onChangeText={(text: string) => onUpdateDetails('credit_card', 'expiryDate', text)}
                  />
                </View>
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                  CVV
                </Text>
                <View style={[styles.inputWithIcon, { 
                  backgroundColor: currentTheme.backgroundColor, 
                  borderColor: currentTheme.borderColor,
                  borderWidth: 1
                }]}>
                  <Icon name="lock" size={16} color={config.color} style={styles.inputIcon} />
                  <OptimizedTextInput
                    style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                    placeholder="123"
                    placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                    value={paymentDetails?.cvv || ''}
                    onChangeText={(text: string) => onUpdateDetails('credit_card', 'cvv', text)}
                    keyboardType="numeric"
                    secureTextEntry
                    maxLength={3}
                  />
                </View>
              </View>
            </View>
          </View>
        );
      
      default:
        return null;
    }
  };

  return (
    <View style={[
      styles.paymentMethodContainer,
      { 
        borderColor: isSelected ? config.color : currentTheme.borderColor,
        backgroundColor: isSelected ? config.color + '10' : currentTheme.backgroundColor,
      }
    ]}>
      <TouchableOpacity 
        style={styles.paymentMethodHeader}
        onPress={() => onToggle(method)}
        activeOpacity={0.7}
      >
        <View style={styles.paymentMethodSelector}>
          <View style={[
            styles.paymentMethodCheckbox,
            { 
              borderColor: isSelected ? config.color : currentTheme.borderColor,
              backgroundColor: isSelected ? config.color : 'transparent'
            }
          ]}>
            {isSelected && <Icon name="check" size={14} color="#fff" />}
          </View>
          
          <View style={styles.paymentMethodInfo}>
            <View style={[styles.paymentMethodIconContainer, { backgroundColor: config.color + '20' }]}>
              <Icon name={config.icon} size={20} color={config.color} />
            </View>
            <View style={styles.paymentMethodTextContainer}>
              <Text style={[
                styles.paymentMethodLabel,
                { color: isSelected ? config.color : currentTheme.textColor }
              ]}>
                {config.label}
              </Text>
            </View>
          </View>
        </View>
        
        {isSelected && (
          <TouchableOpacity 
            onPress={(e) => {
              e.stopPropagation();
              onToggleDetails(method);
            }}
            style={styles.expandButton}
            activeOpacity={0.7}
          >
            <Icon 
              name={isExpanded ? "chevron-up" : "chevron-down"} 
              size={20} 
              color={config.color} 
            />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
      
      {isSelected && isExpanded && renderDetails()}
    </View>
  );
};

const EventFormScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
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
  const [refreshing, setRefreshing] = useState(false); // Changed from loading
  const [category, setCategory] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [endDate, setEndDate] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date());
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationType | null>(null);

  const [currency, setCurrency] = useState<Currency>('XOF');
  const [selectedPaymentMethods, setSelectedPaymentMethods] = useState<PaymentMethod[]>(['mobile_money']);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails>({
    mobile_money: {
      phoneNumber: '',
      fullName: ''
    }
  });
  const [expandedPaymentMethods, setExpandedPaymentMethods] = useState<{[key: string]: boolean}>({
    mobile_money: true
  });

  const [isPreviewModalVisible, setIsPreviewModalVisible] = useState(false);
  const [selectedTicketForPreview, setSelectedTicketForPreview] = useState<TicketCategory | null>(null);
  const [userProfileImage, setUserProfileImage] = useState<string | null>(userPlaceholderImage);
  // Removed submitError state

  const handlePreview = useCallback((ticketCategory: TicketCategory) => {
    setSelectedTicketForPreview(ticketCategory);
    setIsPreviewModalVisible(true);
  }, []);

  const defaultLocation: LocationType = {
    latitude: 5.3599517,
    longitude: -4.0082563,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  };

  const [ticketCategories, setTicketCategories] = useState<TicketCategory[]>([
    {
      id: Date.now().toString(),
      name: 'Standard',
      price: 0,
      description: 'Accès général à l\'événement',
      quantity: 100,
      soldQuantity: 0,
      features: ['Accès à l\'événement'],
      modelId: 'classic'
    }
  ]);

  useEffect(() => {
    if (eventId) {
      const fetchEventData = async () => {
        setRefreshing(true); // Changed from setLoading(true)
        try {
          const event = await eventService.getEventById(eventId);
          if (event) {
            setFormData({
              title: event.title,
              description: event.description || '',
              location: event.location,
            });
            
            if (event.image_url) {
              const apiUrl = process.env.EXPO_PUBLIC_API_URL || '';
              setImage(apiUrl.replace(/\/$/, '') + event.image_url);
            }
            
            setCategory(event.category);
            setStartDate(new Date(event.start_date));
            setStartTime(new Date(event.start_date));
            if(event.end_date) {
              setEndDate(new Date(event.end_date));
              setEndTime(new Date(event.end_date));
            }

            setCurrency(event.currency || 'XOF');
            setSelectedPaymentMethods(event.payment_methods || []);
            setPaymentDetails(event.payment_details || {});

            if (event.ticket_categories && event.ticket_categories.length > 0) {
              const fullTicketCategories = event.ticket_categories.map((tc: any) => {
                const model = getTicketModel(tc.model_id || 'classic');
                return {
                  id: tc.id.toString(),
                  name: tc.name,
                  price: parseFloat(tc.price),
                  quantity: tc.quantity,
                  soldQuantity: tc.sold_quantity || 0,
                  description: model.description,
                  features: [...model.features],
                  modelId: tc.model_id || 'classic'
                };
              });
              setTicketCategories(fullTicketCategories);
            }
          }
        } catch (error: any) {
          showToast('error', 'Erreur', 'Impossible de charger les données de l\'événement.');
          console.error(error);
        } finally {
          setRefreshing(false); // Changed from setLoading(false)
        }
      };

      fetchEventData();
    }
  }, [eventId, t]);

  useEffect(() => {
    const fetchUserProfile = async () => {
      // Ne pas pré-remplir si on est en mode édition
      if (isEditing) return;

      try {
        const userId = await authService.getUserId();
        if (userId) {
          const userProfile = await userService.getUserProfile(userId);
          if (userProfile && (userProfile.first_name || userProfile.last_name)) {
            const fullName = `${userProfile.first_name || ''} ${userProfile.last_name || ''}`.trim();
            updatePaymentDetails('mobile_money', 'fullName', fullName);
          }
        }
      } catch (error) {
        console.error("Failed to fetch user profile for pre-filling form:", error);
        // On ne montre pas de toast pour cette erreur, car c'est une amélioration non-critique
      }
    };

    fetchUserProfile();
  }, [isEditing]); // Se déclenche uniquement si le mode isEditing change (et au montage initial)

  useEffect(() => {
    if (selectedPaymentMethods.length === 0) {
      setTicketCategories(prev => prev.map(cat => ({
        ...cat,
        price: 0
      })));
    }
  }, [selectedPaymentMethods]);

  const togglePaymentMethodExpanded = useCallback((method: PaymentMethod) => {
    setExpandedPaymentMethods(prev => ({
      ...prev,
      [method]: !prev[method]
    }));
  }, []);

  useEffect(() => {
    const initialExpandedState: {[key: string]: boolean} = {};
    selectedPaymentMethods.forEach(method => {
      initialExpandedState[method] = expandedPaymentMethods[method] || true;
    });
    setExpandedPaymentMethods(initialExpandedState);
  }, [selectedPaymentMethods]);

  const togglePaymentMethod = useCallback((method: PaymentMethod) => {
    setSelectedPaymentMethods(prev => {
      if (prev.includes(method)) {
        const newMethods = prev.filter(m => m !== method);
        setPaymentDetails(prevDetails => {
          const newDetails = { ...prevDetails };
          delete newDetails[method];
          return newDetails;
        });
        setExpandedPaymentMethods(prev => ({
          ...prev,
          [method]: false
        }));
        return newMethods;
      } else {
        const newMethods = [...prev, method];
        setPaymentDetails(prevDetails => {
          const newDetails = { ...prevDetails };
          switch (method) {
            case 'mobile_money':
              newDetails.mobile_money = { phoneNumber: '', fullName: '' };
              break;
            case 'bank_transfer':
              newDetails.bank_transfer = { accountName: '', accountNumber: '', bankName: '' };
              break;
            case 'credit_card':
              newDetails.credit_card = { cardHolder: '', cardNumber: '', expiryDate: '', cvv: '' };
              break;
          }
          return newDetails;
        });
        setExpandedPaymentMethods(prev => ({
          ...prev,
          [method]: true
        }));
        return newMethods;
      }
    });
  }, []);

  const updatePaymentDetails = useCallback((method: PaymentMethod, field: string, value: string) => {
    setPaymentDetails(prev => ({
      ...prev,
      [method]: {
        ...prev[method],
        [field]: value
      }
    }));
  }, []);



  const onStartDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || startDate;
    setShowStartDatePicker(Platform.OS === 'ios');
    setStartDate(currentDate);
    // Si la date de fin est antérieure à la nouvelle date de début, mettez-la à jour.
    if (currentDate > endDate) {
      setEndDate(currentDate);
    }
  };

  const onStartTimeChange = (event: any, selectedTime?: Date) => {
    const currentTime = selectedTime || startTime;
    setShowStartTimePicker(Platform.OS === 'ios');
    setStartTime(currentTime);
  };

  const onEndDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || endDate;
    setShowEndDatePicker(Platform.OS === 'ios');
    // Assurez-vous que la date de fin n'est pas antérieure à la date de début
    if (currentDate < startDate) {
      showToast('error', 'Date invalide', 'La date de fin ne peut pas être antérieure à la date de début.');
      setEndDate(startDate);
    } else {
      setEndDate(currentDate);
    }
  };

  const onEndTimeChange = (event: any, selectedTime?: Date) => {
    const currentTime = selectedTime || endTime;
    setShowEndTimePicker(Platform.OS === 'ios');
    setEndTime(currentTime);
  };



  const openMapWithLocation = async () => {
    setShowMap(true);
  };

  const requestPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('error',
        'Permission requise',
        'Veuillez autoriser l\'accès à la galerie pour sélectionner une image.'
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
      console.log('Error selecting image:', error);
      showToast('error', 'Erreur', 'Impossible de sélectionner une image');
    }
  };

  const addTicketCategory = useCallback(() => {
    const newCategory: TicketCategory = {
      id: Date.now().toString(),
      name: t('eventForm.defaultTicketCategory.name'),
      price: selectedPaymentMethods.length === 0 ? 0 : 0,
      description: t('eventForm.defaultTicketCategory.description'),
      quantity: 100,
      soldQuantity: 0,
      features: [t('eventForm.defaultTicketCategory.feature1')],
      modelId: 'classic'
    };
    setTicketCategories(prev => [...prev, newCategory]);
  }, [selectedPaymentMethods.length, t]);

  const removeTicketCategory = useCallback((id: string) => {
    if (ticketCategories.length > 1) {
      setTicketCategories(prev => prev.filter(cat => cat.id !== id));
    } else {
      showToast('error', 'Erreur', 'Au moins une catégorie de ticket est requise');
    }
  }, [ticketCategories.length]);

  const updateTicketCategory = useCallback((id: string, field: keyof TicketCategory, value: any) => {
    if (field === 'price' && selectedPaymentMethods.length === 0) {
      value = 0;
    }
    
    setTicketCategories(prev => prev.map(cat => 
      cat.id === id ? { ...cat, [field]: value } : cat
    ));
  }, [selectedPaymentMethods.length]);

  const addFeatureToCategory = useCallback((categoryId: string) => {
    setTicketCategories(prev => prev.map(cat => 
      cat.id === categoryId 
        ? { ...cat, features: [...cat.features, t('eventForm.newBenefitPlaceholder')] }
        : cat
    ));
  }, [t]);

  const updateFeature = useCallback((categoryId: string, featureIndex: number, value: string) => {
    setTicketCategories(prev => prev.map(cat => {
      if (cat.id === categoryId) {
        const newFeatures = [...cat.features];
        newFeatures[featureIndex] = value;
        return { ...cat, features: newFeatures };
      }
      return cat;
    }));
  }, []);

  const removeFeature = useCallback((categoryId: string, featureIndex: number) => {
    setTicketCategories(prev => prev.map(cat => {
      if (cat.id === categoryId) {
        const newFeatures = cat.features.filter((_, index) => index !== featureIndex);
        return { ...cat, features: newFeatures };
      }
      return cat;
    }));
  }, []);

  const handleSubmit = async () => {
    // setSubmitError(null); // No longer needed
    if (!formData.title.trim() || !formData.location.trim()) {
      showToast('error', 'Erreur', 'Veuillez remplir les champs obligatoires (titre et lieu)');
      return;
    }
    if (!category) {
      showToast('error', 'Erreur', 'Veuillez sélectionner une catégorie pour l\'événement');
      return;
    }

    setRefreshing(true); // Changed from setLoading(true)

    try {
      const startDateTime = new Date(startDate);
      startDateTime.setHours(startTime.getHours());
      startDateTime.setMinutes(startTime.getMinutes());
      startDateTime.setSeconds(0);
      startDateTime.setMilliseconds(0);

      const endDateTime = new Date(endDate);
      endDateTime.setHours(endTime.getHours());
      endDateTime.setMinutes(endTime.getMinutes());
      endDateTime.setSeconds(0);
      endDateTime.setMilliseconds(0);

      const eventData = new FormData();
      eventData.append('title', formData.title);
      eventData.append('description', formData.description);
      eventData.append('location', formData.location);
      eventData.append('category', category);
      eventData.append('start_date', startDateTime.toISOString().slice(0, 19).replace('T', ' '));
      eventData.append('end_date', endDateTime.toISOString().slice(0, 19).replace('T', ' '));
      
      const slimmedTicketCategories = ticketCategories.map(tc => ({
        id: tc.id, // The fix is to include the id
        name: tc.name,
        price: tc.price,
        quantity: tc.quantity,
        modelId: tc.modelId,
      }));
      eventData.append('ticketCategories', JSON.stringify(slimmedTicketCategories));
      
      eventData.append('currency', currency);
      eventData.append('payment_methods', JSON.stringify(selectedPaymentMethods));
      eventData.append('payment_details', JSON.stringify(paymentDetails));

      if (image) {
        const filename = image.split('/').pop();
        const match = /\.(\w+)$/.exec(filename); // Extrait l'extension
        const type = match ? `image/${match[1]}` : `image`; // Détermine le type MIME

        eventData.append('image', {
          uri: image,
          name: filename,
          type: type,
        } as any);
      }

      if (isEditing) {
        await eventService.updateEvent(eventId, eventData);
      } else {
        await eventService.createEvent(eventData);
      }

      setRefreshing(false); // Changed from setLoading(false)
      showToast(
        'success',
        'Succès',
        `Événement ${isEditing ? 'modifié' : 'créé'} avec succès`
      );
      navigation.goBack();
    } catch (e: any) {
      setRefreshing(false); // Changed from setLoading(false)
      console.error('Erreur:', e);

      const message: string = e?.message || '';
      // The network error is now handled by showToast in eventService.ts
      showToast('error', 'Erreur', message || `Erreur lors de la ${isEditing ? 'modification' : 'création'} de l'événement`);
    }
  };

  const updateFormData = useCallback((field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  const handleLocationSelected = async (lat: number, lng: number) => {
    setSelectedLocation({ latitude: lat, longitude: lng, latitudeDelta: 0.0922, longitudeDelta: 0.0421 });
    try {
      const [address] = await Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      });

      if (address) {
        const formattedAddress = `${address.name || ''} ${address.street || ''}, ${address.city || ''}, ${address.region || ''}`.trim();
        if (formattedAddress) {
          updateFormData('location', formattedAddress);
        } else {
          updateFormData('location', `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        }
      } else {
        updateFormData('location', `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      }
    } catch (error) {
      console.error('Geocode error:', error);
      updateFormData('location', `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    }
    // setShowMap(false); // MapPicker will call onClose itself
  };

  const clearForm = () => {
    setFormData({
      title: '',
      description: '',
      location: '',
    });
    setImage(null);
    setStartDate(new Date());
    setStartTime(new Date());
    setEndDate(new Date());
    setEndTime(new Date());
    setCategory(null);
    setSelectedLocation(null);
    setCurrentLocation(null);
    setTicketCategories([{
      id: Date.now().toString(),
      name: t('eventForm.defaultTicketCategory.name'),
      price: 0,
      description: t('eventForm.defaultTicketCategory.description'),
      quantity: 100,
      soldQuantity: 0,
      features: [t('eventForm.defaultTicketCategory.feature1')],
      modelId: 'classic'
    }]);
    setCurrency('XOF');
    setSelectedPaymentMethods(['mobile_money']);
    setPaymentDetails({
      mobile_money: {
        phoneNumber: '',
        fullName: ''
      }
    });
    setExpandedPaymentMethods({
      mobile_money: true
    });
  };



  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={[styles.header, { backgroundColor: BootstrapColors.primary }]}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="chevron-left" color="#fff" size={24} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: '#fff' }]}>{isEditing ? 'Modifier l\'événement' : 'Créer un événement'}</Text>
          <TouchableOpacity 
            style={styles.clearButton}
            onPress={() => clearForm()}
          >
            <Icon name="trash-can-outline" color="#fff" size={20} />
          </TouchableOpacity>
        </View>

        <ScrollView 
          contentContainerStyle={styles.scrollContentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={[styles.section, { 
            backgroundColor: currentTheme.cardBackground,
            borderLeftColor: BootstrapColors.primary,
            borderLeftWidth: 4 
          }]}>
            <Text style={[styles.sectionTitle, { 
              color: currentTheme.textColor,
              borderBottomColor: BootstrapColors.primary + '30',
              borderBottomWidth: 1,
              paddingBottom: 8
            }]}>
              <Icon name="image" size={16} color={BootstrapColors.primary} /> Image de l'événement
            </Text>
            <TouchableOpacity 
              style={[styles.imageContainer, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: BootstrapColors.primary + '30',
                borderStyle: 'dashed'
              }]} 
              onPress={handleImagePicker}
            >
              {image ? (
                <View style={styles.imageWrapper}>
                  <Image source={{ uri: image }} style={styles.image} />
                  <View style={[styles.imageOverlay, { backgroundColor: 'rgba(0,0,0,0.6)' }]}>
                    <Icon name="camera" size={16} color="#fff" />
                    <Text style={styles.overlayText}>Changer</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Icon name="image-plus" size={40} color={BootstrapColors.primary + '80'} />
                  <Text style={[styles.imageText, { color: currentTheme.textColor }]}>Ajouter une image</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={[styles.section, { 
            backgroundColor: currentTheme.cardBackground,
            borderLeftColor: BootstrapColors.info,
            borderLeftWidth: 4 
          }]}>
            <Text style={[styles.sectionTitle, { 
              color: currentTheme.textColor,
              borderBottomColor: BootstrapColors.info + '30',
              borderBottomWidth: 1,
              paddingBottom: 8
            }]}>
              <Icon name="information" size={16} color={BootstrapColors.info} /> Informations de base
            </Text>
            
            <View style={styles.inputGroup}>
              <View style={[styles.labelContainer]}>
                <Icon name="format-title" size={14} color={BootstrapColors.primary} /> 
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Titre de l'événement</Text>
              </View>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1,
                borderLeftColor: BootstrapColors.primary,
                borderLeftWidth: 3
              }]}>
                <Icon name="pencil" size={16} color={BootstrapColors.primary} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder="Nom de votre événement"
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={formData.title}
                  onChangeText={(text: string) => updateFormData('title', text)}
                  returnKeyType="next"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <Icon name="text" size={14} color={BootstrapColors.primary} />
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Description</Text>
              </View>
              <View style={[styles.textAreaContainer, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1,
                borderLeftColor: BootstrapColors.primary,
                borderLeftWidth: 3
              }]}>
                <Icon name="format-align-left" size={16} color={BootstrapColors.primary} style={styles.textAreaIcon} />
                <OptimizedTextInput
                  style={[styles.textArea, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder="Décrivez votre événement..."
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                  value={formData.description}
                  onChangeText={(text: string) => updateFormData('description', text)}
                  returnKeyType="done"
                />
              </View>
            </View>
          </View>



          <View style={[styles.section, { 
            backgroundColor: currentTheme.cardBackground,
            borderLeftColor: BootstrapColors.warning,
            borderLeftWidth: 4 
          }]}>
            <Text style={[styles.sectionTitle, { 
              color: currentTheme.textColor,
              borderBottomColor: BootstrapColors.warning + '30',
              borderBottomWidth: 1,
              paddingBottom: 8
            }]}>
              <Icon name="calendar-clock" size={16} color={BootstrapColors.warning} /> Date et Lieu
            </Text>
            
            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.flex]}>
                <View style={styles.labelContainer}>
                  <Icon name="calendar" size={14} color={BootstrapColors.warning} />
                  <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Date de début</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowStartDatePicker(true)} 
                  style={[styles.dateButton, { 
                    backgroundColor: currentTheme.backgroundColor, 
                    borderColor: currentTheme.borderColor,
                    borderWidth: 1,
                    borderLeftColor: BootstrapColors.warning,
                    borderLeftWidth: 3
                  }]} 
                >
                  <Icon name="calendar-outline" size={16} color={BootstrapColors.warning} style={{ marginRight: 8 }} />
                  <Text style={{ color: currentTheme.textColor, flex: 1 }}>{startDate.toLocaleDateString('fr-FR')}</Text>
                </TouchableOpacity>
                {showStartDatePicker && (
                  <DateTimePicker
                    testID="startDatePicker"
                    value={startDate}
                    mode="date"
                    is24Hour={true}
                    display="default"
                    onChange={onStartDateChange}
                  />
                )}
              </View>
              
              <View style={styles.spacer} />
              
              <View style={[styles.inputGroup, styles.flex]}>
                <View style={styles.labelContainer}>
                  <Icon name="clock" size={14} color={BootstrapColors.warning} />
                  <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Heure de début</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowStartTimePicker(true)} 
                  style={[styles.dateButton, { 
                    backgroundColor: currentTheme.backgroundColor, 
                    borderColor: currentTheme.borderColor,
                    borderWidth: 1,
                    borderLeftColor: BootstrapColors.warning,
                    borderLeftWidth: 3
                  }]} 
                >
                  <Icon name="clock-outline" size={16} color={BootstrapColors.warning} style={{ marginRight: 8 }} />
                  <Text style={{ color: currentTheme.textColor, flex: 1 }}>
                    {startTime.toLocaleTimeString('fr-FR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </Text>
                </TouchableOpacity>
                {showStartTimePicker && (
                  <DateTimePicker
                    testID="startTimePicker"
                    value={startTime}
                    mode="time"
                    is24Hour={true}
                    display="default"
                    onChange={onStartTimeChange}
                  />
                )}
              </View>
            </View>

            <View style={styles.row}>
              <View style={[styles.inputGroup, styles.flex]}>
                <View style={styles.labelContainer}>
                  <Icon name="calendar" size={14} color={BootstrapColors.warning} />
                  <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Date de fin</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowEndDatePicker(true)} 
                  style={[styles.dateButton, { 
                    backgroundColor: currentTheme.backgroundColor, 
                    borderColor: currentTheme.borderColor,
                    borderWidth: 1,
                    borderLeftColor: BootstrapColors.warning,
                    borderLeftWidth: 3
                  }]} 
                >
                  <Icon name="calendar-outline" size={16} color={BootstrapColors.warning} style={{ marginRight: 8 }} />
                  <Text style={{ color: currentTheme.textColor, flex: 1 }}>{endDate.toLocaleDateString('fr-FR')}</Text>
                </TouchableOpacity>
                {showEndDatePicker && (
                  <DateTimePicker
                    testID="endDatePicker"
                    value={endDate}
                    mode="date"
                    is24Hour={true}
                    display="default"
                    onChange={onEndDateChange}
                    minimumDate={startDate}
                  />
                )}
              </View>
              
              <View style={styles.spacer} />
              
              <View style={[styles.inputGroup, styles.flex]}>
                <View style={styles.labelContainer}>
                  <Icon name="clock" size={14} color={BootstrapColors.warning} />
                  <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Heure de fin</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowEndTimePicker(true)} 
                  style={[styles.dateButton, { 
                    backgroundColor: currentTheme.backgroundColor, 
                    borderColor: currentTheme.borderColor,
                    borderWidth: 1,
                    borderLeftColor: BootstrapColors.warning,
                    borderLeftWidth: 3
                  }]} 
                >
                  <Icon name="clock-outline" size={16} color={BootstrapColors.warning} style={{ marginRight: 8 }} />
                  <Text style={{ color: currentTheme.textColor, flex: 1 }}>
                    {endTime.toLocaleTimeString('fr-FR', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </Text>
                </TouchableOpacity>
                {showEndTimePicker && (
                  <DateTimePicker
                    testID="endTimePicker"
                    value={endTime}
                    mode="time"
                    is24Hour={true}
                    display="default"
                    onChange={onEndTimeChange}
                  />
                )}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelContainer}>
                <Icon name="map-marker" size={14} color={BootstrapColors.warning} />
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Lieu</Text>
              </View>
              <View style={styles.locationContainer}>
                <View style={[styles.locationInputContainer, { 
                  backgroundColor: currentTheme.backgroundColor, 
                  borderColor: currentTheme.borderColor,
                  borderWidth: 1,
                  borderLeftColor: BootstrapColors.warning,
                  borderLeftWidth: 3
                }]}>
                  <Icon name="map-marker-outline" size={16} color={BootstrapColors.warning} style={{ marginRight: 8 }} />
                  <OptimizedTextInput
                    style={[styles.locationInput, { color: currentTheme.textColor }]}
                    placeholder="Adresse de l'événement"
                    placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                    value={formData.location}
                    onChangeText={(text: string) => updateFormData('location', text)}
                    returnKeyType="next"
                  />
                </View>
                                <TouchableOpacity
                                  style={[styles.mapButton, { backgroundColor: BootstrapColors.warning }]}
                                  onPress={openMapWithLocation}
                                >
                                  <Icon name="map" size={20} color="#fff" />
                                </TouchableOpacity>              </View>
            </View>
          </View>

          <View style={[styles.section, { 
            backgroundColor: currentTheme.cardBackground,
            borderLeftColor: BootstrapColors.success,
            borderLeftWidth: 4 
          }]}>
            <CategorySelector
              selectedCategory={category}
              onSelectCategory={setCategory}
              theme={theme}
              currentTheme={currentTheme}
            />
          </View>

          <View style={[styles.section, { 
            backgroundColor: currentTheme.cardBackground,
            borderLeftColor: BootstrapColors.danger,
            borderLeftWidth: 4 
          }]}>
            <Text style={[styles.sectionTitle, { 
              color: currentTheme.textColor,
              borderBottomColor: BootstrapColors.danger + '30',
              borderBottomWidth: 1,
              paddingBottom: 8,
              marginBottom: 20
            }]}>
              <Icon name="credit-card" size={16} color={BootstrapColors.danger} /> Paramètres de Paiement
            </Text>
            
            <View style={{ marginBottom: 25 }}>
              <CurrencySelector
                selectedCurrency={currency}
                onSelectCurrency={setCurrency}
                theme={theme}
                currentTheme={currentTheme}
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={[styles.labelContainer, { marginBottom: 15 }]}>
                <Icon name="cash-multiple" size={16} color={BootstrapColors.danger} />
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>Moyens de paiement acceptés</Text>
              </View>
              
              <View style={styles.paymentMethodsContainer}>
                <PaymentMethodItem
                  method="mobile_money"
                  isSelected={selectedPaymentMethods.includes('mobile_money')}
                  onToggle={togglePaymentMethod}
                  isExpanded={expandedPaymentMethods['mobile_money']}
                  onToggleDetails={togglePaymentMethodExpanded}
                  paymentDetails={paymentDetails.mobile_money}
                  onUpdateDetails={updatePaymentDetails}
                  theme={theme}
                  currentTheme={currentTheme}
                />
                
                <PaymentMethodItem
                  method="bank_transfer"
                  isSelected={selectedPaymentMethods.includes('bank_transfer')}
                  onToggle={togglePaymentMethod}
                  isExpanded={expandedPaymentMethods['bank_transfer']}
                  onToggleDetails={togglePaymentMethodExpanded}
                  paymentDetails={paymentDetails.bank_transfer}
                  onUpdateDetails={updatePaymentDetails}
                  theme={theme}
                  currentTheme={currentTheme}
                />
                
                <PaymentMethodItem
                  method="credit_card"
                  isSelected={selectedPaymentMethods.includes('credit_card')}
                  onToggle={togglePaymentMethod}
                  isExpanded={expandedPaymentMethods['credit_card']}
                  onToggleDetails={togglePaymentMethodExpanded}
                  paymentDetails={paymentDetails.credit_card}
                  onUpdateDetails={updatePaymentDetails}
                  theme={theme}
                  currentTheme={currentTheme}
                />
              </View>
            </View>
          </View>

          <View style={[styles.section, { 
            backgroundColor: currentTheme.cardBackground,
            borderLeftColor: BootstrapColors.secondary,
            borderLeftWidth: 4 
          }]}>
            <View style={styles.ticketSectionHeader}>
              <Text style={[styles.sectionTitle, { 
                color: currentTheme.textColor,
              }]}>
                <Icon name="ticket" size={16} color={BootstrapColors.secondary} /> Catégories de billets
              </Text>
              <TouchableOpacity 
                style={[styles.addCategoryButton, { 
                  borderColor: BootstrapColors.secondary,
                  backgroundColor: BootstrapColors.secondary + '10'
                }]}
                onPress={addTicketCategory}
              >
                <Icon name="plus" size={18} color={BootstrapColors.secondary} />
                <Text style={[styles.addCategoryText, { color: BootstrapColors.secondary }]}>Ajouter</Text>
              </TouchableOpacity>
            </View>

            {ticketCategories.map((ticketCategory, index) => (
              <TicketCategoryItem
                key={ticketCategory.id}
                ticketCategory={ticketCategory}
                index={index}
                updateTicketCategory={updateTicketCategory}
                removeTicketCategory={removeTicketCategory}
                addFeatureToCategory={addFeatureToCategory}
                updateFeature={updateFeature}
                removeFeature={removeFeature}
                selectedPaymentMethods={selectedPaymentMethods}
                currency={currency}
                theme={theme}
                currentTheme={currentTheme}
                t={t}
                onPreview={handlePreview}
                eventPreviewData={{
                  title: formData.title || 'Nom de l\'événement',
                  start_date: new Date(startDate).toISOString(),
                  location: formData.location || 'Lieu de l\'événement',
                  image_url: image || undefined,
                }}
              />
            ))}
          </View>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.cancelButton, { 
                borderColor: BootstrapColors.danger,
                backgroundColor: 'transparent'
              }, refreshing && styles.buttonDisabled]}
              onPress={() => navigation.goBack()}
              disabled={refreshing}
            >
              <Icon name="close" size={18} color={BootstrapColors.danger} />
              <Text style={[styles.cancelButtonText, { color: BootstrapColors.danger }]}>Annuler</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.submitButton,
                { backgroundColor: BootstrapColors.success },
                refreshing && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={refreshing}
            >
              {refreshing ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Icon name="check" size={18} color="#fff" />
                  <Text style={styles.submitButtonText}>{isEditing ? 'Mettre à jour' : 'Créer'}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      
      {isPreviewModalVisible && <TicketPreviewModal
        visible={isPreviewModalVisible}
        onClose={() => setIsPreviewModalVisible(false)}
        ticketModel={selectedTicketForPreview ? getTicketModel(selectedTicketForPreview.modelId) ?? null : null}
        eventData={{
          title: formData.title,
          start_date: startDate.toISOString(),
          location: formData.location,
          image_url: image,
        }}
        userProfileImage={userProfileImage}
      />}

      <MapPicker
        visible={showMap}
        onClose={() => setShowMap(false)}
        onLocationSelected={handleLocationSelected}
        initialSearchQuery={formData.location}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    paddingVertical: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  clearButton: {
    padding: 8,
  },
  section: {
    marginHorizontal: 16,
    marginTop: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  ticketSectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  labelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  textAreaContainer: {
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  textArea: {
    flex: 1,
    minHeight: 80,
    textAlignVertical: 'top',
    fontSize: 14,
  },
  textAreaIcon: {
    marginTop: 4,
    marginRight: 8,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  imageContainer: {
    height: 180,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8,
  },
  overlayText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    gap: 8,
  },
  imageText: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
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
  dateButton: {
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactPriceInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  compactCurrencySymbol: {
    fontSize: 14,
    fontWeight: '600',
    marginRight: 8,
    minWidth: 35,
  },
  compactPriceInput: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  actionButtons: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 30,
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  submitButton: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  ticketCategoryCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
  },
  ticketCategoryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  ticketCategoryTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  ticketCategoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  removeButton: {
    padding: 8,
    borderRadius: 20,
  },
  modelSection: {
    padding: 12,
    borderRadius: 8,
  },
  modelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    gap: 4,
  },
  previewButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modelPreview: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'space-between',
  },

  modelInfo: {
    flex: 1,
    marginLeft: 12,
  },
  modelName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  modelDescription: {
    fontSize: 12,
  },
  modelsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  modelOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    minWidth: '48%',
    marginBottom: 8,
    gap: 8,
  },
  modelOptionIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modelOptionText: {
    fontSize: 12,
    flex: 1,
  },
  miniPreviewContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  selectedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 123, 255, 0.3)', // Bootstrap primary with transparency
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  addCategoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    borderWidth: 1,
  },
  addCategoryText: {
    fontWeight: '600',
    fontSize: 14,
  },
  addFeatureButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  addFeatureText: {
    fontSize: 12,
    fontWeight: '500',
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  featureInput: {
    flex: 1,
    marginRight: 8,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  removeFeatureButton: {
    padding: 8,
    borderRadius: 8,
  },
  featuresHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  mapHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  confirmButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  confirmButtonText: {
    fontWeight: 'bold',
    fontSize: 14,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationInputContainer: {
    flex: 1,
    marginRight: 10,
    borderRadius: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 14,
  },
  mapButton: {
    padding: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 4,
  },
  categorySelectorContainer: {
    marginBottom: 10,
  },
  categoriesScroll: {
    marginHorizontal: -5,
  },
  categoriesScrollContent: {
    paddingHorizontal: 5,
    paddingRight: 10,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    gap: 8,
    minWidth: 100,
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '500',
  },
  currencySelectorContainer: {
    marginBottom: 10,
  },
  currencyButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 8,
  },
  currencyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    flex: 1,
    minWidth: '22%',
    justifyContent: 'center',
  },
  currencyButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  paymentMethodsContainer: {
    gap: 12,
  },
  paymentMethodContainer: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
  },
  paymentMethodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  paymentMethodSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  paymentMethodCheckbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentMethodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  paymentMethodIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paymentMethodTextContainer: {
    flex: 1,
  },
  paymentMethodLabel: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  expandButton: {
    padding: 8,
  },
  paymentDetailsContent: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
});

export default EventFormScreen;