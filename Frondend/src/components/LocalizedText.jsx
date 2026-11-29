import { useLanguage } from '../context/LanguageContext.jsx';

// React text rendering only: form values and stored records remain untouched.
export default function LocalizedText({ value, translations, field }) {
  const { t, language } = useLanguage();
  const variant = language !== 'fr' && translations?.[language]?.[field];
  if (typeof variant === 'string' && variant.trim()) return variant;
  return typeof value === 'string' ? t(value) : value;
}
