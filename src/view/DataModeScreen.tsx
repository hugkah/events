import React, { useState, useContext } from 'react';
import { View, Text, StyleSheet, Switch, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

const DataModeScreen = () => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();

  const [isDataSaverEnabled, setIsDataSaverEnabled] = useState(false);

  const toggleDataSaver = (value: boolean) => {
    setIsDataSaverEnabled(value);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
      <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <View style={[styles.header, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]}>
        <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{t('dataMode.headerTitle')}</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.settingItem}>
          <Text style={[styles.settingText, { color: currentTheme.textColor }]}>{t('dataMode.dataSaver')}</Text>
          <Switch
            value={isDataSaverEnabled}
            onValueChange={toggleDataSaver}
            trackColor={{ false: '#767577', true: BootstrapColors.primary }}
          />
        </View>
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
    padding: 20,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  settingText: {
    fontSize: 16,
  },
});

export default DataModeScreen;
