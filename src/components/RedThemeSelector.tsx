import React from 'react';
import { useRedTheme } from '../context/RedThemeContext';
import { Sun, Moon } from 'lucide-react';

export const RedThemeSelector: React.FC = () => {
  const { isDarkMode, toggleDarkMode } = useRedTheme();

  return (
    <button
      type="button"
      onClick={toggleDarkMode}
      title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`p-2 rounded-xl transition cursor-pointer ${
        isDarkMode
          ? 'text-slate-400 hover:text-white hover:bg-slate-800'
          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
      }`}
      aria-label="Toggle dark/light theme"
    >
      {isDarkMode ? (
        <Sun className="w-4 h-4 text-amber-400 hover:text-amber-300 transition-transform hover:rotate-45" />
      ) : (
        <Moon className="w-4 h-4 text-slate-600 hover:text-indigo-600 transition-transform" />
      )}
    </button>
  );
};
