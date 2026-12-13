import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ALargeSmall,
  ArrowLeft,
  Camera,
  Check,
  Contrast,
  Download,
  Gauge,
  Pencil,
  ShieldAlert,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Type as TypeIcon,
  User,
  Vibrate,
  Volume2,
  X,
} from 'lucide-react';
import PWAInstallButton from './PWAInstallButton';
import {
  playMicroTick,
  playTapFeedback,
  playToggleFeedback,
  playVibrationPulse,
} from '../lib/feedback';
import {
  getMotionProfile,
  getScreenSlideMotion,
  MOTION_PROFILES,
  triggerInteractionPulse,
} from '../lib/motion';
import {
  exportUserDataJson,
  getDailyScanCount,
  MAX_DAILY_SCANS,
  MAX_USERNAME_LENGTH,
} from '../lib/preferences';
import type {
  DailyQuota,
  FontFamilyMode,
  LibraryItem,
  MotionLevel,
  NavigationDirection,
  TextSizeMode,
  ThemeMode,
} from '../types';

interface SettingsScreenProps {
  username: string;
  avatarImage: string | null;
  theme: ThemeMode;
  textSize: TextSizeMode;
  fontFamily: FontFamilyMode;
  motionLevel: MotionLevel;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  quota: DailyQuota;
  libraryItems: LibraryItem[];
  direction: NavigationDirection;
  onBack: () => void;
  onChangeUsername: (name: string) => void;
  onChangeAvatar: (dataUrl: string | null) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeTextSize: (size: TextSizeMode) => void;
  onChangeFontFamily: (font: FontFamilyMode) => void;
  onChangeMotionLevel: (level: MotionLevel) => void;
  onChangeSoundEnabled: (enabled: boolean) => void;
  onChangeVibrationEnabled: (enabled: boolean) => void;
  onClearAllData: () => Promise<void>;
  onOpenDisclaimer: () => void;
}

const TEXT_SIZE_OPTIONS: Array<{ id: TextSizeMode; label: string }> = [
  { id: 'small', label: 'Small' },
  { id: 'normal', label: 'Normal' },
  { id: 'large', label: 'Large' },
  { id: 'xlarge', label: 'XL' },
];

const FONT_OPTIONS: Array<{ id: FontFamilyMode; label: string; previewFont: string }> = [
  { id: 'modern', label: 'Modern', previewFont: '"Plus Jakarta Sans", sans-serif' },
  { id: 'rounded', label: 'Rounded', previewFont: '"Nunito", sans-serif' },
  { id: 'editorial', label: 'Editorial', previewFont: '"Fraunces", serif' },
  { id: 'easyread', label: 'Easy Read', previewFont: '"Lexend", sans-serif' },
];

const MOTION_LEVELS: MotionLevel[] = [1, 2, 3, 4, 5];

