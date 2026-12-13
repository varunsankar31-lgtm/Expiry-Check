import type { Transition } from 'motion/react';
import type { MotionLevel, NavigationDirection } from '../types';

export type InteractionPulseKind = 'emerald' | 'safe' | 'danger' | 'amber';

export const INTERACTION_PULSE_EVENT = 'expiry-check:interaction-pulse';

/**
 * Lightweight zero-rerender reactive pulse bus.
 * Dispatches an ambient light-rail & ember energy surge across AmbientAura
 * whenever the user taps an orb, snaps a photo, flips a switch, or reveals a verdict.
 */
export function triggerInteractionPulse(kind: InteractionPulseKind = 'emerald'): void {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(
      new CustomEvent<{ kind: InteractionPulseKind }>(INTERACTION_PULSE_EVENT, {
        detail: { kind },
      })
    );
  } catch {
    // Ignore CustomEvent restrictions
  }
}

/**
 * Unified 5-Stage Reactive Motion Profile
 * Every animation in Expiry Check reads from this central configuration so
 * adjusting the 5-level Motion bar in Settings smoothly transforms all slides,
 * snappy 3D springs, magnetic hover/pull, touch glow ripples, ember bursts,
 * and the extended ~3.2s cinematic 3D shield intro.
 */
export interface MotionProfile {
  level: MotionLevel;
  label: string;
  description: string;
  /** Smooth cubic-bezier curve for gliding slides */
  ease: [number, number, number, number];
  /** Screen horizontal slide travel (px) */
  screenSlideX: number;
  /** Screen entry/exit duration (seconds) */
  screenDuration: number;
  /** Weighted obsidian transition curtain fade-in duration (ms) */
  curtainInMs: number;
  /** Weighted obsidian transition curtain reveal duration (s) */
  curtainOutSec: number;
  /** Card / list item entrance slide distance (px) */
  cardSlideY: number;
  /** Card / list item entrance duration (s) */
  cardDuration: number;
  /** Stagger step between sibling cards/orbs (s) */
  staggerSec: number;
  /** Modal / bottom drawer slide travel (px) */
  drawerSlideY: number;
  /** Accordion expand/collapse duration (s) */
  accordionDuration: number;
  /** Snappy spring transition for tactile 3D buttons, switches & pills */
  spring: Transition;
  /** High-reactivity spring transition for interactive 3D orbs & verdict sphere */
  orbSpring: Transition;
  /** Hover elevation & scale for interactive 3D controls */
  hoverLiftY: number;
  hoverScale: number;
  pressScale: number;
  pressY: number;
  /** Max 3D tilt angle for Home orbs on pointer/touch move */
  orbTiltDeg: number;
  /** Magnetic pointer pull distance (px) on Home 3D orbs */
  orbMagnetPx: number;
  /** Outer ripple burst scale on orb/shutter tap */
  rippleScale: number;
  /** Reactive ambient ember surge intensity (0..1) */
  emberBurstStrength: number;
  /** Ratio of ambient embers shown (0..1) */
  emberRatio: number;
  /** Multiplier for ambient ember animation duration (higher = slower/calmer) */
  emberSpeedScale: number;
  /** Whether continuous ember drift & breathing aura are active */
  embersActive: boolean;
  /** Splash intro choreography timings (~3.2s total at Level 5) */
  splashHoldMs: number;
  splashFadeMs: number;
  splashRevealSec: number;
  splashRotateDeg: number;
}

