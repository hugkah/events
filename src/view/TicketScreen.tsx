import { RouteProp } from '@react-navigation/native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Dimensions, ScrollView, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

// 1. Import de la logique des modèles
import { getTicketModel, TicketModel, TicketModelType } from './ticketModels';

// 2. Import des Composants de Tickets Spécifiques
import MinimalTicket from './/tickets/MinimalTicket';
import ClassicTicket from './ClassicTicket'; // Add this import
import { parseLocalizedDate } from './ticketModels';
import CorporateTicket from './tickets/CorporateTicket';
import ElegantTicket from './tickets/ElegantTicket';
import ModernTicket from './tickets/ModernTicket';
import NeonTicket from './tickets/NeonTicket';
import VintageTicket from './tickets/VintageTicket';
import GradientTicket from './tickets/GradientTicket';

// --- TYPES ---

type TicketScreenRouteProp = RouteProp<{
  TicketDetails: {
    name: string;
    photo: string;
    ticketType: string;
    event: string;
    date: string;
    time: string; // <-- Ajout de 'time'
    location: string;
    ticketId: string;
    ticketModelId?: TicketModelType;
  };
}, 'TicketDetails'>;

type Props = {
  route: TicketScreenRouteProp;
};

// Interface pour le Layout Standard (fallback)
interface StandardLayoutProps {
  data: {
    name: string;
    photo: string;
    ticketType: string;
    event: string;
    date: string;
    location: string;
    ticketId: string;
  };
  model: TicketModel;
  isVIP: boolean;
}

const { width } = Dimensions.get('window');
const CARD_WIDTH = width * 0.85;

// --- LAYOUT STANDARD (Pour Classic & Gradient) ---
// Ce composant est utilisé si aucun composant spécifique n'est défini pour un ID
const StandardLayout: React.FC<StandardLayoutProps> = ({ data, model, isVIP }) => {
  const { t, i18n } = useTranslation();
  const colors = isVIP ? model.colors.vip : model.colors.standard;
  const hasRounded = model.features.includes('Bordures arrondies');
  
  const parsedDate = parseLocalizedDate(data.date, i18n.language);
  let formattedDateRobust: string;

  if (parsedDate) {
    if (i18n.language.startsWith('en')) { // For English, format as YYYY/MM/DD
      formattedDateRobust = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(parsedDate);
      formattedDateRobust = formattedDateRobust.replace(/-/g, '/'); // Replace hyphens with slashes
    } else { // Default to French format (DD/MM/YYYY)
      formattedDateRobust = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(parsedDate);
    }
  } else {
    formattedDateRobust = t('ticket.unknownDate');
  }

  return (
    <View style={[styles.stdContainer, { 
      borderRadius: hasRounded ? 20 : 0, 
      borderColor: colors.secondary 
    }]}>
      <LinearGradient
        colors={colors.gradient as any}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
        style={styles.stdHeader}
      >
        <Text style={[styles.stdTitle, { color: colors.text }]}>{data.event}</Text>
        <View style={styles.stdBadge}>
          <Text style={[styles.stdBadgeText, { color: colors.accent }]}>
            {data.ticketType === 'VIP' ? t('ticket.type.vip') : t('ticket.type.standard')}
          </Text>
        </View>
      </LinearGradient>

      <View style={styles.stdBody}>
        <View style={styles.stdLeft}>
          <Image source={{ uri: data.photo }} style={[styles.stdPhoto, { borderColor: colors.primary }]} />
          <Text style={[styles.stdName, { color: colors.primary }]}>{data.name}</Text>
        </View>
        
        <View style={[styles.stdSeparator, { backgroundColor: colors.secondary }]} />
        
        <View style={styles.stdRight}>
          <Text style={[styles.stdLabel, { color: colors.secondary }]}>{t('ticket.standardLayout.dateLabel')}</Text>
          <Text style={[styles.stdValue, { color: colors.primary }]}>{formattedDateRobust}</Text>
          
          <Text style={[styles.stdLabel, { color: colors.secondary }]}>{t('ticket.standardLayout.locationLabel')}</Text>
          <Text style={[styles.stdValue, { color: colors.primary }]} numberOfLines={1}>{data.location}</Text>
          
          <View style={styles.stdQr}>
            <QRCode value={data.ticketId} size={50} color={colors.primary} />
          </View>
        </View>
      </View>
      
      <LinearGradient
        colors={colors.gradient as any}
        style={{ height: 8 }}
      />
    </View>
  );
};

