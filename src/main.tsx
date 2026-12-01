import { createRoot } from 'react-dom/client';
import './index.css';
import Portfolio from './Portfolio.tsx';

// No StrictMode: the 3D scenes are driven imperatively (rAF + observers set up once).
createRoot(document.getElementById('root')!).render(<Portfolio />);