export const MOTION_PROFILES: Record<MotionLevel, MotionProfile> = {
  1: {
    level: 1,
    label: 'Minimal',
    description: 'Near-instant transitions with quiet static light.',
    ease: [0.25, 0.1, 0.25, 1],
    screenSlideX: 0,
    screenDuration: 0.09,
    curtainInMs: 28,
    curtainOutSec: 0.052,
    cardSlideY: 0,
    cardDuration: 0.09,
    staggerSec: 0,
    drawerSlideY: 8,
    accordionDuration: 0.1,
    spring: { type: 'tween', duration: 0.1, ease: 'easeOut' },
    orbSpring: { type: 'tween', duration: 0.11, ease: 'easeOut' },
    hoverLiftY: 0,
    hoverScale: 1,
    pressScale: 0.98,
    pressY: 1,
    orbTiltDeg: 0,
    orbMagnetPx: 0,
    rippleScale: 1,
    emberBurstStrength: 0,
    emberRatio: 0.22,
    emberSpeedScale: 2.2,
    embersActive: false,
    splashHoldMs: 1850,
    splashFadeMs: 260,
    splashRevealSec: 0.45,
    splashRotateDeg: 0,
  },
  2: {
    level: 2,
    label: 'Calm',
    description: 'Ultra-fast fades, gentle springs, and calm embers.',
    ease: [0.22, 1, 0.36, 1],
    screenSlideX: 8,
    screenDuration: 0.12,
    curtainInMs: 38,
    curtainOutSec: 0.068,
    cardSlideY: 6,
    cardDuration: 0.13,
    staggerSec: 0.01,
    drawerSlideY: 16,
    accordionDuration: 0.13,
    spring: { type: 'spring', stiffness: 620, damping: 38, mass: 0.56 },
    orbSpring: { type: 'spring', stiffness: 540, damping: 32, mass: 0.64 },
    hoverLiftY: -2,
    hoverScale: 1.02,
    pressScale: 0.96,
    pressY: 2,
    orbTiltDeg: 6,
    orbMagnetPx: 3,
    rippleScale: 1.32,
    emberBurstStrength: 0.35,
    emberRatio: 0.44,
    emberSpeedScale: 1.35,
    embersActive: true,
    splashHoldMs: 2560,
    splashFadeMs: 420,
    splashRevealSec: 0.78,
    splashRotateDeg: 8,
  },
  3: {
    level: 3,
    label: 'Balanced',
    description: 'Crisp sub-150ms navigation and snappy 3D touch.',
    ease: [0.22, 1, 0.36, 1],
    screenSlideX: 11,
    screenDuration: 0.14,
    curtainInMs: 44,
    curtainOutSec: 0.076,
    cardSlideY: 9,
    cardDuration: 0.15,
    staggerSec: 0.014,
    drawerSlideY: 22,
    accordionDuration: 0.15,
    spring: { type: 'spring', stiffness: 600, damping: 35, mass: 0.58 },
    orbSpring: { type: 'spring', stiffness: 520, damping: 29, mass: 0.66 },
    hoverLiftY: -4,
    hoverScale: 1.032,
    pressScale: 0.945,
    pressY: 2.5,
    orbTiltDeg: 10,
    orbMagnetPx: 6,
    rippleScale: 1.46,
    emberBurstStrength: 0.58,
    emberRatio: 0.66,
    emberSpeedScale: 1.12,
    embersActive: true,
    splashHoldMs: 2680,
    splashFadeMs: 520,
    splashRevealSec: 0.92,
    splashRotateDeg: 12,
  },
  4: {
    level: 4,
    label: 'Fluid',
    description: 'Instant smooth fades, magnetic tilt, and glowing ripples.',
    ease: [0.16, 1, 0.3, 1],
    screenSlideX: 13,
    screenDuration: 0.16,
    curtainInMs: 48,
    curtainOutSec: 0.082,
    cardSlideY: 11,
    cardDuration: 0.17,
    staggerSec: 0.018,
    drawerSlideY: 28,
    accordionDuration: 0.17,
    spring: { type: 'spring', stiffness: 580, damping: 33, mass: 0.6 },
    orbSpring: { type: 'spring', stiffness: 500, damping: 27, mass: 0.68 },
    hoverLiftY: -5.5,
    hoverScale: 1.044,
    pressScale: 0.93,
    pressY: 3,
    orbTiltDeg: 14,
    orbMagnetPx: 8.5,
    rippleScale: 1.62,
    emberBurstStrength: 0.8,
    emberRatio: 0.86,
    emberSpeedScale: 1.0,
    embersActive: true,
    splashHoldMs: 2680,
    splashFadeMs: 520,
    splashRevealSec: 1.02,
    splashRotateDeg: 16,
  },
  5: {
    level: 5,
    label: 'Cinematic',
    description: '3.2s launch reveal with fast, silky-smooth page motion.',
    ease: [0.16, 1, 0.3, 1],
    screenSlideX: 14,
    screenDuration: 0.14,
    curtainInMs: 36,
    curtainOutSec: 0.065,
    cardSlideY: 11,
    cardDuration: 0.15,
    staggerSec: 0.014,
    drawerSlideY: 30,
    accordionDuration: 0.15,
    spring: { type: 'spring', stiffness: 580, damping: 32, mass: 0.58 },
    orbSpring: { type: 'spring', stiffness: 500, damping: 26, mass: 0.64 },
    hoverLiftY: -7,
    hoverScale: 1.055,
    pressScale: 0.915,
    pressY: 3.5,
    orbTiltDeg: 17,
    orbMagnetPx: 11,
    rippleScale: 1.78,
    emberBurstStrength: 1,
    emberRatio: 1,
    emberSpeedScale: 0.92,
    embersActive: true,
    splashHoldMs: 2680,
    splashFadeMs: 520,
    splashRevealSec: 1.1,
    splashRotateDeg: 18,
  },
};

export function getMotionProfile(level: MotionLevel): MotionProfile {
  return MOTION_PROFILES[level] ?? MOTION_PROFILES[5];
}

/**
 * Returns crisp, GPU-only (transform + opacity) directional slide props for screens.
 */
export function getScreenSlideMotion(
  level: MotionLevel,
  direction: NavigationDirection = 'forward'
) {
  const m = getMotionProfile(level);
  const sign = direction === 'back' ? -1 : direction === 'forward' ? 1 : 0;
  const offsetX = sign * m.screenSlideX;

  return {
    initial: {
      opacity: 0,
      x: offsetX,
    },
    animate: {
      opacity: 1,
      x: 0,
    },
    exit: {
      opacity: 0,
      x: -offsetX * 0.45,
    },
    transition: {
      duration: Math.min(m.screenDuration, 0.14),
      ease: m.ease,
    },
  };
}
