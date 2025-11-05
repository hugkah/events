import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { BootstrapColors } from '../constant/couleur';

const faqs = [
  {
    question: 'Comment puis-je créer un événement ?',
    answer: 'Pour créer un événement, allez dans l\'onglet "Créer un événement" et remplissez le formulaire.',
  },
  {
    question: 'Comment puis-je voir mes événements ?',
    answer: 'Vous pouvez voir vos événements dans l\'onglet "Mes événements".',
  },
  {
    question: 'Comment puis-je modifier mon profil ?',
    answer: 'Vous pouvez modifier votre profil dans le menu latéral, en cliquant sur "Profil".',
  },
];

const HelpCenterScreen = () => {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Centre d\'aide</Text>
      </View>
      <ScrollView style={styles.content}>
        {faqs.map((faq, index) => (
          <View key={index} style={styles.faqItem}>
            <Text style={styles.question}>{faq.question}</Text>
            <Text style={styles.answer}>{faq.answer}</Text>
          </View>
        ))}
      </ScrollView>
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
  faqItem: {
    marginBottom: 20,
  },
  question: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5,
  },
  answer: {
    fontSize: 14,
  },
});

export default HelpCenterScreen;
