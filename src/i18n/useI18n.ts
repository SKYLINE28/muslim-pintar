import { useCallback } from 'react';
import { useAppStore, type AppLanguage } from '../store/appStore';
import { translations, type TranslationKey } from './translations';

export function formatTemplate(
  template: string,
  vars?: Record<string, string | number>,
): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = vars[key];
    return value !== undefined ? String(value) : match;
  });
}

export function useI18n(): {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
} {
  const language = useAppStore((s) => s.preferences.language);
  const setLanguage = useAppStore((s) => s.setLanguage);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => {
      const dict = translations[language] ?? translations.id;
      const value = dict[key] ?? translations.en[key] ?? key;
      return formatTemplate(value, vars);
    },
    [language],
  );

  return { language, setLanguage, t };
}
