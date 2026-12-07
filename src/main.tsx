import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { RedThemeProvider } from './context/RedThemeContext.tsx';
import { initGlobalTypographyInspector } from './utils/typographyVerifier';

// Initialize global typography inspection & verification utility
initGlobalTypographyInspector();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RedThemeProvider>
      <App />
    </RedThemeProvider>
  </StrictMode>,
);
