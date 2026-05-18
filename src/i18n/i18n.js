// src/i18n/i18n.js
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { resources } from './translations';


i18n.use(initReactI18next).init({
  resources,
  lng: localStorage.getItem('app-storage')
    ? JSON.parse(localStorage.getItem('app-storage'))?.state?.language || 'ar'
    : 'ar',
  fallbackLng: 'ar',
  interpolation: { escapeValue: false },
});

export default i18n;
