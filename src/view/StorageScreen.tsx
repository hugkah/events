import React, { useContext } from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

const StorageScreen = () => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
      <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <View style={[styles.header, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]}>
        <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{t('storage.headerTitle')}</Text>
      </View>
      <View style={styles.content}>
        <Text style={[styles.storageText, { color: currentTheme.textColor }]}>{t('storage.cacheSize', { size: '12.34 MB' })}</Text>
        <Text style={[styles.storageText, { color: currentTheme.textColor }]}>{t('storage.dataSize', { size: '56.78 MB' })}</Text>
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
  storageText: {
    fontSize: 18,
    marginBottom: 10,
  },
});

export default StorageScreen;
