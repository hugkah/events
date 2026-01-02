import React, { useContext } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BootstrapColors } from '../constant/couleur';
import { darkTheme, lightTheme } from '../constant/theme';
import { ThemeContext } from '../context/ThemeContext';

import { useTranslation } from 'react-i18next'; // Import useTranslation

const faqs = [
  {
    question: 'helpCenter.faq.q1',
    answer: 'helpCenter.faq.a1',
  },
  {
    question: 'helpCenter.faq.q2',
    answer: 'helpCenter.faq.a2',
  },
  {
    question: 'helpCenter.faq.q3',
    answer: 'helpCenter.faq.a3',
  },
];

const HelpCenterScreen = () => {
  const { theme } = useContext(ThemeContext);
  const currentTheme = theme === 'light' ? lightTheme : darkTheme;
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: currentTheme.backgroundColor }]} edges={['right', 'bottom', 'left']}>
      <StatusBar backgroundColor={currentTheme.headerColor} barStyle={theme === 'light' ? 'dark-content' : 'light-content'} />
      <View style={[styles.header, { backgroundColor: currentTheme.headerColor, paddingTop: insets.top }]}>
        <Text style={[styles.headerTitle, { color: currentTheme.headerTextColor }]}>{t('helpCenter.headerTitle')}</Text>
      </View>
      <ScrollView style={styles.content}>
        {faqs.map((faq, index) => (
          <View key={index} style={styles.faqItem}>
            <Text style={[styles.question, { color: currentTheme.textColor }]}>{t(faq.question)}</Text>
            <Text style={[styles.answer, { color: currentTheme.textColor }]}>{t(faq.answer)}</Text>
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
