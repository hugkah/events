import React, { useContext } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

const AboutScreen = () => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
      <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <View style={[styles.header, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]}>
        <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{t('about.headerTitle')}</Text>
      </View>
      <View style={styles.content}>
        <Text style={[styles.appName, { color: currentTheme.textColor }]}>{t('about.appName')}</Text>
        <Text style={[styles.version, { color: currentTheme.textColor }]}>{t('about.version', { version: '1.0.0' })}</Text>
        <Text style={[styles.description, { color: currentTheme.textColor }]}>
          {t('about.appDescription')}
        </Text>
        <Text style={[styles.copyright, { color: currentTheme.textColor }]}>{t('about.copyright', { year: '2024', appName: t('about.appName') })}</Text>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BootstrapColors.default,
  },
  header: {
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  version: {
    fontSize: 16,
    marginBottom: 20,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  copyright: {
    fontSize: 12,
    color: '#666',
  },
});

export default AboutScreen;
