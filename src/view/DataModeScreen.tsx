import React, { useState } from 'react';
import { View, Text, StyleSheet, SafeAreaView, Switch } from 'react-native';
import { BootstrapColors } from '../constant/couleur';

const DataModeScreen = () => {
  const [isDataSaverEnabled, setIsDataSaverEnabled] = useState(false);

  const toggleDataSaver = (value: boolean) => {
    setIsDataSaverEnabled(value);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mode données</Text>
      </View>
      <View style={styles.content}>
        <View style={styles.settingItem}>
          <Text style={styles.settingText}>Économiseur de données</Text>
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
    padding: 20,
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
