export function currentLocale() {
  let language='fr';
  try { language=localStorage.getItem('alhakim-language') || 'fr'; } catch {}
  return language==='ar'?'ar-DJ':language==='en'?'en-GB':'fr-FR';
}
