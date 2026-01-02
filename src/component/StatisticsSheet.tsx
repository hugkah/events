import React, { useContext, useEffect, useRef } from 'react';
import {
  Animated,
  Dimensions,
  StyleSheet,
  View
} from 'react-native';
import ActionSheet, {
  ActionSheetRef,
  registerSheet,
  SheetManager,
  SheetProps
} from 'react-native-actions-sheet';
import { BootstrapColors } from '../constant/couleur';
import { ThemeContext } from '../context/ThemeContext';
import EventStatisticsScreen from '../view/EventStatisticsScreen';

interface DropdownItem {
  label: string;
  value: string;
}

interface Filters {
  category: string;
  datePreset: string | null; // 'today', 'this_weekend', 'next_weekend'
  startDate: string;
  endDate: string;
  location: string | null;
  priceRange: { min: number; max: number };
}

interface StatisticsSheetProps extends SheetProps<'statisticsSheet'> {}

const { height } = Dimensions.get('window');

function StatisticsSheet(props: StatisticsSheetProps) {
  const eventId = props.payload?.eventId;
  const onCloseCallback = props.payload?.onCloseCallback;
  const { theme } = useContext(ThemeContext);
  const isDarkMode = theme === BootstrapColors.black;
  const actionSheetRef = useRef<ActionSheetRef>(null);

  // Animation pour le backdrop
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const [isReadyToClose, setIsReadyToClose] = React.useState(false); // Ajout de l'état

  useEffect(() => {
    // Animer l'entrée du backdrop
    Animated.timing(backdropOpacity, {
      toValue: 0.5,
      duration: 300,
      useNativeDriver: true,
    }).start(() => { // Modifier pour utiliser le callback de complétion
      setIsReadyToClose(true); // Activer la fermeture après l'animation
    });
  }, []);

  const handleClose = async () => {
    // Animer la sortie
    setIsReadyToClose(false); // Désactiver avant l'animation de sortie
    Animated.timing(backdropOpacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(async () => {
      await SheetManager.hide(props.sheetId);
      
      // Appeler le callback si fourni
      if (onCloseCallback) {
        onCloseCallback();
      }
    });
  };

  const handleBackdropPress = () => {
    // Fermer le sheet quand on clique sur le backdrop, seulement si isReadyToClose est vrai
    if (isReadyToClose) { 
      handleClose();
    }
  };


  // Définir la hauteur à 70%
  const sheetHeight = height * 0.70;

  const containerBackground = isDarkMode 
    ? BootstrapColors.black
    : BootstrapColors.light;

  const indicatorColor = isDarkMode 
    ? BootstrapColors.light 
    : BootstrapColors.secondary;

  return (
    <ActionSheet
      id={props.sheetId}
      ref={actionSheetRef}
      containerStyle={[
        styles.container,
        {
          backgroundColor: containerBackground,
          height: sheetHeight, // Ajusté à 70%
        }
      ]}
      indicatorStyle={{
        backgroundColor: indicatorColor,
        width: 40,
        height: 4,
      }}
      // Re-enable swipe-to-close and backdrop close so the sheet can be dismissed by the user
      gestureEnabled={true}
      closable={true}
      springOffset={50}
      elevation={50}

    >
      <View style={[styles.content, { flex: 1 }]}>
        <EventStatisticsScreen 
          eventId={String(eventId) || 'event-001'}
          onClose={handleClose}
          showCloseButton={false}
        />
      </View>
    </ActionSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    paddingTop: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 20,
    // Pas de hauteur fixe ici, elle sera contrôlée par snapPoints
  },
  content: {
    flex: 1,
  },
});

// Déclaration TypeScript pour le sheet
declare module 'react-native-actions-sheet' {
  interface Sheets {
    statisticsSheet: {
      payload: {
        eventId: string;
        eventName?: string;
        onCloseCallback?: () => void;
      };
    };
    mysheet: { // Ajout de la définition pour 'mysheet'
      payload: {
        initialFilters: Partial<Filters>;
        onApply: (filters: Partial<Filters>) => void;
        availableCities?: DropdownItem[];
      };
    };
    manageEventSheet: { // Ajout de la définition pour 'manageEventSheet'
      payload: {
        eventId: string;
        navigation: any; // La navigation est passée ici
      };
    };
  }
}

// Enregistrer le sheet
registerSheet("statisticsSheet", StatisticsSheet);

export default StatisticsSheet;

// Fonctions utilitaires pour ouvrir/fermer le sheet
export const showStatisticsSheet = async (
  eventId: string, 
  options?: {
    eventName?: string;
    onCloseCallback?: () => void;
  }
) => {
  const sheetHeight = Dimensions.get('window').height * 0.70;
  
  return await SheetManager.show('statisticsSheet', {
    payload: {
      eventId,
      eventName: options?.eventName,
      onCloseCallback: options?.onCloseCallback,
    },
  });
};

export const hideStatisticsSheet = async () => {
  return await SheetManager.hide('statisticsSheet');
};
