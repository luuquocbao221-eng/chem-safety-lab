import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { UI_TRANSLATIONS } from './locales';

const savedLang = (() => {
  try {
    return localStorage.getItem('chem-lab-lang') || 'vi';
  } catch {
    return 'vi';
  }
})();

i18n.use(initReactI18next).init({
  resources: UI_TRANSLATIONS,
  lng: savedLang,
  fallbackLng: 'vi',
  interpolation: {
    escapeValue: false,
  },
});

export function setAppLanguage(lang: 'vi' | 'en' | 'zh') {
  i18n.changeLanguage(lang);
  try {
    localStorage.setItem('chem-lab-lang', lang);
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  } catch {
    // ignore storage restriction
  }
}

export default i18n;
