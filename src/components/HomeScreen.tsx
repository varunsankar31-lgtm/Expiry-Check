import { memo, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
} from 'motion/react';
import { Folder, HelpCircle, Scan, Settings } from 'lucide-react';
import { playMicroTick, playOrbPressFeedback } from '../lib/feedback';
import {
  getMotionProfile,
  getScreenSlideMotion,
  triggerInteractionPulse,
} from '../lib/motion';
import type { MotionLevel, NavigationDirection, ScreenId } from '../types';

interface HomeScreenProps {
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  direction: NavigationDirection;
  onPrefetch?: (screen: ScreenId) => void;
  onNavigate: (screen: ScreenId) => void;
}

type HubTarget = Extract<ScreenId, 'scanner' | 'library' | 'settings' | 'qa'>;

const HUB_ITEMS: Array<{
  id: HubTarget;
  label: string;
  renderIcon: () => React.ReactNode;
}> = [
  {
    id: 'scanner',
    label: 'Scanner',
    renderIcon: () => (
      <div className="relative flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12">
        <Scan className="w-10 h-10 sm:w-11 sm:h-11" strokeWidth={1.75} />
        <div className="absolute w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full border-2 border-current" />
      </div>
    ),
  },
  {
    id: 'library',
    label: 'Library',
    renderIcon: () => <Folder className="w-10 h-10 sm:w-11 sm:h-11" strokeWidth={1.75} />,
  },
  {
    id: 'settings',
    label: 'Settings',
    renderIcon: () => <Settings className="w-10 h-10 sm:w-11 sm:h-11" strokeWidth={1.75} />,
  },
  {
    id: 'qa',
    label: 'Q&A',
    renderIcon: () => <HelpCircle className="w-10 h-10 sm:w-11 sm:h-11" strokeWidth={1.75} />,
  },
];

interface Orb3DButtonProps {
  item: (typeof HUB_ITEMS)[number];
  idx: number;
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  isBursting: boolean;
  onPrefetch?: (id: HubTarget) => void;
  onSelect: (id: HubTarget) => void;
}

