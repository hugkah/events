import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
  StatusBar
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import MapPicker from '../component/MapPicker';

import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { BootstrapColors, categories } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import * as authService from '../services/authService';
import eventService from '../services/eventService';
import userService from '../services/userService';
import { showToast } from '../utils/toast';
import { TicketModelType, getTicketModel } from './ticketModels';
import TicketModelSelector from './TicketModelSelector';
import TicketPreviewModal from './TicketPreviewModal';
import Constants from 'expo-constants';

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

const OptimizedTextInput = React.memo(function OptimizedTextInput({
  value,
  onChangeText,
  placeholder,
  style,
  placeholderTextColor,
  ...props
}: any) {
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

const TicketCategoryItem = React.memo(function TicketCategoryItem({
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
  onPreview,
  eventPreviewData,
}: any) {
  const [localState, setLocalState] = useState<TicketCategory>(ticketCategory);
  const [priceInput, setPriceInput] = useState<string>(ticketCategory.price === 0 ? '' : String(ticketCategory.price));
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [priceValidationMessage, setPriceValidationMessage] = useState<string | null>(null); // New state

  useEffect(() => {
    setLocalState(ticketCategory);
    setPriceInput(ticketCategory.price === 0 ? '' : String(ticketCategory.price));
  }, [ticketCategory]);

  const commitPrice = useCallback(() => {
    const parsed = parseFloat(String(priceInput).replace(',', '.')) || 0;

    if (selectedPaymentMethods.length > 0 && parsed === 0) {
      showToast('error', t('eventForm.alerts.invalidPrice'), t('eventForm.alerts.priceGreaterThanZero'));
      setPriceInput(''); // Reset input if invalid
      setPriceValidationMessage(t('eventForm.alerts.priceGreaterThanZero'));
      updateTicketCategory(ticketCategory.id, 'price', 0); // Update with 0 for now, but block submission later
    } else {
      setPriceValidationMessage(null);
      updateTicketCategory(ticketCategory.id, 'price', parsed);
    }
  }, [priceInput, ticketCategory.id, updateTicketCategory, selectedPaymentMethods.length, t]);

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
    // const model = getTicketModel(modelId); // Commented out as model properties should not update name/description/features
    // if (model) {
      // handleChange('name', model.name); // Commented out: user wants to keep name unchanged
      // handleChange('description', model.description); // Commented out: user wants to keep description unchanged
      // handleChange('features', [...model.features]); // Commented out: user wants to keep features unchanged
      handleChange('modelId', modelId);
    // }
    setShowModelSelector(false);
  }, [handleChange]);

  const handlePreview = useCallback(() => {
    onPreview(localState);
  }, [localState, onPreview]);

  const currentModel = getTicketModel(localState.modelId);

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

      <View style={[styles.modelSection, { 
        backgroundColor: BootstrapColors.primary + '10',
        borderLeftColor: BootstrapColors.primary,
        borderLeftWidth: 3,
        marginBottom: 16
      }]}>
        <View style={styles.modelHeader}>
          <View style={styles.labelContainer}>
            <Icon name="shape" size={16} color={BootstrapColors.primary} />
            <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.ticketModel')}</Text>
          </View>
          <TouchableOpacity
            style={[styles.previewButton, { backgroundColor: BootstrapColors.info + '20' }]}
            onPress={handlePreview}
          >
            <Icon name="eye-outline" size={16} color={BootstrapColors.primary} />
            <Text style={[styles.previewButtonText, { color: BootstrapColors.primary }]}>{t('eventForm.preview')}</Text>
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
                  {t(`ticketModels.${currentModel.id}.name`)}
                </Text>
                <Text style={[styles.modelDescription, { color: currentTheme.textColor, opacity: 0.8, fontSize: 12 }]}>
                  {t(`ticketModels.${currentModel.id}.description`)}
                </Text>
              </View>
              <Icon 
                name="chevron-down"
                size={20} 
                color={BootstrapColors.primary} 
              />
            </TouchableOpacity>

            <TicketModelSelector
              visible={showModelSelector}
              onClose={() => setShowModelSelector(false)}
              currentModel={localState.modelId}
              onSelectModel={handleModelSelect}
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
            borderColor: priceValidationMessage ? BootstrapColors.danger : (selectedPaymentMethods.length === 0 ? BootstrapColors.info : currentTheme.borderColor),
            borderWidth: 1,
          }
        ]}>
          <Text style={[styles.compactCurrencySymbol, { 
            color: selectedPaymentMethods.length === 0 ? BootstrapColors.info : currentTheme.textColor 
          }]}>
            {t('eventForm.currencies.' + currency)}
          </Text>
          <OptimizedTextInput
            style={[styles.compactPriceInput, { 
              color: selectedPaymentMethods.length === 0 ? BootstrapColors.info : currentTheme.textColor
            }]}
            placeholder={selectedPaymentMethods.length === 0 ? t('eventForm.freePricePlaceholder') : t('eventForm.zeroPricePlaceholder')}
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
        {priceValidationMessage && (
          <Text style={styles.priceErrorText}>{priceValidationMessage}</Text>
        )}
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
            placeholder={t('eventForm.quantityPlaceholder')}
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
          <View key={`feature-${ticketCategory.id}-${featureIndex}`} style={styles.featureItem}>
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
                placeholder={t('eventForm.newBenefitPlaceholder')}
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
              {t(cat.translationKeyName)}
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
  currentTheme,
  isDisabled // Added for the disable logic
}: any) => {
  const { t } = useTranslation();
  const [isModalVisible, setIsModalVisible] = useState(false); // State for modal visibility

  const currencies = [
    {
      value: 'XOF',
      label: t('eventForm.currencies.XOF'),
      icon: 'currency-cny',
      color: BootstrapColors.success
    },
    {
      value: 'EUR',
      label: t('eventForm.currencies.EUR'),
      icon: 'currency-eur',
      color: BootstrapColors.primary
    },
    {
      value: 'USD',
      label: t('eventForm.currencies.USD'),
      icon: 'currency-usd',
      color: BootstrapColors.info
    },
    {
      value: 'CAD',
      label: t('eventForm.currencies.CAD'),
      icon: 'currency-cny',
      color: BootstrapColors.warning
    },
  ];

  const selectedCurrencyLabel = currencies.find(c => c.value === selectedCurrency)?.label || t('eventForm.selectCurrencyPlaceholder');

  const handleCurrencySelect = (currencyValue: Currency) => {
    onSelectCurrency(currencyValue);
    setIsModalVisible(false);
  };

  return (
    <View style={styles.currencySelectorContainer}>
      <View style={[styles.labelContainer, { marginBottom: 10 }]}>
        <Icon name="currency-sign" size={16} color={BootstrapColors.primary} />
        <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.currencyLabel')}</Text>
      </View>
      <TouchableOpacity
        style={[
          styles.currencySelectButton, // New style for the selection button
          {
            backgroundColor: currentTheme.cardBackground,
            borderColor: currentTheme.borderColor,
            opacity: isDisabled ? 0.5 : 1, // Apply opacity if disabled
          }
        ]}
        onPress={() => setIsModalVisible(true)}
        disabled={isDisabled} // Disable interaction if no payment method
      >
        <Text style={[styles.currencySelectButtonText, { color: currentTheme.textColor }]}>
          {selectedCurrencyLabel}
        </Text>
        <Icon name="chevron-down" size={20} color={currentTheme.textColor} />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={isModalVisible}
        onRequestClose={() => setIsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: currentTheme.cardBackground }]}>
            <Text style={[styles.modalTitle, { color: currentTheme.textColor }]}>{t('eventForm.selectCurrency')}</Text>
            {currencies.map((currencyOption) => (
              <TouchableOpacity
                key={currencyOption.value}
                style={[
                  styles.modalOption,
                  {
                    borderColor: selectedCurrency === currencyOption.value
                      ? BootstrapColors.primary
                      : currentTheme.borderColor
                  }
                ]}
                onPress={() => handleCurrencySelect(currencyOption.value as Currency)}
              >
                <Icon name={currencyOption.icon} size={20} color={currencyOption.color} />
                <Text style={[styles.modalOptionText, { color: currentTheme.textColor }]}>
                  {currencyOption.label} ({currencyOption.value})
                </Text>
                {selectedCurrency === currencyOption.value && (
                  <Icon name="check" size={20} color={BootstrapColors.primary} />
                )}
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              style={[styles.modalCloseButton, { backgroundColor: BootstrapColors.primary }]}
              onPress={() => setIsModalVisible(false)}
            >
              <Text style={styles.modalCloseButtonText}>{t('eventForm.close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
      description: t('eventForm.paymentMethods.mobileMoneyDescription')
    },
    bank_transfer: { 
      label: t('eventForm.paymentMethods.bankTransfer'), 
      icon: 'bank-transfer', 
      color: BootstrapColors.primary,
      description: t('eventForm.paymentMethods.bankTransferDescription')
    },
    credit_card: { 
      label: t('eventForm.paymentMethods.creditCard'), 
      icon: 'credit-card', 
      color: BootstrapColors.warning,
      description: t('eventForm.paymentMethods.creditCardDescription')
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
                {t('eventForm.mobileMoney.fullName')}
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="account" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder={t('eventForm.mobileMoney.fullNamePlaceholder')}
                  placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                  value={paymentDetails?.fullName || ''}
                  onChangeText={(text: string) => onUpdateDetails('mobile_money', 'fullName', text)}
                />
              </View>
            </View>
            <View style={styles.inputGroup}>
              <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                {t('eventForm.mobileMoney.phoneNumberLabel')}
              </Text>
              <View style={[styles.inputWithIcon, { 
                backgroundColor: currentTheme.backgroundColor, 
                borderColor: currentTheme.borderColor,
                borderWidth: 1
              }]}>
                <Icon name="phone" size={16} color={config.color} style={styles.inputIcon} />
                <OptimizedTextInput
                  style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                  placeholder={t('eventForm.mobileMoney.phoneNumberPlaceholder')}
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
                {t('eventForm.bankTransfer.accountHolderNameLabel')}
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
                {t('eventForm.bankTransfer.accountNumberLabel')}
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
                {t('eventForm.bankTransfer.bankNameLabel')}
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
                {t('eventForm.creditCard.cardHolderNameLabel')}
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
                {t('eventForm.creditCard.cardNumberLabel')}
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
                  {t('eventForm.creditCard.expiryDateLabel')}
                </Text>
                <View style={[styles.inputWithIcon, { 
                  backgroundColor: currentTheme.backgroundColor, 
                  borderColor: currentTheme.borderColor,
                  borderWidth: 1
                }]}>
                  <Icon name="calendar" size={16} color={config.color} style={styles.inputIcon} />
                  <OptimizedTextInput
                    style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                    placeholder={t('eventForm.creditCard.expiryDatePlaceholder')}
                    placeholderTextColor={theme === 'light' ? '#999' : '#777'}
                    value={paymentDetails?.expiryDate || ''}
                    onChangeText={(text: string) => onUpdateDetails('credit_card', 'expiryDate', text)}
                  />
                </View>
              </View>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>
                  {t('eventForm.creditCard.cvvLabel')}
                </Text>
                <View style={[styles.inputWithIcon, { 
                  backgroundColor: currentTheme.backgroundColor, 
                  borderColor: currentTheme.borderColor,
                  borderWidth: 1
                }]}>
                  <Icon name="lock" size={16} color={config.color} style={styles.inputIcon} />
                  <OptimizedTextInput
                    style={[styles.input, { backgroundColor: 'transparent', color: currentTheme.textColor }]}
                    placeholder={t('eventForm.creditCard.cvvPlaceholder')}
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
  const { t, i18n } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();

  const { eventId } = route.params || {};
  const [isEditing, setIsEditing] = useState(!!eventId);
  const [eventCreatedAt, setEventCreatedAt] = useState<Date | null>(null); // Ajout de l'état pour la date de création

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
  });
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  
  const [startDate, setStartDate] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1, 0, 0);
    return now;
  });
  const [startTime, setStartTime] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1, 0, 0);
    return now;
  });
  const [endDate, setEndDate] = useState(() => {
    const now = new Date();
    now.setHours(now.getHours() + 2, 0, 0, 0);
    return now;
  });
  const [endTime, setEndTime] = useState(() => {
    const now = new Date();
    now.setHours(now.getHours() + 2, 0, 0, 0);
    return now;
  });
  
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<LocationType | null>(null);
  const [currentLocation, setCurrentLocation] = useState<LocationType | null>(null);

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

  const scrollViewRef = useRef<KeyboardAwareScrollView>(null);
  const ticketCategoriesRef = useRef<View>(null);

  const handlePreview = useCallback((ticketCategory: TicketCategory) => {
    setSelectedTicketForPreview(ticketCategory);
    setIsPreviewModalVisible(true);
  }, []);

  const [ticketCategories, setTicketCategories] = useState<TicketCategory[]>([
    {
      id: Date.now().toString(),
      name: 'Standard',
      price: 0,
      description: t('eventForm.defaultTicketCategory.description'),
      quantity: 100,
      soldQuantity: 0,
      features: [t('eventForm.defaultTicketCategory.feature1')],
      modelId: 'classic'
    }
  ]);

  useEffect(() => {
    if (eventId) {
      const fetchEventData = async () => {
        setLoading(true);
        try {
          const event = await eventService.getEventById(eventId);
          if (event) {
            setFormData({
              title: event.title,
              description: event.description || '',
              location: event.location,
            });
            
            if (event.image_url) {
              const apiUrl = Constants.expoConfig.extra.EXPO_PUBLIC_API_URL || '';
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

            // Stocker la date de création de l'événement pour la validation en mode édition
            if (event.created_at) {
              setEventCreatedAt(new Date(event.created_at));
            }

            if (event.ticket_categories && event.ticket_categories.length > 0) {
              const fullTicketCategories = event.ticket_categories.map((tc: any) => {
                const model = getTicketModel(tc.model_id || 'classic');
                return {
                  id: tc.id.toString(),
                  name: tc.name,
                  price: parseFloat(tc.price),
                  quantity: tc.quantity,
                  soldQuantity: tc.sold_quantity || 0,
                  description: tc.description || model.description,
                  features: tc.features || [...model.features],
                  modelId: tc.model_id || 'classic'
                };
              });
              setTicketCategories(fullTicketCategories);
            }
          }
        } catch (error: any) {
          showToast('error', t('eventForm.alerts.error'), t('eventForm.alerts.loadEventError'));
      
        } finally {
          setLoading(false);
        }
      };

      fetchEventData();
    }
  }, [eventId, t]);

  useEffect(() => {
    const fetchUserProfile = async () => {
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
    
      }
    };

    fetchUserProfile();
  }, [isEditing]);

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

  // Fonction de validation des dates avec prise en compte du mode édition
  const validateDateTime = (date: Date, time: Date, isStart: boolean = true): boolean => {
    const selectedDateTime = new Date(date);
    selectedDateTime.setHours(time.getHours(), time.getMinutes(), 0, 0);

    if (isStart) {
      // En mode édition, comparer avec la date de création de l'événement
      // En mode création, comparer avec la date actuelle
      const referenceDate = isEditing && eventCreatedAt ? eventCreatedAt : new Date();
      
      if (selectedDateTime < referenceDate) {
        showToast(
          'error', 
          t('eventForm.alerts.invalidDate'), 
          isEditing ? t('eventForm.alerts.startDatePastEdit') : t('eventForm.alerts.startDatePast')
        );
        return false;
      }
    } else {
      // La date de fin ne doit pas être antérieure à la date de début
      const startDateTime = new Date(startDate);
      startDateTime.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);
      
      if (selectedDateTime <= startDateTime) {
        showToast('error', t('eventForm.alerts.invalidDate'), t('eventForm.alerts.endDateBeforeStart'));
        return false;
      }
    }
    return true;
  };

  const onStartDateChange = (event: any, selectedDate?: Date) => {
    setShowStartDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      // En mode édition, ne pas utiliser minimumDate
      // La validation se fera via validateDateTime
      if (validateDateTime(selectedDate, startTime, true)) {
        setStartDate(selectedDate);
        
        // Si la date de fin devient antérieure à la nouvelle date de début, ajuster
        const endDateTime = new Date(endDate);
        endDateTime.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);
        const newStartDateTime = new Date(selectedDate);
        newStartDateTime.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);
        
        if (endDateTime <= newStartDateTime) {
          // Ajuster la date de fin pour qu'elle soit 1 heure après la date de début
          const newEndDate = new Date(selectedDate);
          const newEndTime = new Date(startTime);
          newEndTime.setHours(newEndTime.getHours() + 1);
          
          setEndDate(newEndDate);
          setEndTime(newEndTime);
        }
      }
    }
  };

  const onStartTimeChange = (event: any, selectedTime?: Date) => {
    setShowStartTimePicker(Platform.OS === 'ios');
    if (selectedTime) {
      if (validateDateTime(startDate, selectedTime, true)) {
        setStartTime(selectedTime);
        
        // Si l'heure de fin devient antérieure ou égale à la nouvelle heure de début, ajuster
        const endDateTime = new Date(endDate);
        endDateTime.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);
        const newStartDateTime = new Date(startDate);
        newStartDateTime.setHours(selectedTime.getHours(), selectedTime.getMinutes(), 0, 0);
        
        if (endDateTime <= newStartDateTime) {
          // Ajuster l'heure de fin pour qu'elle soit 1 heure après l'heure de début
          const newEndTime = new Date(selectedTime);
          newEndTime.setHours(newEndTime.getHours() + 1);
          setEndTime(newEndTime);
          
          // Si la date de fin est la même que la date de début, ajuster aussi l'heure
          if (endDate.getTime() === startDate.getTime()) {
            setEndTime(newEndTime);
          }
        }
      }
    }
  };

  const onEndDateChange = (event: any, selectedDate?: Date) => {
    setShowEndDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      if (validateDateTime(selectedDate, endTime, false)) {
        setEndDate(selectedDate);
      }
    }
  };

  const onEndTimeChange = (event: any, selectedTime?: Date) => {
    setShowEndTimePicker(Platform.OS === 'ios');
    if (selectedTime) {
      if (validateDateTime(endDate, selectedTime, false)) {
        setEndTime(selectedTime);
      }
    }
  };

  const openMapWithLocation = async () => {
    setShowMap(true);
  };

  const requestPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      showToast('error', t('eventForm.alerts.permissionRequired'),
        t('eventForm.alerts.galleryPermission')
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
  
      showToast('error', t('eventForm.alerts.error'), t('eventForm.alerts.imageSelectionError'));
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
    
    // Scroller vers le bas après un court délai pour que le nouveau billet soit rendu
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd(true);
    }, 100);
  }, [selectedPaymentMethods.length, t]);

  const removeTicketCategory = useCallback((id: string) => {
    if (ticketCategories.length > 1) {
      setTicketCategories(prev => prev.filter(cat => cat.id !== id));
    } else {
      showToast('error', t('eventForm.alerts.error'), t('eventForm.alerts.atLeastOneCategory'));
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
    if (!formData.title.trim() || !formData.location.trim()) {
      showToast('error', t('eventForm.alerts.error'), t('eventForm.alerts.requiredFields'));
      return;
    }
    if (!category) {
      showToast('error', t('eventForm.alerts.error'), t('eventForm.alerts.selectCategory'));
      return;
    }

    // Validation finale des dates
    const startDateTime = new Date(startDate);
    startDateTime.setHours(startTime.getHours(), startTime.getMinutes(), 0, 0);
    
    const endDateTime = new Date(endDate);
    endDateTime.setHours(endTime.getHours(), endTime.getMinutes(), 0, 0);
    
    if (!validateDateTime(startDate, startTime, true) || !validateDateTime(endDate, endTime, false)) {
      return;
    }

    // New validation for ticket prices
    if (selectedPaymentMethods.length > 0) {
      const hasZeroPriceTicket = ticketCategories.some(tc => tc.price === 0);
      if (hasZeroPriceTicket) {
        showToast('error', t('eventForm.alerts.error'), t('eventForm.alerts.allTicketPricesGreaterThanZero'));
        return;
      }
    }

    setLoading(true);

    try {
      const eventData: any = {
        title: formData.title,
        description: formData.description,
        location: formData.location,
        category: category,
        start_date: startDateTime.toISOString(),
        end_date: endDateTime.toISOString(),
        ticketCategories: ticketCategories.map(tc => ({
          id: typeof tc.id === 'number' || !isNaN(parseInt(tc.id, 10)) ? tc.id : undefined,
          name: tc.name,
          price: tc.price,
          quantity: tc.quantity,
          modelId: tc.modelId,
        })),
        currency: currency,
        payment_methods: selectedPaymentMethods,
        payment_details: paymentDetails,
      };

      console.log('Frontend EventData being sent:', JSON.stringify(eventData, null, 2));
      console.log('Frontend Image URI being sent:', image);

      if (isEditing) {
        await eventService.updateEvent(eventId, eventData, image);
      } else {
        await eventService.createEvent(eventData, image);
      }

      setLoading(false);
      showToast('success', t('eventForm.alerts.success'), t('eventForm.alerts.eventSuccess', { action: isEditing ? t('eventForm.alerts.modified') : t('eventForm.alerts.created') }));
      navigation.goBack();
    } catch (e: any) {
      setLoading(false);
  

      const message: string = e?.message || '';
      showToast('error', 'Erreur', message || t('eventForm.alerts.eventError', { action: isEditing ? t('eventForm.alerts.modification') : t('eventForm.alerts.creation') }));
    }
  };

  const updateFormData = useCallback((field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  const handleLocationSelected = async (lat: number, lng: number) => {
    setSelectedLocation({ latitude: lat, longitude: lng });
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
  
      updateFormData('location', `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    }
  };

  const clearForm = () => {
    setFormData({
      title: '',
      description: '',
      location: '',
    });
    setImage(null);
    const now = new Date();
    now.setMinutes(now.getMinutes() + 1, 0, 0);
    setStartDate(now);
    setStartTime(now);
    const end = new Date();
    end.setHours(end.getHours() + 2, 0, 0, 0);
    setEndDate(end);
    setEndTime(end);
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
    setEventCreatedAt(null);
  };

  return (
    <View style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]}>
      <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={[styles.header, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Icon name="chevron-left" color={currentTheme.headerTextColor} size={24} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{isEditing ? t('eventForm.header.edit') : t('eventForm.header.create')}</Text>
          <TouchableOpacity 
            style={styles.clearButton}
            onPress={() => clearForm()}
          >
            <Icon name="trash-can-outline" color={currentTheme.headerTextColor} size={20} />
          </TouchableOpacity>
        </View>

        <KeyboardAwareScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContentContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          enableOnAndroid={true}
          extraScrollHeight={100}
          enableAutomaticScroll={true}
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
              <Icon name="image" size={16} color={BootstrapColors.primary} /> {t('eventForm.imageSectionTitle')}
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
                    <Text style={styles.overlayText}>{t('eventForm.changeImage')}</Text>
                  </View>
                </View>
              ) : (
                <View style={styles.imagePlaceholder}>
                  <Icon name="image-plus" size={40} color={BootstrapColors.primary + '80'} />
                  <Text style={[styles.imageText, { color: currentTheme.textColor }]}>{t('eventForm.addImage')}</Text>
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
              <Icon name="information" size={16} color={BootstrapColors.info} /> {t('eventForm.sectionTitle.basicInfo')}
            </Text>
            
            <View style={styles.inputGroup}>
              <View style={[styles.labelContainer]}>
                <Icon name="format-title" size={14} color={BootstrapColors.primary} /> 
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.label.eventTitle')}</Text>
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
                  placeholder={t('eventForm.titlePlaceholder')}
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
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.label.description')}</Text>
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
                  placeholder={t('eventForm.descriptionPlaceholder')}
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
              <Icon name="calendar-clock" size={16} color={BootstrapColors.warning} /> {t('eventForm.sectionTitle.dateLocation')}
            </Text>
            
            {/* Avertissement adapté selon le mode */}
            <>
              {isEditing && startDate < (eventCreatedAt || new Date()) && (
                <View style={[styles.warningBox, { backgroundColor: BootstrapColors.warning + '20', borderColor: BootstrapColors.warning }]}>
                  <Icon name="alert" size={16} color={BootstrapColors.warning} />
                  <Text style={[styles.warningText, { color: BootstrapColors.warning }]}>
                    {t('eventForm.alerts.startDateWarningEdit', { date: eventCreatedAt ? eventCreatedAt.toLocaleDateString(i18n.language) : t('eventForm.unknownDate') })}
                  </Text>
                </View>
              )}
              <View style={styles.row}>
                <View style={[styles.inputGroup, styles.flex]}>
                  <View style={styles.labelContainer}>
                    <Icon name="calendar" size={14} color={BootstrapColors.warning} />
                    <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.label.startDate')}</Text>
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
                  <Text style={{ color: currentTheme.textColor, flex: 1 }}>{startDate.toLocaleDateString(i18n.language)}</Text>
                </TouchableOpacity>
                {showStartDatePicker && (
                  <DateTimePicker
                    testID="startDatePicker"
                    value={startDate}
                    mode="date"
                    is24Hour={true}
                    display="default"
                    onChange={onStartDateChange}
                    minimumDate={isEditing ? undefined : new Date()} // Seulement en mode création
                  />
                )}
              </View>
              
              <View style={styles.spacer} />
              
              <View style={[styles.inputGroup, styles.flex]}>
                <View style={styles.labelContainer}>
                  <Icon name="clock" size={14} color={BootstrapColors.warning} />
                  <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.label.startTime')}</Text>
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
                    {startTime.toLocaleTimeString(i18n.language, { 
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
                  <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.label.endDate')}</Text>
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
                  <Text style={{ color: currentTheme.textColor, flex: 1 }}>{endDate.toLocaleDateString(i18n.language)}</Text>
                </TouchableOpacity>
                {showEndDatePicker && (
                  <DateTimePicker
                    testID="endDatePicker"
                    value={endDate}
                    mode="date"
                    is24Hour={true}
                    display="default"
                    onChange={onEndDateChange}
                    minimumDate={startDate} // Empêche la sélection de dates antérieures à la date de début
                  />
                )}
              </View>
              
              <View style={styles.spacer} />
              
              <View style={[styles.inputGroup, styles.flex]}>
                <View style={styles.labelContainer}>
                  <Icon name="clock" size={14} color={BootstrapColors.warning} />
                  <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.label.endTime')}</Text>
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
                    {endTime.toLocaleTimeString(i18n.language, { 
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
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.label.location')}</Text>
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
                    placeholder={t('eventForm.locationPlaceholder')}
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
                </TouchableOpacity>
              </View>
            </View>
            </>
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
              <Icon name="credit-card" size={16} color={BootstrapColors.danger} /> {t('eventForm.paymentSectionTitle')}
            </Text>
            
            <View style={{ marginBottom: 25 }}>
              <CurrencySelector
                selectedCurrency={currency}
                onSelectCurrency={setCurrency}
                theme={theme}
                currentTheme={currentTheme}
                isDisabled={selectedPaymentMethods.length === 0}
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={[styles.labelContainer, { marginBottom: 15 }]}>
                <Icon name="cash-multiple" size={16} color={BootstrapColors.danger} />
                <Text style={[styles.labelText, { color: currentTheme.textColor }]}>{t('eventForm.acceptedPaymentsLabel')}</Text>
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

          <View ref={ticketCategoriesRef} style={[styles.section, { 
            backgroundColor: currentTheme.cardBackground,
            borderLeftColor: BootstrapColors.secondary,
            borderLeftWidth: 4 
          }]}>
            <View style={styles.ticketSectionHeader}>
              <Text style={[styles.sectionTitle, { 
                color: currentTheme.textColor,
              }]}>
                <Icon name="ticket" size={16} color={BootstrapColors.secondary} /> {t('eventForm.ticketCategoriesSectionTitle')}
              </Text>
              <TouchableOpacity 
                style={[styles.addCategoryButton, { 
                  borderColor: BootstrapColors.secondary,
                  backgroundColor: BootstrapColors.secondary + '10'
                }]}
                onPress={addTicketCategory}
              >
                <Icon name="plus" size={18} color={BootstrapColors.secondary} />
                <Text style={[styles.addCategoryText, { color: BootstrapColors.secondary }]}>{t('eventForm.add')}</Text>
              </TouchableOpacity>
            </View>

            {ticketCategories.map((ticketCategory, index) => (
              <TicketCategoryItem
                key={`ticket-category-${ticketCategory.id}`}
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
                  title: formData.title || t('eventForm.previewTitle'),
                  start_date: new Date(startDate).toISOString(),
                  location: formData.location || t('eventForm.previewLocation'),
                  image_url: image || undefined,
                }}
              />
            ))}
          </View>

          <View style={[styles.actionButtons, { borderColor: currentTheme.borderColor }]}>
            <TouchableOpacity
              style={[styles.cancelButton, { 
                borderColor: BootstrapColors.danger,
                backgroundColor: 'transparent'
              }, loading && styles.buttonDisabled]}
              onPress={() => navigation.goBack()}
              disabled={loading}
            >
              <Icon name="close" size={18} color={BootstrapColors.danger} />
              <Text style={[styles.cancelButtonText, { color: BootstrapColors.danger }]}>{t('eventForm.cancelButton')}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.submitButton,
                { backgroundColor: BootstrapColors.success },
                loading && styles.submitButtonDisabled,
              ]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Icon name="check" size={18} color="#fff" />
                  <Text style={[styles.submitButtonText, { color: currentTheme.headerTextColor }]}>{isEditing ? t('eventForm.updateButton') : t('eventForm.createButton')}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAwareScrollView>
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
    </View>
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
    paddingBottom: 25,
    borderBottomLeftRadius: 50,
    borderBottomRightRadius: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  backButton: {
    padding: 12,

  },
  headerTitle: {
    fontSize: 20,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    marginRight: 10,
    borderRadius: 25, // Augmenté pour un look plus doux
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  submitButton: {
    flex: 2,
    paddingVertical: 14,
    borderRadius: 25, // Augmenté pour un look plus doux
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
  currencySelectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    height: 50,
  },
  currencySelectButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '80%',
    borderRadius: 10,
    padding: 20,
    alignItems: 'stretch',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 10,
    justifyContent: 'space-between',
  },
  modalOptionText: {
    fontSize: 16,
    marginLeft: 10,
    flex: 1,
  },
  modalCloseButton: {
    marginTop: 20,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modalCloseButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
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
  // Nouveaux styles pour les validations
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    gap: 8,
  },
  warningText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  dateSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    gap: 8,
  },
  dateSummaryText: {
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  priceErrorText: {
    color: BootstrapColors.danger,
    fontSize: 12,
    marginTop: 4,
    marginLeft: 8,
  },
});

export default EventFormScreen;