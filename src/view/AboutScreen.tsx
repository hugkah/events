import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { BootstrapColors } from '../constant/couleur';

const AboutScreen = () => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>À propos de l'application</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.appName}>EventApp</Text>
        <Text style={styles.version}>Version 1.0.0</Text>
        <Text style={styles.description}>
          EventApp est une application qui vous aide à trouver et à créer des événements.
        </Text>
        <Text style={styles.copyright}>© 2024 EventApp. Tous droits réservés.</Text>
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
