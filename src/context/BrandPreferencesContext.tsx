import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type BrandTheme = 'light' | 'dark';
export type BrandLocale = 'ar' | 'en';

interface BrandPreferencesContextValue {
  theme: BrandTheme;
  locale: BrandLocale;
  dir: 'rtl' | 'ltr';
  setTheme: (theme: BrandTheme) => void;
  toggleTheme: () => void;
  setLocale: (locale: BrandLocale) => void;
  toggleLocale: () => void;
  isDark: boolean;
  isRTL: boolean;
}

const THEME_STORAGE_KEY = 'samranda-brand-theme';
const LOCALE_STORAGE_KEY = 'samranda-brand-locale';

const BrandPreferencesContext = createContext<BrandPreferencesContextValue | null>(null);

function readInitialTheme(): BrandTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors in restricted iframes.
  }
  return 'light';
}

function readInitialLocale(): BrandLocale {
  if (typeof window === 'undefined') return 'ar';
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors in restricted iframes.
  }
  return 'ar';
}

export function BrandPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<BrandTheme>(readInitialTheme);
  const [locale, setLocale] = useState<BrandLocale>(readInitialLocale);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors.
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    const dir = locale === 'ar' ? 'rtl' : 'ltr';
    root.setAttribute('dir', dir);
    root.setAttribute('lang', locale);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Ignore storage access errors.
    }
  }, [locale]);

  const value = useMemo<BrandPreferencesContextValue>(
    () => ({
      theme,
      locale,
      dir: locale === 'ar' ? 'rtl' : 'ltr',
      setTheme,
      toggleTheme: () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light')),
      setLocale,
      toggleLocale: () => setLocale((prev) => (prev === 'ar' ? 'en' : 'ar')),
      isDark: theme === 'dark',
      isRTL: locale === 'ar',
    }),
    [theme, locale]
  );

  return (
    <BrandPreferencesContext.Provider value={value}>
      {children}
    </BrandPreferencesContext.Provider>
  );
}

export function useBrandPreferences(): BrandPreferencesContextValue {
  const context = useContext(BrandPreferencesContext);
  if (!context) {
    throw new Error('useBrandPreferences must be used within BrandPreferencesProvider');
  }
  return context;
}
