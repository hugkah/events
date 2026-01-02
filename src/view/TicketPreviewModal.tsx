import { BlurView } from 'expo-blur';
import React, { useMemo, useState } from 'react';
import { Dimensions, Modal, StyleSheet, View } from 'react-native';
import DynamicTicketScreen from './DynamicTicketScreen';
import { TicketModel, TicketModelType } from './ticketModels';

interface TicketPreviewModalProps {
  visible: boolean;
  onClose: () => void;
  ticketModel: TicketModel | null;
  eventData: any;
  userProfileImage: string | null;
}

import { useTranslation } from 'react-i18next';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const TicketPreviewModal: React.FC<TicketPreviewModalProps> = ({
  visible,
  onClose,
  ticketModel,
  eventData,
  userProfileImage,
}) => {
  const { t } = useTranslation();
  const [currentPreviewModelId, setCurrentPreviewModelId] = useState<TicketModelType | null>(
    ticketModel?.id || null
  );

  // Données de ticket simulées pour la prévisualisation
  const mockTicketData = useMemo(() => ({
    id: 'preview123',
    categoryName: t('ticketPreviewModal.mock.categoryName'),
    price: 45.99,
    ...eventData,
  }), [eventData, t]);

  // Image de l'événement avec fallback
  const eventImage = useMemo(() => 
    eventData?.image_url || userProfileImage || undefined
  , [eventData, userProfileImage]);

  if (!ticketModel || !currentPreviewModelId) {
    console.warn(t('ticketPreviewModal.warn.nullModelId'), { ticketModel, currentPreviewModelId });
    return null;
  }

  const handleSelectPreviewModel = (modelId: TicketModelType) => {
    setCurrentPreviewModelId(modelId);
  };

  return (
    <Modal
      animationType="fade"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
      statusBarTranslucent={true}
    >
      <BlurView intensity={60} tint="dark" style={styles.absolute}>
        <View style={styles.centeredView}>
          <View style={styles.modalView}>
            
          
              <DynamicTicketScreen
                modelId={currentPreviewModelId}
                initialModelId={ticketModel.id}
                ticket={mockTicketData}
                event={{ ...eventData, image_url: eventImage }}
                qrCodeValue="PREVIEW_QR_CODE"
                userProfileImage={userProfileImage}
                enableModelSelection={true}
                onSelectModel={handleSelectPreviewModel}
                
              />
             
            

          </View>
        </View>
      </BlurView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  absolute: {
    ...StyleSheet.absoluteFillObject,
  },
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalView: {
    backgroundColor: 'transparent',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    width: SCREEN_WIDTH * 0.95,
    maxHeight: SCREEN_WIDTH * 1.2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a1a1a',
    flex: 1,
  },
  closeButton: {
    width: 36,
    height: 36,

    borderRadius: 18,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeIcon: {
    fontSize: 24,
    color: '#666',
    lineHeight: 24,
    paddingRight: -20,
  },
  ticketContainer: {
    width: '100%',
    marginVertical: 20,
    alignItems: 'center',
    transform: [{ scale: 0.85 }],
  },
  footer: {
    width: '100%',
    alignItems: 'center',
    marginTop: 10,
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  button: {
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 32,
    minWidth: 120,
    shadowColor: '#2196F3',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonClose: {
    backgroundColor: '#2196F3',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
    textAlign: 'center',
  },
});

export default TicketPreviewModal;