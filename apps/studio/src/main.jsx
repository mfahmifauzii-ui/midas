import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import './bleed-tokens.css';
import './bleed-shell.css';

// No StrictMode: the editor engine owns the DOM inside the shell and must start exactly once.
createRoot(document.getElementById('root')).render(<App />);

// Register offline Service Worker in production builds (never caches /api/, /mcp, /ws, /auth).
if (import.meta.env?.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    });
}
