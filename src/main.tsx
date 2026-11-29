import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/manrope/latin-500.css';
import '@fontsource/manrope/latin-600.css';
import '@fontsource/manrope/latin-700.css';
import '@fontsource/manrope/latin-800.css';
import '@fontsource/manrope/cyrillic-500.css';
import '@fontsource/manrope/cyrillic-600.css';
import '@fontsource/manrope/cyrillic-700.css';
import '@fontsource/manrope/cyrillic-800.css';
import '@fontsource/manrope/cyrillic-ext-500.css';
import '@fontsource/manrope/cyrillic-ext-600.css';
import '@fontsource/manrope/cyrillic-ext-700.css';
import '@fontsource/manrope/cyrillic-ext-800.css';
import './styles/tokens.css';
import './styles/ijro-glass.css';
import './styles/app.css';
import { AppProvider } from './state.tsx';
import { App } from './App.tsx';

history.scrollRestoration = 'manual';
document.body.classList.add('ig-page', 'ig-ambient');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);
