const i18n = require('i18n');
const path = require('path');

i18n.configure({
    locales: ['en', 'fr'], // Supported locales
    defaultLocale: 'en',
    directory: path.join(__dirname, '..', 'locales'), // Path to translation files
    objectNotation: true, // Allows for nested translation keys
    updateFiles: false, // Do not update translation files automatically
    syncFiles: true // Sync locale files before all other actions
});

module.exports = i18n;
