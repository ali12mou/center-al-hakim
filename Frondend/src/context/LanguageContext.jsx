import { createContext, useContext, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { translateText } from '../../../Backend/data/languages.js';

const LanguageContext = createContext(null);
export function LanguageProvider({ children }) {
  const [language, updateLanguage] = useState(() => { try { const saved = localStorage.getItem('alhakim-language'); return ['fr', 'en', 'ar'].includes(saved) ? saved : 'fr'; } catch { return 'fr'; } });
  const setLanguage = next => {
    if (!['fr','en','ar'].includes(next)) return;
    try { localStorage.setItem('alhakim-language',next); } catch {}
    document.documentElement.lang=next;
    document.documentElement.dir=next==='ar'?'rtl':'ltr';
    updateLanguage(next);
  };
  const { pathname } = useLocation();
  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'; try { localStorage.setItem('alhakim-language', language); } catch {} }, [language, pathname]);
  return <LanguageContext.Provider value={{ language, setLanguage, t: value => translateText(value, language) }}>{children}</LanguageContext.Provider>;
}
export function useLanguage() { return useContext(LanguageContext); }
