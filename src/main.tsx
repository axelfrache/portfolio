import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';

// No StrictMode: the 3D scenes are driven imperatively (rAF + observers set up once).
createRoot(document.getElementById('root')!).render(<App />);
