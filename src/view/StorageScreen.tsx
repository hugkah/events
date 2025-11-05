import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { BootstrapColors } from '../constant/couleur';

const StorageScreen = () => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Stockage</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.storageText}>Cache: 12.34 MB</Text>
        <Text style={styles.storageText}>Données: 56.78 MB</Text>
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
