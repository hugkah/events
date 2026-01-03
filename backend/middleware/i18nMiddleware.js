const i18n = require('../config/i18n');

const i18nMiddleware = (req, res, next) => {
    let lang = i18n.defaultLocale; // Start with default locale

    // 1. Check Accept-Language header
    if (req.headers['accept-language']) {
        const acceptLanguage = req.headers['accept-language'];
        const preferredLanguages = acceptLanguage.split(',').map(l => l.split(';')[0].trim());
        
        for (const preferred of preferredLanguages) {
            if (i18n.getLocales().includes(preferred)) {
                lang = preferred;
                break;
            }
            // Handle cases like 'en-US' and try to match 'en'
            const baseLang = preferred.split('-')[0];
            if (i18n.getLocales().includes(baseLang)) {
                lang = baseLang;
                break;
            }
        }
    }

    i18n.setLocale(req, lang); // Set the locale for the current request
    req.i18n = i18n; // Attach i18n to req
    next();
};

module.exports = i18nMiddleware;
