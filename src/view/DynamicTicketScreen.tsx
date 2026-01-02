import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next'; // Import useTranslation
import ClassicTicket from './ClassicTicket';
import { TicketModelType } from './ticketModels';
import CorporateTicket from './tickets/CorporateTicket';
import ElegantTicket from './tickets/ElegantTicket';
import GradientTicket from './tickets/GradientTicket';
import MinimalTicket from './tickets/MinimalTicket';
import ModernTicket from './tickets/ModernTicket';
import NeonTicket from './tickets/NeonTicket';
import VintageTicket from './tickets/VintageTicket';

// Define interfaces for direct props
interface TicketData {
  id: string;
  categoryName: string;
  price: number;
}

interface EventData {
  title: string;
  start_date: string;
  location: string;
  image_url?: string; // image_url est maintenant optionnel
}

interface DynamicTicketScreenProps {
  modelId: TicketModelType;
  ticket: TicketData;
  event: EventData;
  qrCodeValue: string;
  userProfileImage: string | null; // Nouvelle prop pour l'image de profil
  enableModelSelection?: boolean;
  onSelectModel?: (modelId: TicketModelType) => void;
  initialModelId?: TicketModelType;
}

const DynamicTicketScreen = React.memo(function DynamicTicketScreen(props: DynamicTicketScreenProps) {
  const { i18n } = useTranslation();
  const {
    modelId,
    ticket,
    event,
    qrCodeValue,
    userProfileImage, // Destructuration de la prop userProfileImage
    enableModelSelection = false,
    onSelectModel,
    initialModelId,
  } = props;
  const [localCurrentModel, setLocalCurrentModel] = useState<TicketModelType>(initialModelId || modelId);

  // Utilise le modelId passé en prop si enableModelSelection est faux, sinon utilise l'état local
  const currentRenderModel = enableModelSelection ? localCurrentModel : modelId;

  const renderTicket = () => {
    let photoSource: { uri: string } | number;

    if (typeof userProfileImage === 'number') { // If it's a require'd image
      photoSource = userProfileImage;
    } else if (userProfileImage) { // If it's a URI string
      photoSource = { uri: userProfileImage };
    } else if (event.image_url) { // Fallback to event image URL
      photoSource = { uri: event.image_url };
    } else { // Final fallback to a placeholder URI
      photoSource = { uri: 'https://via.placeholder.com/150' };
    }

    console.log('event object in DynamicTicketScreen:', JSON.stringify(event, null, 2));
    const ticketProps = {
      name: ticket.categoryName,
      photo: photoSource, // Now correctly formatted
      ticketType: ticket.categoryName,
      event: event.title,
      date: event.start_date || '', // Pass ISO string directly
      time: event.start_date ? new Date(event.start_date).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' }) : '', // Extraire l'heure
      location: event.location,
      ticketId: ticket.id,
      qrCodeValue: qrCodeValue,
    };

    switch (currentRenderModel) {
      case 'classic':
        return <ClassicTicket {...ticketProps} />;
      case 'modern':
        return <ModernTicket {...ticketProps} />;
      case 'elegant':
        return <ElegantTicket {...ticketProps} />;
      case 'minimal':
        return <MinimalTicket {...ticketProps} />;
      case 'gradient':
        return <GradientTicket {...ticketProps} />;
      case 'neon':
        return <NeonTicket {...ticketProps} />;
      case 'vintage':
        return <VintageTicket {...ticketProps} />;
      case 'corporate':
        return <CorporateTicket {...ticketProps} />;
      default:
        return <ClassicTicket {...ticketProps} />;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {renderTicket()}
    </SafeAreaView>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
});

export default DynamicTicketScreen;