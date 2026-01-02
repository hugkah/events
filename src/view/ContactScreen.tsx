import React, { useContext } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@rneui/base';
import { ThemeContext } from '../context/ThemeContext';
import { lightTheme, darkTheme } from '../constant/theme';
import { useTranslation } from 'react-i18next'; // Added useTranslation

const ContactScreen = ({ navigation }: any) => {
  const { t } = useTranslation(); // Added useTranslation
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const styles = getStyles(currentTheme);

  return (
    <>
      <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
        <View style={[styles.header, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]}>
          <TouchableOpacity style={styles.backButton} onPress={() => { navigation.goBack(); navigation.openDrawer(); }}>
            <Icon name="arrow-left" type="material-community" color={currentTheme.headerTextColor} size={24} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{t('contact.headerTitle')}</Text> {/* Using translation */}
          <View style={styles.headerPlaceholder} />
        </View>
        <View style={styles.content}>
          <Text style={{ color: currentTheme.textColor }}>{t('contact.emailMessage')}</Text> {/* Using translation */}
        </View>
      </SafeAreaView>
    </>
  );
};

const getStyles = (currentTheme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: currentTheme.backgroundColor,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 25, // Changed from paddingVertical to paddingBottom
    backgroundColor: currentTheme.headerColor,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backButton: {
    padding: 8,
    borderRadius: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: currentTheme.headerTextColor,
  },
  headerPlaceholder: {
    width: 40,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: currentTheme.textColor,
  },
  text: {
    fontSize: 16,
    color: currentTheme.textColor,
  },
});

export default ContactScreen;