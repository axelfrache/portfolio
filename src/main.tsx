import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { I18nProvider } from './i18n/I18nProvider.tsx';

// No StrictMode: the 3D scenes are driven imperatively (rAF + observers set up once).
createRoot(document.getElementById('root')!).render(<I18nProvider><App /></I18nProvider>);
