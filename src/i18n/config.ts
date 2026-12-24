import i18n from 'i18next';
import {initReactI18next} from 'react-i18next';
import {FALLBACK_LANGUAGE, resources} from './languages';
import {deviceLanguage} from './locale';

console.debug('Detected locale', deviceLanguage);

void i18n.use(initReactI18next).init({
  lng: deviceLanguage,
  // Devices in a language without translations get English instead of the raw keys.
  fallbackLng: FALLBACK_LANGUAGE,
  interpolation: {
    escapeValue: false, // not needed for react as it escapes by default
  },
  resources,
});
