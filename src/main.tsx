import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import { isTauriDesktopRuntime } from './utils/tauriBridge';
import './index.css';

// Register Service Worker for offline caching & PWA auto-updates
if (typeof window !== 'undefined' && 'serviceWorker' in navigator && !isTauriDesktopRuntime()) {
  registerSW({
    immediate: true,
    onOfflineReady() {
      window.dispatchEvent(new CustomEvent('purahpad:offline-ready'));
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
