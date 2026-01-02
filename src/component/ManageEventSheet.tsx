import React, { useContext } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import ActionSheet, { ActionSheetRef, registerSheet, SheetManager } from 'react-native-actions-sheet';
import { Icon } from '@rneui/base';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { ThemeContext } from '../context/ThemeContext';
import { darkTheme, lightTheme } from '../constant/theme';
import { BootstrapColors } from '../constant/couleur';

interface ManageEventSheetProps {
  sheetId: string;
  payload: {
    eventId: string;
    navigation: any;
  };
}

const ManageEventSheet = (props: ManageEventSheetProps) => {
  const { eventId, navigation } = props.payload;
  const { t } = useTranslation();
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;


  const styles = getStyles(currentTheme);

  const handleNavigate = (screen: string) => {
    SheetManager.hide(props.sheetId);
    navigation.navigate(screen, { eventId });
  };

  return (
    <ActionSheet id={props.sheetId} containerStyle={styles.container}>
      <View style={styles.content}>
        <TouchableOpacity style={styles.button} onPress={() => handleNavigate('ScannerMenu')}>
          <Icon name="qr-code-scanner" type="material" size={24} color={currentTheme.textColor} />
          <Text style={styles.buttonText}>{t('myEvents.scanner')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={() => handleNavigate('EventForm')}>
          <Icon name="pencil" type="material-community" size={24} color={currentTheme.textColor} />
          <Text style={styles.buttonText}>{t('myEvents.edit')}</Text>
        </TouchableOpacity>
      </View>
    </ActionSheet>
  );
};

const getStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      backgroundColor: theme.background,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
    },
    content: {
      padding: 20,
    },
    button: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 15,
    },
    buttonText: {
      fontSize: 18,
      marginLeft: 15,
      color: theme.textColor,
    },
  });

registerSheet('manageEventSheet', ManageEventSheet);

export default ManageEventSheet;
