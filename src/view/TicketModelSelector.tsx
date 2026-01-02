import { Icon } from '@rneui/base';
import React, { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Animated,
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';
import DynamicTicketScreen from './DynamicTicketScreen';
import { ticketModels, TicketModelType } from './ticketModels';

const { width } = Dimensions.get('window');
const userPlaceholderImage = require('../../assets/images/icon.png');

interface Props {
  visible: boolean;
  onClose: () => void;
  onSelectModel: (modelId: TicketModelType) => void;
  currentModel: TicketModelType;
}

const TicketModelSelector: React.FC<Props> = ({
  visible,
  onClose,
  onSelectModel,
  currentModel
}) => {
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const [selectedModel, setSelectedModel] = useState<TicketModelType>(currentModel);
  const [scaleAnims] = useState(
    ticketModels.map(() => new Animated.Value(1))
  );

  // Données de démonstration pour les aperçus de tickets
  const previewTicketData = {
    id: 'preview-model',
    categoryName: t('ticketModelSelector.mock.categoryName'),
    price: 0,
  };

  const previewEventData = {
    title: t('ticketModelSelector.mock.eventTitle'),
    event_date: new Date().toISOString(),
    location: t('ticketModelSelector.mock.eventLocation'),
    image_url: undefined,
  };

  const previewQrCodeValue = 'TICKET_MODEL_PREVIEW';

  const handleSelectModel = (modelId: TicketModelType, index: number) => {
    setSelectedModel(modelId);
    
    // Animation de sélection
    Animated.sequence([
      Animated.timing(scaleAnims[index], {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnims[index], {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      })
    ]).start();
  };

  const handleConfirm = () => {
    onSelectModel(selectedModel);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: currentTheme.backgroundColor }]}>
          {/* Header */}
          <View style={[styles.header, { backgroundColor: currentTheme.BootstrapColors.primary }]}>
            <Text style={styles.headerTitle}>{t('ticketModelSelector.headerTitle')}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Icon name="close" type="material" size={24} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Liste de modèles en grille (scroll vertical) */}
          <ScrollView 
            style={styles.scrollView}
            contentContainerStyle={styles.gridContainer}
            showsVerticalScrollIndicator={false}
          >
            {ticketModels.map((model, index) => {
              const isSelected = selectedModel === model.id;
              
              const translatedName = t('ticket.models.' + model.id + '.name');
              const translatedDescription = t('ticket.models.' + model.id + '.description');

              return (
                <Animated.View
                  key={model.id}
                  style={[
                    styles.modelCardWrapper,
                    { transform: [{ scale: scaleAnims[index] }] }
                  ]}
                >
                  <TouchableOpacity
                    style={[
                      styles.modelCard,
                      { 
                        backgroundColor: currentTheme.cardBackground,
                        borderColor: isSelected 
                          ? currentTheme.BootstrapColors.primary 
                          : currentTheme.borderColor,
                        borderWidth: isSelected ? 3 : 1,
                      }
                    ]}
                    onPress={() => handleSelectModel(model.id, index)}
                    activeOpacity={0.8}
                  >
                    {/* Badge de sélection */}
                    {isSelected && (
                      <View style={[styles.selectedBadge, { backgroundColor: currentTheme.BootstrapColors.primary }]}>
                        <Icon name="check" type="material" size={16} color="#fff" />
                      </View>
                    )}

                    {/* Aperçu visuel du modèle de ticket */}
                    <View style={styles.thumbnailContainer}>
                      <View
                        style={{
                          transform: [{ scale: 0.35 }],
                          width: 150 / 0.35,
                          height: 250 / 0.35,
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}
                      >
                        <DynamicTicketScreen
                          modelId={model.id}
                          ticket={previewTicketData}
                          event={previewEventData}
                          qrCodeValue={previewQrCodeValue}
                          userProfileImage={userPlaceholderImage}
                          enableModelSelection={false}
                        />
                      </View>
                    </View>

                    {/* Informations du modèle */}
                    <View style={styles.modelInfo}>
                      <Text style={[styles.modelName, { color: currentTheme.textColor }]}>
                        {translatedName}
                      </Text>
                      <Text style={[styles.modelDescription, { color: currentTheme.textColor }]} numberOfLines={2}>
                        {translatedDescription}
                      </Text>

                      {/* Aperçu des couleurs */}
                      <View style={styles.colorPreview}>
                        <View style={styles.colorRow}>
                          <Text style={[styles.colorLabel, { color: currentTheme.textColor }]}>{t('ticketModelSelector.vipLabel')}</Text>
                          <View style={styles.colorDots}>
                            <View style={[styles.colorDot, { backgroundColor: model.colors.vip.primary }]} />
                            <View style={[styles.colorDot, { backgroundColor: model.colors.vip.accent }]} />
                          </View>
                        </View>
                        <View style={styles.colorRow}>
                          <Text style={[styles.colorLabel, { color: currentTheme.textColor }]}>{t('ticketModelSelector.standardLabel')}</Text>
                          <View style={styles.colorDots}>
                            <View style={[styles.colorDot, { backgroundColor: model.colors.standard.primary }]} />
                            <View style={[styles.colorDot, { backgroundColor: model.colors.standard.accent }]} />
                          </View>
                        </View>
                      </View>

                      {/* Features */}
                      <View style={styles.features}>
                        {model.features.slice(0, 2).map((feature, idx) => (
                          <View key={idx} style={styles.featureItem}>
                            <Icon name="check-circle" type="material" size={12} color={currentTheme.BootstrapColors.success} />
                            <Text style={[styles.featureText, { color: currentTheme.textColor }]} numberOfLines={1}>
                              {t('ticket.models.' + model.id + '.features.' + idx)}
                            </Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </TouchableOpacity>
                </Animated.View>
              );
            })}
          </ScrollView>

          {/* Footer avec boutons */}
          <View style={[styles.footer, { backgroundColor: currentTheme.cardBackground }]}>
            <TouchableOpacity
              style={[styles.cancelButton, { borderColor: currentTheme.BootstrapColors.secondary }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelButtonText, { color: currentTheme.BootstrapColors.secondary }]}>
                {t('ticketModelSelector.cancelButton')}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.confirmButton, { backgroundColor: currentTheme.BootstrapColors.primary }]}
              onPress={handleConfirm}
            >
              <Icon name="check" type="material" size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.confirmButtonText}>{t('ticketModelSelector.confirmButton')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    height: '85%',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
  },
  closeButton: {
    padding: 5,
  },
  scrollView: {
    flex: 1,
  },
  gridContainer: {
    padding: 15,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  modelCardWrapper: {
    width: (width - 45) / 2,
    marginBottom: 15,
  },
  modelCard: {
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  selectedBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },
  thumbnailContainer: {
    height: 130,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  modelInfo: {
    padding: 12,
  },
  modelName: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  modelDescription: {
    fontSize: 12,
    opacity: 0.7,
    marginBottom: 10,
    lineHeight: 16,
  },
  colorPreview: {
    marginBottom: 10,
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  colorLabel: {
    fontSize: 10,
    fontWeight: '600',
    width: 60,
  },
  colorDots: {
    flexDirection: 'row',
    gap: 6,
  },
  colorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  features: {
    gap: 4,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  featureText: {
    fontSize: 10,
    opacity: 0.8,
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});

export default TicketModelSelector;