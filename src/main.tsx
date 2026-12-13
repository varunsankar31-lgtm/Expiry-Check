import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register offline service worker cleanly in production without force-reloading mid-session
if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    try {
      registerSW({
        immediate: false,
        onRegisteredSW(_swUrl, registration) {
          // Check for updates quietly without interrupting an active scan
          if (registration) {
            void registration.update().catch(() => {});
          }
        },
      });
    } catch {
      // Ignore service worker registration errors in restricted iframes
    }
  } else {
    // Clean up any stale dev service worker from earlier builds so dev preview never force-reloads
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => {
        regs.forEach((reg) => {
          void reg.unregister().catch(() => {});
        });
      })
      .catch(() => {});
  }
}

createRoot(document.getElementById('root')!).render(<App />);
