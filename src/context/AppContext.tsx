import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { useOnlineStatus } from '../hooks/usePWA';
import { fetchDailyQuota } from '../lib/api';
import {
  clearAllLibraryItems,
  deleteLibraryItem,
  getAllLibraryItems,
  renameLibraryItem,
} from '../lib/db';
import {
  playHeavyTransitionFeedback,
  setVibrationPreference,
} from '../lib/feedback';
import {
  DEFAULT_USERNAME,
  getCachedDailyQuota,
  getSavedAvatarImage,
  getSavedFontFamily,
  getSavedMotionLevel,
  getSavedSoundFeedback,
  getSavedTextSize,
  getSavedTheme,
  getSavedUsername,
  getSavedVibrationFeedback,
  hasAcceptedDisclaimer,
  mergeDailyQuota,
  resetLocalPreferences,
  saveAvatarImage,
  saveFontFamily,
  saveMotionLevel,
  saveSoundFeedback,
  saveTextSize,
  saveTheme,
  saveUsername,
  saveVibrationFeedback,
  setDisclaimerAccepted,
} from '../lib/preferences';
import type {
  DailyQuota,
  FontFamilyMode,
  LibraryItem,
  MotionLevel,
  NavigationDirection,
  ScreenId,
  TextSizeMode,
  ThemeMode,
} from '../types';

export interface PreferencesContextValue {
  username: string;
  avatarImage: string | null;
  theme: ThemeMode;
  textSize: TextSizeMode;
  fontFamily: FontFamilyMode;
  motionLevel: MotionLevel;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  setUsername: (name: string) => void;
  setAvatarImage: (dataUrl: string | null) => void;
  setTheme: (theme: ThemeMode) => void;
  setTextSize: (size: TextSizeMode) => void;
  setFontFamily: (font: FontFamilyMode) => void;
  setMotionLevel: (level: MotionLevel) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setVibrationEnabled: (enabled: boolean) => void;
}

export interface NavigationContextValue {
  screen: ScreenId;
  direction: NavigationDirection;
  showDisclaimerReview: boolean;
  navigate: (
    nextScreen: ScreenId,
    direction?: NavigationDirection,
    playSound?: boolean
  ) => void;
  goHome: () => void;
  completeSplash: () => void;
  agreeDisclaimer: () => void;
  exitDisclaimer: () => void;
  openDisclaimerReview: () => void;
  closeDisclaimerReview: () => void;
}

export interface DataContextValue {
  libraryItems: LibraryItem[];
  libraryLoading: boolean;
  quota: DailyQuota;
  updateQuota: (nextQuota: DailyQuota) => void;
  refreshLibrary: () => Promise<void>;
  renameItem: (id: string, nextName: string) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  clearAllData: () => Promise<void>;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);
