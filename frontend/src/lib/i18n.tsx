import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { translations, type Language, type TranslationTree } from './translations';

const STORAGE_KEY = 'cb-lang';

function readStoredLanguage(): Language | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'en' || value === 'bn' ? value : null;
  } catch {
    return null;
  }
}

function detectInitialLanguage(): Language {
  if (typeof window === 'undefined') {
    return 'en';
  }
  return readStoredLanguage() ?? 'en';
}

export function applyLanguageToDocument(lang: Language) {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.lang = lang;
}

interface LanguageContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: TranslationTree;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: PropsWithChildren) {
  const [lang, setLangState] = useState<Language>(() => {
    const initial = detectInitialLanguage();
    applyLanguageToDocument(initial);
    return initial;
  });

  useEffect(() => {
    applyLanguageToDocument(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted contexts.
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((current) => (current === 'en' ? 'bn' : 'en'));
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t: translations[lang] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => {},
      toggleLang: () => {},
      t: translations.en,
    };
  }
  return ctx;
}

export function formatTemplate(template: string, vars: Record<string, string | number>): string {
  return Object.entries(vars).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
    template,
  );
}
