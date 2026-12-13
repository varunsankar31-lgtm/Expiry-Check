import { Suspense, lazy, useEffect } from 'react';
import { WifiOff } from 'lucide-react';
import AmbientAura from './components/AmbientAura';
import { AppProvider, useNavigation, usePreferences } from './context/AppContext';
import { useOnlineStatus } from './hooks/usePWA';
import ModuleBoundary from './modules/ModuleBoundary';
import { prefetchCoreModules, SCREEN_MODULES } from './modules/registry';
import type { ThemeMode } from './types';

const LazyDisclaimerModal = lazy(() => import('./components/DisclaimerModal'));

function AppShell() {
  const isOnline = useOnlineStatus();
  const { theme, motionLevel, soundEnabled } = usePreferences();
  const { screen, showDisclaimerReview, goHome, closeDisclaimerReview } = useNavigation();

  // Quietly prefetch lazy feature modules during Splash so tapping any orb is instant
  useEffect(() => {
    const timer = window.setTimeout(prefetchCoreModules, 300);
    return () => window.clearTimeout(timer);
  }, []);

  const isDarkAlwaysScreen =
    screen === 'splash' ||
    screen === 'disclaimer' ||
    screen === 'scanner' ||
    screen === 'exited';

  const auraDensity =
    screen === 'splash' ? 'luxury' : screen === 'home' ? 'home' : 'standard';

  const effectiveAuraTheme: ThemeMode = isDarkAlwaysScreen ? 'dark' : theme;
  const ActiveModule = SCREEN_MODULES[screen];

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${
        isDarkAlwaysScreen
          ? 'bg-[#0A0A0A] text-white'
          : 'bg-[var(--bg)] text-[var(--txt)]'
      }`}
    >
      {/* Persistent GPU ambient layer (stays mounted across all screens) */}
      <AmbientAura
        variant="emerald"
        density={auraDensity}
        motionLevel={motionLevel}
        theme={effectiveAuraTheme}
      />

      {/* Single active screen module — no AnimatePresence over lazy wrappers (zero screen stacking/lag) */}
      <ModuleBoundary moduleKey={screen} onResetToHome={goHome}>
        <Suspense fallback={null}>
          <ActiveModule key={screen} />
        </Suspense>
      </ModuleBoundary>

      {/* Disclaimer Review Modal (opened from Settings → Disclaimer) */}
      {showDisclaimerReview && (
        <Suspense fallback={null}>
          <LazyDisclaimerModal
            soundEnabled={soundEnabled}
            motionLevel={motionLevel}
            reviewMode
            onAgree={closeDisclaimerReview}
            onExit={closeDisclaimerReview}
          />
        </Suspense>
      )}

      {/* Subtle Offline Connectivity Indicator when browsing offline */}
      {!isOnline &&
        screen !== 'splash' &&
        screen !== 'disclaimer' &&
        screen !== 'scanner' && (
          <div
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-40 flex items-center gap-2 rounded-full bg-[#1a1506]/95 border border-yellow-400/45 px-3.5 py-1.5 text-[0.76rem] font-medium text-yellow-200 shadow-lg backdrop-blur-md whitespace-nowrap"
          >
            <WifiOff className="w-3.5 h-3.5 text-yellow-300 shrink-0" />
            <span>Offline · Library &amp; Q&amp;A available</span>
          </div>
        )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
