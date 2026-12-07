import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export interface ThemeConfig {
  id: string;
  name: string;
  isDark: boolean;
  headerBgClass: string;
  subnavBgClass: string;
  bgClass: string;
  breadcrumbBgClass: string;
  primaryColor: string;
  badgeClass: string;
  cardClass: string;
  textPrimary: string;
  textSecondary: string;
}

const THEMES: Record<string, ThemeConfig> = {
  dark: {
    id: 'dark',
    name: 'Groww Dark',
    isDark: true,
    headerBgClass: 'bg-[#0C111D] border-b border-slate-800 text-white',
    subnavBgClass: 'bg-[#0A0E1A] border-b border-slate-800/80 text-slate-200',
    bgClass: 'bg-[#0B0F19]',
    breadcrumbBgClass: 'bg-[#0C111D]/90 border-b border-slate-800/90 text-slate-200',
    primaryColor: 'emerald',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    cardClass: 'bg-[#0F172A] border border-slate-800 text-white shadow-xs rounded-2xl',
    textPrimary: 'text-white',
    textSecondary: 'text-slate-400',
  },
  light: {
    id: 'light',
    name: 'Groww Light',
    isDark: false,
    headerBgClass: 'bg-white border-b border-slate-200 text-slate-900',
    subnavBgClass: 'bg-slate-50/90 border-b border-slate-200 text-slate-700',
    bgClass: 'bg-[#F8FAFC]',
    breadcrumbBgClass: 'bg-white border-b border-slate-200 text-slate-700',
    primaryColor: 'emerald',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cardClass: 'bg-white border border-slate-200 shadow-xs rounded-2xl text-slate-900',
    textPrimary: 'text-slate-900',
    textSecondary: 'text-slate-600',
  },
};

interface RedThemeContextType {
  themeId: string;
  setThemeId: (id: string) => void;
  themeConfig: ThemeConfig;
  themeMode: 'dark' | 'light';
  setThemeMode: (mode: 'dark' | 'light') => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  themes: Record<string, ThemeConfig>;
}

const RedThemeContext = createContext<RedThemeContextType | undefined>(undefined);

export const RedThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('payroll_theme_mode');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return 'dark'; // Default to sleek Groww Dark
  });

  const setThemeMode = useCallback((mode: 'dark' | 'light') => {
    setThemeModeState(mode);
    try {
      localStorage.setItem('payroll_theme_mode', mode);
      if (mode === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch {}
  }, []);

  const toggleDarkMode = useCallback(() => {
    const nextMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(nextMode);
  }, [themeMode, setThemeMode]);

  useEffect(() => {
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [themeMode]);

  const themeConfig = THEMES[themeMode] || THEMES.dark;

  return (
    <RedThemeContext.Provider
      value={{
        themeId: themeMode,
        setThemeId: (id) => setThemeMode(id === 'light' ? 'light' : 'dark'),
        themeConfig,
        themeMode,
        setThemeMode,
        isDarkMode: themeMode === 'dark',
        toggleDarkMode,
        themes: THEMES,
      }}
    >
      {children}
    </RedThemeContext.Provider>
  );
};

export const useRedTheme = () => {
  const context = useContext(RedThemeContext);
  if (!context) {
    throw new Error('useRedTheme must be used within a RedThemeProvider');
  }
  return context;
};