const Orb3DButton = memo(function Orb3DButton({
  item,
  idx,
  soundEnabled,
  motionLevel,
  isBursting,
  onPrefetch,
  onSelect,
}: Orb3DButtonProps) {
  const m = getMotionProfile(motionLevel);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const hoveringRef = useRef(false);
  const pressedRef = useRef(false);

  // Zero-rerender imperative GPU motion values for 120fps 3D tilt, magnetic pull, and spotlight
  const springConfig =
    motionLevel === 1
      ? { stiffness: 1200, damping: 60, mass: 0.4 }
      : { stiffness: 480, damping: 28, mass: 0.62 };

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const rawScale = useMotionValue(1);

  const rotateX = useSpring(rawRotateX, springConfig);
  const rotateY = useSpring(rawRotateY, springConfig);
  const x = useSpring(rawX, springConfig);
  const y = useSpring(rawY, springConfig);
  const scale = useSpring(rawScale, springConfig);

  const spotX = useMotionValue(50);
  const spotY = useMotionValue(24);
  const spotOpacity = useMotionValue(0);
  const spotlightBg = useMotionTemplate`radial-gradient(circle 88px at ${spotX}% ${spotY}%, rgba(110, 231, 183, 0.32), rgba(16, 185, 129, 0.08) 48%, transparent 74%)`;

  const updatePointerTarget = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const rawRatioX = (e.clientX - rect.left) / rect.width;
    const rawRatioY = (e.clientY - rect.top) / rect.height;
    const nx = Math.max(-1, Math.min(1, (rawRatioX - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, (rawRatioY - 0.5) * 2));

    if (m.orbTiltDeg > 0) {
      rawRotateX.set(-ny * m.orbTiltDeg);
      rawRotateY.set(nx * m.orbTiltDeg);
    }

    if (pressedRef.current) {
      rawX.set(0);
      rawY.set(m.pressY);
      rawScale.set(m.pressScale);
    } else {
      const hoverLift = hoveringRef.current ? m.hoverLiftY : 0;
      rawX.set(nx * m.orbMagnetPx);
      rawY.set(hoverLift + ny * m.orbMagnetPx);
      rawScale.set(hoveringRef.current ? m.hoverScale : 1);
    }

    if (motionLevel >= 2) {
      spotX.set(Math.max(8, Math.min(92, rawRatioX * 100)));
      spotY.set(Math.max(8, Math.min(92, rawRatioY * 100)));
    }
  };

  const resetPointerState = () => {
    hoveringRef.current = false;
    pressedRef.current = false;
    rawRotateX.set(0);
    rawRotateY.set(0);
    rawX.set(0);
    rawY.set(0);
    rawScale.set(1);
    spotOpacity.set(0);
  };

  return (
    <motion.div
      initial={{
        opacity: 0,
        scale: motionLevel === 1 ? 1 : 0.92,
        y: m.cardSlideY,
      }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{
        delay: m.staggerSec * idx,
        duration: m.cardDuration,
        ease: m.ease,
      }}
      style={{ perspective: 1100 }}
      className="orb-3d-socket p-[7px] sm:p-[8px] rounded-full"
    >
      <motion.button
        ref={btnRef}
        type="button"
        style={{
          rotateX,
          rotateY,
          x,
          y,
          scale,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
        onPointerEnter={(e) => {
          onPrefetch?.(item.id);
          hoveringRef.current = true;
          rawScale.set(m.hoverScale);
          rawY.set(m.hoverLiftY);
          if (motionLevel >= 2) spotOpacity.set(1);
          updatePointerTarget(e);
          playMicroTick(soundEnabled);
        }}
        onPointerMove={updatePointerTarget}
        onPointerDown={(e) => {
          onPrefetch?.(item.id);
          pressedRef.current = true;
          if (motionLevel >= 2) spotOpacity.set(1);
          updatePointerTarget(e);
          triggerInteractionPulse('emerald');
        }}
        onPointerUp={() => {
          pressedRef.current = false;
          rawScale.set(hoveringRef.current ? m.hoverScale : 1);
          rawY.set(hoveringRef.current ? m.hoverLiftY : 0);
        }}
        onPointerLeave={resetPointerState}
        onPointerCancel={resetPointerState}
        onClick={() => onSelect(item.id)}
        className="orb-3d-sphere group relative flex flex-col items-center justify-center w-[142px] h-[142px] sm:w-[172px] sm:h-[172px] md:w-[190px] md:h-[190px] rounded-full cursor-pointer select-none px-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
      >
        {/* Active click burst gentle emerald ripple */}
        {isBursting && motionLevel >= 2 && (
          <>
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.92, opacity: 0.55 }}
              animate={{ scale: m.rippleScale, opacity: 0 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 rounded-full border border-emerald-400/75"
            />
            {motionLevel >= 4 && (
              <motion.span
                aria-hidden="true"
                initial={{ scale: 0.95, opacity: 0.34 }}
                animate={{ scale: m.rippleScale * 1.14, opacity: 0 }}
                transition={{ delay: 0.05, duration: 0.34, ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full border border-emerald-300/50"
              />
            )}
          </>
        )}

        {/* Zero-rerender live pointer-tracking specular spotlight across ceramic dome */}
        {motionLevel >= 2 && (
          <motion.span
            aria-hidden="true"
            style={{
              opacity: spotOpacity,
              background: spotlightBg,
            }}
            className="pointer-events-none absolute inset-[2px] rounded-full transition-opacity duration-150"
          />
        )}

        {/* Overhead 3D metallic-glass specular arc */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[6px] inset-x-[17%] h-[32%] rounded-full bg-gradient-to-b from-white/70 via-white/18 to-transparent dark:from-white/22 dark:via-white/5 dark:to-transparent blur-[0.8px]"
        />

        {/* Machined recessed precision emerald rim */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[8px] rounded-full border border-emerald-700/30 dark:border-emerald-400/42 group-hover:border-emerald-500/85 dark:group-hover:border-emerald-300/85 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.24),inset_0_-3px_8px_rgba(0,0,0,0.45)] transition-colors duration-150"
        />

        {/* Subtle emerald subsurface under-glow */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[10px] w-[54%] h-[18%] rounded-full bg-emerald-500/24 dark:bg-emerald-400/28 blur-md opacity-75 group-hover:opacity-100 transition-opacity duration-150"
        />

        {/* Floating 3D-elevated icon & label */}
        <span
          style={{ transform: 'translateZ(24px)' }}
          className="relative z-10 text-emerald-800 dark:text-[#eefaf5] dark:drop-shadow-[0_4px_12px_rgba(52,211,153,0.42)] group-hover:scale-108 transition-transform duration-150"
        >
          {item.renderIcon()}
        </span>

        <span
          style={{ transform: 'translateZ(18px)' }}
          className="relative z-10 mt-2.5 font-display text-[0.95rem] sm:text-[1.06rem] font-semibold tracking-[-0.015em] text-slate-900 dark:text-[#f5faf7] whitespace-nowrap leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]"
        >
          {item.label}
        </span>
      </motion.button>
    </motion.div>
  );
});

export default function HomeScreen({
  soundEnabled,
  motionLevel,
  direction,
  onPrefetch,
  onNavigate,
}: HomeScreenProps) {
  const [activeOrb, setActiveOrb] = useState<string | null>(null);
  const screenMotion = getScreenSlideMotion(motionLevel, direction);

  const handleSelect = (id: HubTarget) => {
    playOrbPressFeedback(soundEnabled);
    triggerInteractionPulse('emerald');
    setActiveOrb(id);
    onNavigate(id);
  };

  return (
    <motion.main
      key="home"
      {...screenMotion}
      style={{ willChange: 'transform, opacity' }}
      className="fixed inset-0 z-10 flex items-center justify-center bg-transparent px-5 py-8 overflow-hidden"
    >
      {/* 4 Sculpted Interactive 3D Hardware Orbs */}
      <nav
        aria-label="Primary Navigation"
        className="relative z-10 grid grid-cols-2 gap-5 sm:gap-9 md:gap-11 place-items-center"
      >
        {HUB_ITEMS.map((item, idx) => (
          <Orb3DButton
            key={item.id}
            item={item}
            idx={idx}
            soundEnabled={soundEnabled}
            motionLevel={motionLevel}
            isBursting={activeOrb === item.id}
            onPrefetch={onPrefetch}
            onSelect={handleSelect}
          />
        ))}
      </nav>
    </motion.main>
  );
}