const NavigationContext = createContext<NavigationContextValue | null>(null);
const DataContext = createContext<DataContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const isOnline = useOnlineStatus();

  // Preferences & local profile state
  const [username, setUsernameState] = useState<string>(() => getSavedUsername());
  const [avatarImage, setAvatarImageState] = useState<string | null>(() =>
    getSavedAvatarImage()
  );
  const [theme, setTheme] = useState<ThemeMode>(() => getSavedTheme());
  const [textSize, setTextSize] = useState<TextSizeMode>(() => getSavedTextSize());
  const [fontFamily, setFontFamily] = useState<FontFamilyMode>(() =>
    getSavedFontFamily()
  );
  const [motionLevel, setMotionLevel] = useState<MotionLevel>(() =>
    getSavedMotionLevel()
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    getSavedSoundFeedback()
  );
  const [vibrationEnabled, setVibrationEnabled] = useState<boolean>(() =>
    getSavedVibrationFeedback()
  );

  const setUsername = useCallback((nextName: string) => {
    const cleaned = saveUsername(nextName);
    setUsernameState(cleaned);
  }, []);

  const setAvatarImage = useCallback((dataUrl: string | null) => {
    setAvatarImageState(dataUrl);
    saveAvatarImage(dataUrl);
  }, []);

  // Navigation state (instant 0ms transitions, zero setTimeout lag)
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [direction, setDirection] = useState<NavigationDirection>('neutral');
  const [showDisclaimerReview, setShowDisclaimerReview] = useState(false);
  const screenRef = useRef<ScreenId>(screen);
  screenRef.current = screen;
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const hiddenAtRef = useRef<number | null>(null);

  // Local data & quota state
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [quota, setQuota] = useState<DailyQuota>(() => getCachedDailyQuota(7));

  // Sync DOM attributes & local preferences
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.body.style.backgroundColor = '#0A0A0A';
    } else {
      root.classList.remove('dark');
      document.body.style.backgroundColor = '#f1f5f3';
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.textSize = textSize;
    saveTextSize(textSize);
  }, [textSize]);

  useEffect(() => {
    document.documentElement.dataset.font = fontFamily;
    saveFontFamily(fontFamily);
  }, [fontFamily]);

  useEffect(() => {
    document.documentElement.dataset.motionLevel = String(motionLevel);
    saveMotionLevel(motionLevel);
  }, [motionLevel]);

  useEffect(() => {
    saveSoundFeedback(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    setVibrationPreference(vibrationEnabled);
    saveVibrationFeedback(vibrationEnabled);
  }, [vibrationEnabled]);

  // Gentle background-return lifecycle (never interrupts Scanner or Settings)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        hiddenAtRef.current = Date.now();
        return;
      }
      if (document.visibilityState === 'visible' && hiddenAtRef.current !== null) {
        const awayMs = Date.now() - hiddenAtRef.current;
        hiddenAtRef.current = null;
        if (awayMs < 20_000) return;

        setScreen((current) => {
          if (
            hasAcceptedDisclaimer() &&
            (current === 'library' || current === 'settings' || current === 'qa')
          ) {
            setDirection('back');
            return 'home';
          }
          return current;
        });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  // Navigation actions
  const navigate = useCallback(
    (
      nextScreen: ScreenId,
      nextDirection: NavigationDirection = 'forward',
      playSound = true
    ) => {
      if (nextScreen === screenRef.current) return;
      if (playSound) {
        playHeavyTransitionFeedback(soundEnabledRef.current);
      }
      setDirection(nextDirection);
      setScreen(nextScreen);
    },
    []
  );

  const goHome = useCallback(() => {
    navigate('home', 'back');
  }, [navigate]);

  const completeSplash = useCallback(() => {
    const target: ScreenId = hasAcceptedDisclaimer() ? 'home' : 'disclaimer';
    setDirection('neutral');
    setScreen(target);
  }, []);

  const agreeDisclaimer = useCallback(() => {
    setDisclaimerAccepted(true);
    navigate('home', 'forward');
  }, [navigate]);

  const exitDisclaimer = useCallback(() => {
    navigate('exited', 'neutral');
  }, [navigate]);

  const openDisclaimerReview = useCallback(() => setShowDisclaimerReview(true), []);
  const closeDisclaimerReview = useCallback(() => setShowDisclaimerReview(false), []);

  // Data actions
  const updateQuota = useCallback((nextQuota: DailyQuota) => {
    setQuota(mergeDailyQuota(nextQuota, 7));
  }, []);

  const refreshLibrary = useCallback(async () => {
    try {
      const items = await getAllLibraryItems();
      setLibraryItems(items);
    } catch (err) {
      console.error('Failed to load IndexedDB library:', err);
    } finally {
      setLibraryLoading(false);
    }
  }, []);

  const refreshQuota = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setQuota(getCachedDailyQuota(7));
      return;
    }
    try {
      const data = await fetchDailyQuota();
      updateQuota(data);
    } catch {
      setQuota(getCachedDailyQuota(7));
    }
  }, [updateQuota]);

  useEffect(() => {
    void refreshLibrary();
    void refreshQuota();
  }, [refreshLibrary, refreshQuota]);

  useEffect(() => {
    if (isOnline) {
      void refreshQuota();
    }
  }, [isOnline, refreshQuota]);

  const renameItem = useCallback(
    async (id: string, nextName: string) => {
      await renameLibraryItem(id, nextName);
      await refreshLibrary();
    },
    [refreshLibrary]
  );

  const deleteItem = useCallback(
    async (id: string) => {
      await deleteLibraryItem(id);
      await refreshLibrary();
    },
    [refreshLibrary]
  );

  const clearAllData = useCallback(async () => {
    await clearAllLibraryItems();
    resetLocalPreferences();
    setUsernameState(DEFAULT_USERNAME);
    setAvatarImageState(null);
    setTheme('dark');
    setTextSize('normal');
    setFontFamily('modern');
    setMotionLevel(5);
    setSoundEnabled(true);
    setVibrationEnabled(true);
    await refreshLibrary();
  }, [refreshLibrary]);

  const preferencesValue = useMemo<PreferencesContextValue>(
    () => ({
      username,
      avatarImage,
      theme,
      textSize,
      fontFamily,
      motionLevel,
      soundEnabled,
      vibrationEnabled,
      setUsername,
      setAvatarImage,
      setTheme,
      setTextSize,
      setFontFamily,
      setMotionLevel,
      setSoundEnabled,
      setVibrationEnabled,
    }),
    [
      username,
      avatarImage,
      theme,
      textSize,
      fontFamily,
      motionLevel,
      soundEnabled,
      vibrationEnabled,
      setUsername,
      setAvatarImage,
    ]
  );

  const navigationValue = useMemo<NavigationContextValue>(
    () => ({
      screen,
      direction,
      showDisclaimerReview,
      navigate,
      goHome,
      completeSplash,
      agreeDisclaimer,
      exitDisclaimer,
      openDisclaimerReview,
      closeDisclaimerReview,
    }),
    [
      screen,
      direction,
      showDisclaimerReview,
      navigate,
      goHome,
      completeSplash,
      agreeDisclaimer,
      exitDisclaimer,
      openDisclaimerReview,
      closeDisclaimerReview,
    ]
  );

  const dataValue = useMemo<DataContextValue>(
    () => ({
      libraryItems,
      libraryLoading,
      quota,
      updateQuota,
      refreshLibrary,
      renameItem,
      deleteItem,
      clearAllData,
    }),
    [
      libraryItems,
      libraryLoading,
      quota,
      updateQuota,
      refreshLibrary,
      renameItem,
      deleteItem,
      clearAllData,
    ]
  );

  return (
    <PreferencesContext.Provider value={preferencesValue}>
      <NavigationContext.Provider value={navigationValue}>
        <DataContext.Provider value={dataValue}>{children}</DataContext.Provider>
      </NavigationContext.Provider>
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error('usePreferences must be used within AppProvider');
  return ctx;
}

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) throw new Error('useNavigation must be used within AppProvider');
  return ctx;
}

export function useAppData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useAppData must be used within AppProvider');
  return ctx;
}