// --- COMPOSANT PRINCIPAL ---

const TicketScreen = ({ route }: Props) => {
  const { t } = useTranslation();
  // Récupération des paramètres de navigation
  const { name, photo, ticketType, event, date, time, location, ticketId, ticketModelId } = route.params;

  // Récupération du modèle de données (Classic par défaut)
  const model = getTicketModel(ticketModelId || 'classic');
  const isVIP = ticketType === 'VIP';

  // Sécurité si le modèle n'existe pas
  if (!model) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color="#000" />
      </SafeAreaView>
    );
  }

  // Préparation des données pour les composants
  const ticketData = {
    name,
    photo,
    ticketType,
    event,
    date,
    time, // <-- Ajout de 'time'
    location,
    ticketId,
  };

  // --- LOGIQUE DE SÉLECTION DU COMPOSANT ---
  const renderTicket = () => {
    switch (model.id) {
      // 1. Modèles Sophistiqués (Fichiers externes)
      case 'corporate':
        return <CorporateTicket {...ticketData} />;
      
      case 'elegant':
        return <ElegantTicket {...ticketData} />;

      case 'minimal':
        return <MinimalTicket {...ticketData} />;
      
      case 'modern':
        return <ModernTicket {...ticketData} />;
      
      case 'neon':
        return <NeonTicket {...ticketData} />;
      
      case 'vintage':
        return <VintageTicket {...ticketData} />;
      
      case 'classic':
        return <ClassicTicket {...ticketData} />;
      
      case 'gradient':
        return <GradientTicket {...ticketData} />;

      default:
        return <StandardLayout data={ticketData} model={model} isVIP={isVIP} />;
    }
  };

  // Couleur de fond de l'écran (derrière le ticket) selon le modèle
  const getScreenBackground = () => {
    switch (model.id) {
      case 'neon': return ['#050505', '#1a1a1a'];
      case 'vintage': return ['#3E2723', '#5D4037'];
      case 'elegant': return ['#1A1A1A', '#000000'];
      case 'minimal': return ['#E0E0E0', '#F5F5F5'];
      default: return ['#F0F4F8', '#D9E2EC']; // Bleu gris clair par défaut
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={getScreenBackground() as any}
        style={styles.background}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={[
            styles.screenTitle, 
            { color: ['neon', 'elegant', 'vintage'].includes(model.id) ? '#FFF' : '#333' }
          ]}>
            {t(model.name).toUpperCase()}
          </Text>

          {/* Rendu du Ticket Choisi */}
          <View style={styles.ticketWrapper}>
            {renderTicket()}
          </View>

          <Text style={[
            styles.instruction, 
            { color: ['neon', 'elegant', 'vintage'].includes(model.id) ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.4)' }
          ]}>
            {t('ticket.instruction')}
          </Text>
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
  );
};

// --- STYLES GLOBAUX & STANDARD ---
const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  background: { flex: 1 },
  scrollContent: { 
    alignItems: 'center', 
    paddingVertical: 40, 
    paddingHorizontal: 20,
    minHeight: '100%'
  },
  screenTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 30,
    opacity: 0.8
  },
  ticketWrapper: {
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 15,
  },
  instruction: {
    marginTop: 40,
    fontSize: 12,
    fontWeight: '500'
  },

  // Styles pour StandardLayout (Fallback)
  stdContainer: {
    width: CARD_WIDTH,
    backgroundColor: '#FFF',
    overflow: 'hidden',
    borderWidth: 1,
  },
  stdHeader: {
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stdTitle: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  stdBadge: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  stdBadgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  stdBody: {
    flexDirection: 'row',
    padding: 20,
  },
  stdLeft: {
    alignItems: 'center',
    width: 80,
  },
  stdPhoto: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 2,
    marginBottom: 8,
  },
  stdName: {
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  stdSeparator: {
    width: 1,
    height: '100%',
    marginHorizontal: 15,
    opacity: 0.2,
  },
  stdRight: {
    flex: 1,
    justifyContent: 'space-between',
  },
  stdLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  stdValue: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  stdQr: {
    alignItems: 'flex-end',
    marginTop: 5,
  }
});

export default TicketScreen;