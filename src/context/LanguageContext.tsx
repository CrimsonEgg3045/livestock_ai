import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { LanguageCode, LanguageOption, LANGUAGES, TRANSLATIONS } from '../data/translations';

export type TranslateVars = Record<string, string | number>;

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  languages: LanguageOption[];
  currentLanguageOption: LanguageOption;
  t: (keyOrText: string, vars?: TranslateVars) => string;
}

const VALID_CODES = new Set<string>(LANGUAGES.map((l) => l.code));

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function applyVars(template: string, vars?: TranslateVars): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_, k: string) =>
    vars[k] !== undefined ? String(vars[k]) : `{{${k}}}`
  );
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('liveStock_lang');
    return saved && VALID_CODES.has(saved) ? (saved as LanguageCode) : 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    const valid = VALID_CODES.has(lang) ? lang : 'en';
    setLanguageState(valid);
    localStorage.setItem('liveStock_lang', valid);
  }, []);

  const currentLanguageOption = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const t = useCallback(
    (keyOrText: string, vars?: TranslateVars): string => {
      const dict = TRANSLATIONS[language] || TRANSLATIONS.en;
      const raw =
        (dict && dict[keyOrText]) ||
        (TRANSLATIONS.en && TRANSLATIONS.en[keyOrText]) ||
        keyOrText;
      return applyVars(raw, vars);
    },
    [language]
  );

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        languages: LANGUAGES,
        currentLanguageOption,
        t,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
