import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as RNLocalize from 'react-native-localize';
import AsyncStorage from '@react-native-async-storage/async-storage';

import en from './locales/en.json';
import fr from './locales/fr.json';

const resources = {
  en: {
    translation: en,
  },
  fr: {
    translation: fr,
  },
};

const languageDetector = {
  type: 'languageDetector' as const,
  async: true,
  detect: async (callback: (lang: string) => void) => {
    const savedLanguage = await AsyncStorage.getItem('user-language');
    if (savedLanguage) {
      callback(savedLanguage);
      return;
    }

    const locales = RNLocalize.getLocales();
    const firstLocale = locales[0];
    if (firstLocale) {
      callback(firstLocale.languageCode);
      return;
    }

    callback('en');
  },
  init: () => {},
  cacheUserLanguage: () => {},
};

i18n
  .use(languageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false,
      format: (value, format, lng) => {
        if (value instanceof Date) {
          const options: Intl.DateTimeFormatOptions = {};
          if (format === 'datetime' || format === 'longdatetime') {
            options.year = 'numeric';
            options.month = 'long';
            options.day = 'numeric';
            options.hour = 'numeric';
            options.minute = 'numeric';
          } else if (format === 'date' || format === 'longdate') {
            options.year = 'numeric';
            options.month = 'long';
            options.day = 'numeric';
          } else if (format === 'shortdate') {
            options.year = 'numeric';
            options.month = 'short';
            options.day = 'numeric';
          } else if (format === 'time') {
            options.hour = 'numeric';
            options.minute = 'numeric';
          }
          return new Intl.DateTimeFormat(lng, options).format(value);
        }
        return value;
      },
    },
    compatibilityJSON: 'v4',
  });

export default i18n;