function cropAvatarSquare(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const minSide = Math.min(img.naturalWidth || size, img.naturalHeight || size);
        const sx = ((img.naturalWidth || size) - minSide) / 2;
        const sy = ((img.naturalHeight || size) - minSide) / 2;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => reject(new Error('Could not decode selected image.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export default function SettingsScreen({
  username,
  avatarImage,
  theme,
  textSize,
  fontFamily,
  motionLevel,
  soundEnabled,
  vibrationEnabled,
  quota,
  libraryItems,
  direction,
  onBack,
  onChangeUsername,
  onChangeAvatar,
  onChangeTheme,
  onChangeTextSize,
  onChangeFontFamily,
  onChangeMotionLevel,
  onChangeSoundEnabled,
  onChangeVibrationEnabled,
  onClearAllData,
  onOpenDisclaimer,
}: SettingsScreenProps) {
  const m = getMotionProfile(motionLevel);
  const screenMotion = getScreenSlideMotion(motionLevel, direction);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Inline editable username state (max 32 characters)
  const [editingUsername, setEditingUsername] = useState(false);
  const [draftUsername, setDraftUsername] = useState(username);

  const [showClearModal, setShowClearModal] = useState(false);
  const [clearingAll, setClearingAll] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const maxScans = Math.max(1, quota.limit || MAX_DAILY_SCANS);
  const scansUsed = Math.min(maxScans, Math.max(0, getDailyScanCount()));
  const usedRatio = Math.min(1, Math.max(0, scansUsed / maxScans));
  const limitReached = scansUsed >= maxScans;
  const activeMotionProfile = MOTION_PROFILES[motionLevel];
  const motionFillRatio = (motionLevel - 1) / 4;

  const handleAvatarSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setAvatarError(null);
    try {
      const croppedDataUrl = await cropAvatarSquare(file, 256);
      onChangeAvatar(croppedDataUrl);
      playToggleFeedback(soundEnabled);
      triggerInteractionPulse('emerald');
    } catch {
      setAvatarError('Could not load that image. Please choose another photo.');
    }
  };

  const startEditingUsername = () => {
    playTapFeedback(soundEnabled);
    setDraftUsername(username);
    setEditingUsername(true);
  };

  const commitUsername = () => {
    playToggleFeedback(soundEnabled);
    triggerInteractionPulse('emerald');
    onChangeUsername(draftUsername.slice(0, MAX_USERNAME_LENGTH));
    setEditingUsername(false);
  };

  const cancelEditingUsername = () => {
    playTapFeedback(soundEnabled);
    setDraftUsername(username);
    setEditingUsername(false);
  };

  const handleExportData = () => {
    playToggleFeedback(soundEnabled);
    triggerInteractionPulse('emerald');
    exportUserDataJson(libraryItems);
    triggerToast('Data exported as JSON');
  };

  const handleConfirmClearAll = async () => {
    playTapFeedback(soundEnabled);
    setClearingAll(true);
    try {
      await onClearAllData();
      setShowClearModal(false);
      triggerToast('All local data cleared');
    } finally {
      setClearingAll(false);
    }
  };

  return (
    <motion.div
      key="settings"
      {...screenMotion}
      style={{ willChange: 'transform, opacity' }}
      className="fixed inset-0 z-10 flex flex-col bg-transparent text-[var(--txt)] overflow-hidden"
    >
      <header className="relative z-10 w-full max-w-[680px] mx-auto flex items-center gap-4 px-5 pt-5 sm:pt-6 pb-3">
        <motion.button
          type="button"
          whileHover={{ scale: m.hoverScale }}
          whileTap={{ scale: m.pressScale, y: m.pressY }}
          transition={m.spring}
          onPointerEnter={() => playMicroTick(soundEnabled)}
          onClick={() => {
            playTapFeedback(soundEnabled);
            onBack();
          }}
          aria-label="Back to Home"
          className="btn-3d-circle w-11 h-11 rounded-full text-[var(--txt)] flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <ArrowLeft className="w-5 h-5" />
        </motion.button>
        <h1 className="font-display text-[1.68rem] sm:text-[1.92rem] font-bold tracking-[-0.025em] text-[var(--txt)]">
          Settings
        </h1>
      </header>

      <div className="relative z-10 flex-1 overflow-y-auto library-scroll px-5 pb-14">
        <div className="w-full max-w-[580px] mx-auto flex flex-col items-center pt-3 sm:pt-5">
          {/* Sculpted 3D Socket + Clickable Green-Rimmed Profile Avatar */}
          <div className="orb-3d-socket p-[6px] rounded-full">
            <motion.button
              type="button"
              whileHover={{ scale: m.hoverScale }}
              whileTap={{ scale: m.pressScale, y: m.pressY }}
              transition={m.spring}
              onPointerEnter={() => playMicroTick(soundEnabled)}
              onClick={() => {
                playTapFeedback(soundEnabled);
                avatarInputRef.current?.click();
              }}
              aria-label="Choose a profile photo"
              title="Tap to set profile photo"
              className="group relative flex items-center justify-center w-[114px] h-[114px] sm:w-[126px] sm:h-[126px] rounded-full border-[2.5px] border-emerald-500 dark:border-emerald-400/90 shadow-[0_4px_0_rgba(4,7,6,0.55),0_18px_36px_rgba(0,0,0,0.42),0_0_30px_rgba(16,185,129,0.28)] bg-slate-200 dark:bg-[#19221f] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
            >
              <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center">
                {avatarImage ? (
                  <motion.img
                    key={avatarImage}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: m.cardDuration, ease: m.ease }}
                    src={avatarImage}
                    alt="Profile avatar"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User
                    className="w-15 h-15 sm:w-[66px] sm:h-[66px] text-slate-600 dark:text-slate-200 translate-y-2"
                    strokeWidth={1.6}
                  />
                )}
              </div>

              <span className="btn-3d-emerald absolute bottom-0.5 right-0.5 w-9 h-9 rounded-full border-2 border-[var(--bg)] text-white flex items-center justify-center group-hover:scale-108 transition-transform">
                <Camera className="w-4 h-4" />
              </span>
            </motion.button>
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarSelected}
            className="hidden"
            aria-hidden="true"
          />

          {/* Editable Profile Name (max 32 characters) */}
          <div className="mt-3.5 w-full max-w-[360px] flex flex-col items-center">
            <AnimatePresence mode="wait" initial={false}>
              {editingUsername ? (
                <motion.div
                  key="username-editor"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: m.accordionDuration, ease: m.ease }}
                  className="w-full space-y-1.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={draftUsername}
                      onChange={(e) =>
                        setDraftUsername(e.target.value.slice(0, MAX_USERNAME_LENGTH))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitUsername();
                        if (e.key === 'Escape') cancelEditingUsername();
                      }}
                      maxLength={MAX_USERNAME_LENGTH}
                      autoFocus
                      placeholder="Enter your name"
                      aria-label="Edit display username"
                      className="track-3d flex-1 min-w-0 rounded-xl px-3.5 py-2 text-[0.96rem] font-display font-medium text-[var(--txt)] placeholder:text-[var(--mut)] focus:outline-none focus:ring-2 focus:ring-emerald-400/55"
                    />
                    <motion.button
                      type="button"
                      whileTap={{ scale: m.pressScale }}
                      onClick={commitUsername}
                      aria-label="Save username"
                      className="btn-3d-emerald w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: m.pressScale }}
                      onClick={cancelEditingUsername}
                      aria-label="Cancel username edit"
                      className="btn-3d-circle w-10 h-10 rounded-xl text-[var(--txt)] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </motion.button>
                  </div>
                  <div className="flex items-center justify-between px-1 text-[0.73rem] text-[var(--mut)] tabular-nums">
                    <span>Up to {MAX_USERNAME_LENGTH} characters</span>
                    <span>
                      {draftUsername.length} / {MAX_USERNAME_LENGTH}
                    </span>
                  </div>
                </motion.div>
              ) : (
                <motion.button
                  key="username-display"
                  type="button"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  transition={{ duration: m.accordionDuration, ease: m.ease }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: m.pressScale }}
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={startEditingUsername}
                  aria-label={`Change username (${username})`}
                  title="Tap to change username"
                  className="group inline-flex items-center justify-center gap-2 max-w-full px-3 py-1 rounded-xl hover:bg-slate-900/5 dark:hover:bg-white/6 transition-colors cursor-pointer"
                >
                  <h2 className="font-display text-[1.32rem] sm:text-[1.45rem] font-semibold tracking-[-0.015em] text-[var(--txt)] truncate">
                    {username}
                  </h2>
                  <Pencil className="w-4 h-4 text-[var(--mut)] group-hover:text-emerald-500 transition-colors shrink-0" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>

          {avatarImage && (
            <motion.button
              type="button"
              whileTap={{ scale: m.pressScale }}
              onClick={() => {
                playTapFeedback(soundEnabled);
                onChangeAvatar(null);
              }}
              className="mt-1 text-[0.78rem] font-medium text-[var(--mut)] hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer px-2 py-1"
            >
              Remove photo
            </motion.button>
          )}

          {avatarError && (
            <p className="mt-2 text-[0.8rem] text-red-500 dark:text-red-400 text-center">
              {avatarError}
            </p>
          )}

          {/* Sculpted 3D Hardware Settings Cards */}
          <div className="w-full mt-7 space-y-4">
            {/* 1. Motion & Animations — 5-Level Horizontal Bar */}
            <div className="card-3d w-full rounded-[20px] px-4 sm:px-5 py-4 space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-3.5">
                  <SlidersHorizontal
                    className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 dark:text-emerald-400 shrink-0"
                    strokeWidth={1.85}
                  />
                  <span className="font-display text-[0.98rem] sm:text-[1.04rem] font-medium text-[var(--txt)]">
                    Motion Level
                  </span>
                </span>
                <span className="font-display text-[0.86rem] font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums whitespace-nowrap">
                  Level {motionLevel} · {activeMotionProfile.label}
                </span>
              </div>

              <div className="space-y-2.5">
                <div
                  role="radiogroup"
                  aria-label="Animation Motion Level (1 to 5)"
                  className="relative flex items-center justify-between py-2"
                >
                  <div className="track-3d pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 h-2.5 rounded-full overflow-hidden p-[1.5px]">
                    <motion.div
                      initial={false}
                      animate={{ scaleX: motionFillRatio }}
                      transition={m.spring}
                      style={{ transformOrigin: 'left center', willChange: 'transform' }}
                      className="w-full h-full rounded-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.55)]"
                    />
                  </div>

                  {MOTION_LEVELS.map((lvl) => {
                    const isSelected = motionLevel === lvl;
                    const isFilled = lvl <= motionLevel;
                    return (
                      <motion.button
                        key={lvl}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        aria-label={`Motion Level ${lvl}: ${MOTION_PROFILES[lvl].label}`}
                        whileHover={{ scale: m.hoverScale }}
                        whileTap={{ scale: m.pressScale }}
                        transition={m.spring}
                        onPointerEnter={() => playMicroTick(soundEnabled)}
                        onClick={() => {
                          playToggleFeedback(soundEnabled);
                          onChangeMotionLevel(lvl);
                          if (lvl >= 2) triggerInteractionPulse('emerald');
                        }}
                        className="relative z-10 w-11 h-11 flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 rounded-full"
                      >
                        <motion.span
                          animate={{ scale: isSelected ? 1.18 : 1 }}
                          transition={m.spring}
                          className={`w-7 h-7 rounded-full flex items-center justify-center text-[0.76rem] font-display font-bold tabular-nums transition-colors ${
                            isSelected
                              ? 'btn-3d-emerald text-white ring-2 ring-emerald-300/60'
                              : isFilled
                                ? 'pill-3d text-emerald-700 dark:text-emerald-300'
                                : 'track-3d text-[var(--mut)]'
                          }`}
                        >
                          {lvl}
                        </motion.span>
                      </motion.button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[0.74rem] text-[var(--mut)] px-1">
                  <span>Minimal</span>
                  <span className="text-center text-[var(--txt)]/80">
                    {activeMotionProfile.description}
                  </span>
                  <span>Max</span>
                </div>
              </div>
            </div>

            {/* 2. Daily AI Scan Limit Counter (7 / day) */}
            <div className="card-3d w-full rounded-[20px] px-4 sm:px-5 py-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-3.5">
                  <Gauge
                    className={`w-5 h-5 sm:w-6 sm:h-6 shrink-0 ${
                      limitReached
                        ? 'text-red-500 dark:text-red-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                    strokeWidth={1.85}
                  />
                  <span className="font-display text-[0.98rem] sm:text-[1.04rem] font-medium text-[var(--txt)]">
                    Daily AI Scans
                  </span>
                </span>
                <span
                  className={`font-display text-[0.9rem] font-semibold tabular-nums ${
                    limitReached ? 'text-red-600 dark:text-red-400' : 'text-[var(--txt)]'
                  }`}
                >
                  {limitReached
                    ? `Limit Reached (${maxScans}/${maxScans})`
                    : `${scansUsed} / ${maxScans} used`}
                </span>
              </div>

              <div className="track-3d w-full h-2.5 rounded-full p-[2px] overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ scaleX: usedRatio, opacity: scansUsed > 0 ? 1 : 0 }}
                  transition={{ duration: m.cardDuration, ease: m.ease }}
                  style={{ transformOrigin: 'left center', willChange: 'transform, opacity' }}
                  className={`w-full h-full rounded-full ${
                    limitReached
                      ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.55)]'
                      : 'bg-gradient-to-r from-emerald-600 via-emerald-400 to-emerald-300 shadow-[0_0_10px_rgba(52,211,153,0.5)]'
                  }`}
                />
              </div>

              <p className="text-[0.78rem] text-[var(--mut)] leading-snug">
                {limitReached
                  ? `Daily scan limit reached (${maxScans}/${maxScans}). No more scans can be used today — your daily limit resets automatically tomorrow.`
                  : `Up to ${maxScans} AI camera scans per day, resetting automatically every day at midnight.`}
              </p>
            </div>

            {/* 3. Theme (Dark | Light) */}
            <div className="card-3d w-full min-h-[70px] rounded-[20px] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-3.5">
                <Contrast
                  className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--txt)] shrink-0"
                  strokeWidth={1.85}
                />
                <span className="font-display text-[0.98rem] sm:text-[1.04rem] font-medium text-[var(--txt)]">
                  Theme
                </span>
              </span>

              <div
                role="group"
                aria-label="App Theme"
                className="track-3d relative inline-flex items-center rounded-full p-1"
              >
                {(['dark', 'light'] as const).map((option) => {
                  const active = theme === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onPointerEnter={() => playMicroTick(soundEnabled)}
                      onClick={() => {
                        playToggleFeedback(soundEnabled);
                        triggerInteractionPulse('emerald');
                        onChangeTheme(option);
                      }}
                      aria-pressed={active}
                      className={`relative z-10 min-h-[36px] px-4 rounded-full text-[0.84rem] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="theme-pill"
                          transition={m.spring}
                          className="pill-3d absolute inset-0 -z-10 rounded-full"
                        />
                      )}
                      {option === 'dark' ? 'Dark' : 'Light'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Text Size (Small | Normal | Large | XL) */}
            <div className="card-3d w-full rounded-[20px] px-4 sm:px-5 py-4 space-y-3">
              <span className="flex items-center gap-3.5">
                <ALargeSmall
                  className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--txt)] shrink-0"
                  strokeWidth={1.85}
                />
                <span className="font-display text-[0.98rem] sm:text-[1.04rem] font-medium text-[var(--txt)]">
                  Text Size
                </span>
              </span>

              <div
                role="group"
                aria-label="Text Size"
                className="track-3d relative grid grid-cols-4 gap-1 rounded-2xl p-1"
              >
                {TEXT_SIZE_OPTIONS.map((option) => {
                  const active = textSize === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onPointerEnter={() => playMicroTick(soundEnabled)}
                      onClick={() => {
                        playToggleFeedback(soundEnabled);
                        triggerInteractionPulse('emerald');
                        onChangeTextSize(option.id);
                      }}
                      aria-pressed={active}
                      className={`relative z-10 min-h-[38px] px-2 rounded-xl text-[0.82rem] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'text-slate-900 dark:text-white'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="text-size-pill"
                          transition={m.spring}
                          className="pill-3d absolute inset-0 -z-10 rounded-xl"
                        />
                      )}
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Font Style */}
            <div className="card-3d w-full rounded-[20px] px-4 sm:px-5 py-4 space-y-3">
              <span className="flex items-center gap-3.5">
                <TypeIcon
                  className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--txt)] shrink-0"
                  strokeWidth={1.85}
                />
                <span className="font-display text-[0.98rem] sm:text-[1.04rem] font-medium text-[var(--txt)]">
                  Font Style
                </span>
              </span>

              <div
                role="group"
                aria-label="Font Style"
                className="grid grid-cols-2 gap-2.5"
              >
                {FONT_OPTIONS.map((option) => {
                  const active = fontFamily === option.id;
                  return (
                    <motion.button
                      key={option.id}
                      type="button"
                      whileHover={{ scale: m.hoverScale, y: m.hoverLiftY * 0.3 }}
                      whileTap={{ scale: m.pressScale, y: m.pressY }}
                      transition={m.spring}
                      onPointerEnter={() => playMicroTick(soundEnabled)}
                      onClick={() => {
                        playToggleFeedback(soundEnabled);
                        triggerInteractionPulse('emerald');
                        onChangeFontFamily(option.id);
                      }}
                      aria-pressed={active}
                      style={{ fontFamily: option.previewFont }}
                      className={`relative z-10 min-h-[46px] px-3.5 rounded-xl text-[0.88rem] font-semibold transition-all cursor-pointer text-center ${
                        active
                          ? 'pill-3d text-emerald-950 dark:text-white'
                          : 'track-3d text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      {option.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* 6. Sound & Vibration */}
            <div className="card-3d w-full rounded-[20px] divide-y divide-slate-900/8 dark:divide-white/8">
              <div className="min-h-[68px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <span className="flex items-center gap-3.5 min-w-0">
                  <Volume2
                    className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--txt)] shrink-0"
                    strokeWidth={1.85}
                  />
                  <span className="font-display text-[0.98rem] sm:text-[1.04rem] font-medium text-[var(--txt)] leading-snug">
                    Sound Effects
                  </span>
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={soundEnabled}
                  aria-label="Toggle app sound effects"
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={() => {
                    const next = !soundEnabled;
                    onChangeSoundEnabled(next);
                    triggerInteractionPulse('emerald');
                    if (next) playToggleFeedback(true);
                  }}
                  className={`relative flex items-center w-[58px] h-[34px] rounded-full p-1 transition-all cursor-pointer shrink-0 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                    soundEnabled
                      ? 'bg-gradient-to-b from-emerald-600 to-emerald-500 border-emerald-400/75 shadow-[inset_0_2px_5px_rgba(4,47,36,0.55),0_0_18px_rgba(16,185,129,0.35)]'
                      : 'track-3d'
                  }`}
                >
                  <motion.span
                    animate={{ x: soundEnabled ? 24 : 0 }}
                    transition={m.spring}
                    style={{ willChange: 'transform' }}
                    className="block w-[24px] h-[24px] rounded-full bg-gradient-to-b from-white to-slate-200 shadow-[0_2px_5px_rgba(0,0,0,0.42),inset_0_1px_1px_rgba(255,255,255,0.95)]"
                  />
                </button>
              </div>

              <div className="min-h-[68px] px-4 sm:px-5 py-3 flex items-center justify-between gap-3">
                <span className="flex items-center gap-3.5 min-w-0">
                  <Vibrate
                    className="w-5 h-5 sm:w-6 sm:h-6 text-[var(--txt)] shrink-0"
                    strokeWidth={1.85}
                  />
                  <span className="font-display text-[0.98rem] sm:text-[1.04rem] font-medium text-[var(--txt)] leading-snug">
                    Vibration
                  </span>
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={vibrationEnabled}
                  aria-label="Toggle haptic vibration"
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={() => {
                    const next = !vibrationEnabled;
                    onChangeVibrationEnabled(next);
                    triggerInteractionPulse('emerald');
                    if (next) playVibrationPulse();
                    if (soundEnabled) playTapFeedback(true);
                  }}
                  className={`relative flex items-center w-[58px] h-[34px] rounded-full p-1 transition-all cursor-pointer shrink-0 border focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                    vibrationEnabled
                      ? 'bg-gradient-to-b from-emerald-600 to-emerald-500 border-emerald-400/75 shadow-[inset_0_2px_5px_rgba(4,47,36,0.55),0_0_18px_rgba(16,185,129,0.35)]'
                      : 'track-3d'
                  }`}
                >
                  <motion.span
                    animate={{ x: vibrationEnabled ? 24 : 0 }}
                    transition={m.spring}
                    style={{ willChange: 'transform' }}
                    className="block w-[24px] h-[24px] rounded-full bg-gradient-to-b from-white to-slate-200 shadow-[0_2px_5px_rgba(0,0,0,0.42),inset_0_1px_1px_rgba(255,255,255,0.95)]"
                  />
                </button>
              </div>
            </div>

            {/* 7. Offline App & Install */}
            <div className="card-3d w-full min-h-[70px] rounded-[20px] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-3.5 min-w-0">
                <Smartphone
                  className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-600 dark:text-emerald-400 shrink-0"
                  strokeWidth={1.85}
                />
                <span className="flex flex-col">
                  <span className="font-display text-[0.98rem] sm:text-[1.04rem] font-medium text-[var(--txt)]">
                    Offline App
                  </span>
                  <span className="text-[0.75rem] text-[var(--mut)]">
                    Library &amp; Q&amp;A stay accessible with zero internet
                  </span>
                </span>
              </span>

              <PWAInstallButton soundEnabled={soundEnabled} />
            </div>

            {/* 8. Local Data & Disclaimer */}
            <div className="card-3d w-full rounded-[20px] px-4 sm:px-5 py-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <motion.button
                  type="button"
                  whileHover={{ scale: m.hoverScale }}
                  whileTap={{ scale: m.pressScale, y: m.pressY }}
                  transition={m.spring}
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={handleExportData}
                  className="pill-3d min-h-[44px] px-3.5 rounded-xl text-[var(--txt)] font-display font-semibold text-[0.84rem] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Export Data</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: m.hoverScale }}
                  whileTap={{ scale: m.pressScale, y: m.pressY }}
                  transition={m.spring}
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={() => {
                    playTapFeedback(soundEnabled);
                    onOpenDisclaimer();
                  }}
                  className="pill-3d min-h-[44px] px-3.5 rounded-xl text-[var(--txt)] font-display font-semibold text-[0.84rem] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-yellow-300 shrink-0" />
                  <span>Disclaimer</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileHover={{ scale: m.hoverScale }}
                  whileTap={{ scale: m.pressScale, y: m.pressY }}
                  transition={m.spring}
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={() => {
                    playTapFeedback(soundEnabled);
                    setShowClearModal(true);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/35 text-red-700 dark:text-red-400 font-display font-semibold text-[0.84rem] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 shrink-0" />
                  <span>Clear Data</span>
                </motion.button>
              </div>
            </div>

            {/* High-Visibility Yellow Disclaimer Reminder + Vibe Coding Credit */}
            <p className="pt-2 text-center text-[0.76rem] font-medium leading-snug text-amber-700 dark:text-yellow-300 text-balance">
              Disclaimer: AI may make mistakes — always verify printed expiry labels and inspect
              products yourself. Built via vibe coding with Gemini AI.
            </p>
          </div>
        </div>
      </div>

      {/* Confirmation Modal for Clear All Data */}
      <AnimatePresence>
        {showClearModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: m.accordionDuration }}
            onClick={() => {
              if (clearingAll) return;
              playTapFeedback(soundEnabled);
              setShowClearModal(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 backdrop-blur-sm p-5"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="clear-data-modal-title"
              initial={{ opacity: 0, scale: motionLevel === 1 ? 1 : 0.94, y: m.cardSlideY }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: motionLevel === 1 ? 1 : 0.96, y: 8 }}
              transition={m.spring}
              onClick={(e) => e.stopPropagation()}
              className="card-3d w-full max-w-[380px] rounded-[24px] p-6 text-center space-y-4"
            >
              <div className="space-y-2">
                <h3
                  id="clear-data-modal-title"
                  className="font-display text-[1.18rem] font-bold text-[var(--txt)]"
                >
                  Clear all local data?
                </h3>
                <p className="text-[0.86rem] leading-relaxed text-[var(--mut)]">
                  This permanently deletes your saved Library items, profile photo, name, and
                  preferences on this device.
                </p>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <motion.button
                  type="button"
                  disabled={clearingAll}
                  whileTap={{ scale: m.pressScale }}
                  onClick={() => void handleConfirmClearAll()}
                  className="min-h-[46px] px-4 rounded-xl bg-[#EF4444] hover:bg-red-600 text-white font-display font-semibold text-[0.9rem] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {clearingAll ? 'Clearing…' : 'Yes, clear everything'}
                </motion.button>
                <motion.button
                  type="button"
                  disabled={clearingAll}
                  whileTap={{ scale: m.pressScale }}
                  onClick={() => {
                    playTapFeedback(soundEnabled);
                    setShowClearModal(false);
                  }}
                  className="pill-3d min-h-[46px] px-4 rounded-xl text-[var(--txt)] font-display font-semibold text-[0.9rem] cursor-pointer disabled:opacity-60"
                >
                  Cancel
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast Feedback */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: m.accordionDuration }}
            className="pointer-events-none fixed bottom-6 inset-x-0 z-50 flex justify-center px-5"
          >
            <span className="rounded-full bg-[#101816]/95 border border-emerald-400/45 text-emerald-100 text-[0.84rem] font-medium px-4 py-2 shadow-xl backdrop-blur-md">
              {toastMessage}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
