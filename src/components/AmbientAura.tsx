import { memo, useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  getMotionProfile,
  INTERACTION_PULSE_EVENT,
  type InteractionPulseKind,
} from '../lib/motion';
import type { MotionLevel, ThemeMode } from '../types';

export type AuraVariant = 'emerald' | 'safe' | 'danger' | 'amber';

interface AmbientAuraProps {
  variant?: AuraVariant;
  intensity?: 'normal' | 'strong';
  density?: 'standard' | 'home' | 'luxury';
  motionLevel?: MotionLevel;
  theme?: ThemeMode;
}

interface EmberSpec {
  id: string;
  side: 'left' | 'right';
  offsetPct: number;
  topPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
  peakOpacity: number;
  anchored?: boolean;
}

interface PaletteEntry {
  edge: string;
  rimLine: string;
  emberCore: string;
  emberGlow: string;
  pulseEdge: string;
  pulseRail: string;
}

const DARK_PALETTES: Record<AuraVariant, PaletteEntry> = {
  emerald: {
    edge: 'rgba(16, 185, 129, 0.14)',
    rimLine: 'rgba(16, 185, 129, 0.24)',
    emberCore: '#a7f3d0',
    emberGlow: 'rgba(16, 185, 129, 0.72)',
    pulseEdge: 'rgba(16, 185, 129, 0.18)',
    pulseRail: 'rgba(110, 231, 183, 0.42)',
  },
  safe: {
    edge: 'rgba(16, 185, 129, 0.26)',
    rimLine: 'rgba(52, 211, 153, 0.38)',
    emberCore: '#d1fae5',
    emberGlow: 'rgba(16, 185, 129, 0.78)',
    pulseEdge: 'rgba(52, 211, 153, 0.24)',
    pulseRail: 'rgba(167, 243, 208, 0.5)',
  },
  danger: {
    edge: 'rgba(239, 68, 68, 0.28)',
    rimLine: 'rgba(248, 113, 113, 0.38)',
    emberCore: '#fecaca',
    emberGlow: 'rgba(239, 68, 68, 0.78)',
    pulseEdge: 'rgba(248, 113, 113, 0.24)',
    pulseRail: 'rgba(254, 202, 202, 0.5)',
  },
  amber: {
    edge: 'rgba(245, 158, 11, 0.25)',
    rimLine: 'rgba(245, 158, 11, 0.36)',
    emberCore: '#fde68a',
    emberGlow: 'rgba(245, 158, 11, 0.72)',
    pulseEdge: 'rgba(245, 158, 11, 0.22)',
    pulseRail: 'rgba(253, 230, 138, 0.45)',
  },
};

const LIGHT_PALETTES: Record<AuraVariant, PaletteEntry> = {
  emerald: {
    edge: 'rgba(16, 185, 129, 0.16)',
    rimLine: 'rgba(5, 150, 105, 0.28)',
    emberCore: '#10b981',
    emberGlow: 'rgba(16, 185, 129, 0.42)',
    pulseEdge: 'rgba(16, 185, 129, 0.2)',
    pulseRail: 'rgba(5, 150, 105, 0.38)',
  },
  safe: {
    edge: 'rgba(16, 185, 129, 0.22)',
    rimLine: 'rgba(5, 150, 105, 0.36)',
    emberCore: '#10b981',
    emberGlow: 'rgba(16, 185, 129, 0.45)',
    pulseEdge: 'rgba(16, 185, 129, 0.24)',
    pulseRail: 'rgba(5, 150, 105, 0.44)',
  },
  danger: {
    edge: 'rgba(239, 68, 68, 0.18)',
    rimLine: 'rgba(220, 38, 38, 0.32)',
    emberCore: '#ef4444',
    emberGlow: 'rgba(239, 68, 68, 0.42)',
    pulseEdge: 'rgba(239, 68, 68, 0.2)',
    pulseRail: 'rgba(220, 38, 38, 0.4)',
  },
  amber: {
    edge: 'rgba(245, 158, 11, 0.18)',
    rimLine: 'rgba(217, 119, 6, 0.32)',
    emberCore: '#f59e0b',
    emberGlow: 'rgba(245, 158, 11, 0.4)',
    pulseEdge: 'rgba(245, 158, 11, 0.2)',
    pulseRail: 'rgba(217, 119, 6, 0.38)',
  },
};

const LUXURY_MINIMAL_EMBERS: EmberSpec[] = [
  { id: 'lx1', side: 'left', offsetPct: 3.4, topPct: 82, sizePx: 3.2, durationSec: 8.6, delaySec: -1.4, driftPx: 6, peakOpacity: 0.85 },
  { id: 'lx2', side: 'left', offsetPct: 6.2, topPct: 54, sizePx: 2.5, durationSec: 9.8, delaySec: -4.2, driftPx: -4, peakOpacity: 0.72 },
  { id: 'lx3', side: 'left', offsetPct: 2.1, topPct: 28, sizePx: 3.6, durationSec: 4.8, delaySec: -0.9, driftPx: 0, peakOpacity: 0.88, anchored: true },
  { id: 'lx4', side: 'left', offsetPct: 8.5, topPct: 68, sizePx: 2.2, durationSec: 10.4, delaySec: -6.1, driftPx: 5, peakOpacity: 0.66 },
  { id: 'lx5', side: 'right', offsetPct: 3.2, topPct: 79, sizePx: 3.2, durationSec: 8.4, delaySec: -2.1, driftPx: -6, peakOpacity: 0.85 },
  { id: 'lx6', side: 'right', offsetPct: 6.4, topPct: 48, sizePx: 2.5, durationSec: 9.6, delaySec: -5.0, driftPx: 4, peakOpacity: 0.72 },
  { id: 'lx7', side: 'right', offsetPct: 2.0, topPct: 24, sizePx: 3.6, durationSec: 5.0, delaySec: -1.8, driftPx: 0, peakOpacity: 0.88, anchored: true },
  { id: 'lx8', side: 'right', offsetPct: 8.2, topPct: 64, sizePx: 2.2, durationSec: 10.2, delaySec: -3.5, driftPx: -5, peakOpacity: 0.66 },
];

const STANDARD_EMBERS: EmberSpec[] = [
  { id: 'l1', side: 'left', offsetPct: 1.6, topPct: 88, sizePx: 3.8, durationSec: 7.2, delaySec: -1.1, driftPx: 7, peakOpacity: 0.95 },
  { id: 'l2', side: 'left', offsetPct: 3.9, topPct: 68, sizePx: 2.6, durationSec: 8.4, delaySec: -4.2, driftPx: -5, peakOpacity: 0.85 },
  { id: 'l3', side: 'left', offsetPct: 2.2, topPct: 45, sizePx: 4.2, durationSec: 6.5, delaySec: -2.5, driftPx: 6, peakOpacity: 0.92 },
  { id: 'l4', side: 'left', offsetPct: 4.8, topPct: 26, sizePx: 2.4, durationSec: 9.0, delaySec: -5.4, driftPx: 4, peakOpacity: 0.78 },
  { id: 'l5', side: 'left', offsetPct: 1.3, topPct: 75, sizePx: 4.6, durationSec: 4.0, delaySec: -0.6, driftPx: 0, peakOpacity: 0.96, anchored: true },
  { id: 'l6', side: 'left', offsetPct: 2.9, topPct: 52, sizePx: 3.2, durationSec: 3.6, delaySec: -2.0, driftPx: 0, peakOpacity: 0.88, anchored: true },
  { id: 'l7', side: 'left', offsetPct: 1.8, topPct: 18, sizePx: 3.6, durationSec: 4.4, delaySec: -1.4, driftPx: 0, peakOpacity: 0.86, anchored: true },
  { id: 'l8', side: 'left', offsetPct: 3.5, topPct: 94, sizePx: 3.0, durationSec: 7.7, delaySec: -6.1, driftPx: 8, peakOpacity: 0.88 },

  { id: 'r1', side: 'right', offsetPct: 1.8, topPct: 85, sizePx: 3.9, durationSec: 6.9, delaySec: -2.2, driftPx: -7, peakOpacity: 0.95 },
  { id: 'r2', side: 'right', offsetPct: 4.2, topPct: 64, sizePx: 2.8, durationSec: 8.2, delaySec: -5.0, driftPx: 5, peakOpacity: 0.85 },
  { id: 'r3', side: 'right', offsetPct: 2.1, topPct: 41, sizePx: 4.1, durationSec: 6.7, delaySec: -0.9, driftPx: -6, peakOpacity: 0.92 },
  { id: 'r4', side: 'right', offsetPct: 4.9, topPct: 22, sizePx: 2.5, durationSec: 9.1, delaySec: -3.6, driftPx: -4, peakOpacity: 0.78 },
  { id: 'r5', side: 'right', offsetPct: 1.4, topPct: 77, sizePx: 4.6, durationSec: 4.2, delaySec: -1.7, driftPx: 0, peakOpacity: 0.96, anchored: true },
  { id: 'r6', side: 'right', offsetPct: 3.1, topPct: 49, sizePx: 3.3, durationSec: 3.7, delaySec: -0.4, driftPx: 0, peakOpacity: 0.88, anchored: true },
  { id: 'r7', side: 'right', offsetPct: 1.7, topPct: 16, sizePx: 3.6, durationSec: 4.6, delaySec: -2.7, driftPx: 0, peakOpacity: 0.86, anchored: true },
  { id: 'r8', side: 'right', offsetPct: 3.8, topPct: 92, sizePx: 3.1, durationSec: 7.4, delaySec: -4.7, driftPx: -8, peakOpacity: 0.88 },
];

const HOME_EXTRA_EMBERS: EmberSpec[] = [
  { id: 'hl1', side: 'left', offsetPct: 6.2, topPct: 88, sizePx: 4.6, durationSec: 6.2, delaySec: -0.5, driftPx: 10, peakOpacity: 0.96 },
  { id: 'hl2', side: 'left', offsetPct: 7.8, topPct: 72, sizePx: 3.0, durationSec: 7.6, delaySec: -3.4, driftPx: -7, peakOpacity: 0.84 },
  { id: 'hl3', side: 'left', offsetPct: 2.8, topPct: 60, sizePx: 4.8, durationSec: 5.9, delaySec: -4.9, driftPx: 9, peakOpacity: 0.94 },
  { id: 'hl4', side: 'left', offsetPct: 6.8, topPct: 36, sizePx: 3.2, durationSec: 8.0, delaySec: -1.9, driftPx: 6, peakOpacity: 0.86 },
  { id: 'hl5', side: 'left', offsetPct: 1.1, topPct: 34, sizePx: 4.6, durationSec: 3.5, delaySec: -1.1, driftPx: 0, peakOpacity: 0.96, anchored: true },
  { id: 'hl6', side: 'left', offsetPct: 4.8, topPct: 82, sizePx: 3.6, durationSec: 4.0, delaySec: -2.7, driftPx: 0, peakOpacity: 0.9, anchored: true },

  { id: 'hr1', side: 'right', offsetPct: 6.1, topPct: 86, sizePx: 4.6, durationSec: 6.4, delaySec: -1.6, driftPx: -10, peakOpacity: 0.96 },
  { id: 'hr2', side: 'right', offsetPct: 7.9, topPct: 70, sizePx: 3.0, durationSec: 7.7, delaySec: -4.2, driftPx: 7, peakOpacity: 0.84 },
  { id: 'hr3', side: 'right', offsetPct: 2.9, topPct: 58, sizePx: 4.8, durationSec: 5.8, delaySec: -2.9, driftPx: -9, peakOpacity: 0.94 },
  { id: 'hr4', side: 'right', offsetPct: 6.9, topPct: 34, sizePx: 3.2, durationSec: 7.9, delaySec: -0.8, driftPx: -6, peakOpacity: 0.86 },
  { id: 'hr5', side: 'right', offsetPct: 1.2, topPct: 32, sizePx: 4.6, durationSec: 3.6, delaySec: -2.2, driftPx: 0, peakOpacity: 0.96, anchored: true },
  { id: 'hr6', side: 'right', offsetPct: 4.9, topPct: 80, sizePx: 3.6, durationSec: 4.2, delaySec: -0.6, driftPx: 0, peakOpacity: 0.9, anchored: true },
];

const AmbientAura = memo(function AmbientAura({
  variant = 'emerald',
  intensity = 'normal',
  density = 'standard',
  motionLevel = 5,
  theme = 'dark',
}: AmbientAuraProps) {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(media.matches);
    sync();
    media.addEventListener?.('change', sync);
    return () => media.removeEventListener?.('change', sync);
  }, []);

  const effectiveMotionLevel: MotionLevel = prefersReducedMotion ? 1 : motionLevel;
  const m = getMotionProfile(effectiveMotionLevel);
  const paletteMap = theme === 'light' ? LIGHT_PALETTES : DARK_PALETTES;
  const colors = paletteMap[variant];
  const baseOpacity = intensity === 'strong' ? 1 : 0.9;
  const emberOpacityScale = theme === 'light' ? 0.55 : 1;

  const pulseCounterRef = useRef(0);
  const pulseTimerRef = useRef<number | null>(null);
  const [pulse, setPulse] = useState<{ id: number; kind: InteractionPulseKind } | null>(null);

  useEffect(() => {
    if (m.emberBurstStrength <= 0 || prefersReducedMotion) {
      setPulse(null);
      return;
    }

    const handlePulse = (event: Event) => {
      const custom = event as CustomEvent<{ kind?: InteractionPulseKind }>;
      const kind: InteractionPulseKind = custom.detail?.kind || variant;
      pulseCounterRef.current += 1;
      const nextId = pulseCounterRef.current;
      setPulse({ id: nextId, kind });

      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
      pulseTimerRef.current = window.setTimeout(() => {
        setPulse((curr) => (curr?.id === nextId ? null : curr));
      }, 420);
    };

    window.addEventListener(INTERACTION_PULSE_EVENT, handlePulse);
    return () => {
      window.removeEventListener(INTERACTION_PULSE_EVENT, handlePulse);
      if (pulseTimerRef.current !== null) {
        window.clearTimeout(pulseTimerRef.current);
      }
    };
  }, [m.emberBurstStrength, prefersReducedMotion, variant]);

  const { baseEmbers, extraHomeEmbers } = useMemo(() => {
    const primaryPool = density === 'luxury' ? LUXURY_MINIMAL_EMBERS : STANDARD_EMBERS;
    const leftBase = primaryPool.filter((e) => e.side === 'left');
    const rightBase = primaryPool.filter((e) => e.side === 'right');
    const basePerSide = Math.max(1, Math.round(leftBase.length * m.emberRatio));

    const leftExtra = HOME_EXTRA_EMBERS.filter((e) => e.side === 'left');
    const rightExtra = HOME_EXTRA_EMBERS.filter((e) => e.side === 'right');
    const extraPerSide = Math.max(1, Math.round(leftExtra.length * m.emberRatio));

    return {
      baseEmbers: [
        ...leftBase.slice(0, basePerSide),
        ...rightBase.slice(0, basePerSide),
      ],
      extraHomeEmbers: [
        ...leftExtra.slice(0, extraPerSide),
        ...rightExtra.slice(0, extraPerSide),
      ],
    };
  }, [density, m.emberRatio]);

  const pulsePalette = pulse ? paletteMap[pulse.kind] : colors;

  const renderEmber = (ember: EmberSpec) => {
    const scaledDuration = Number((ember.durationSec * m.emberSpeedScale).toFixed(2));
    const adjustedPeak = Number((ember.peakOpacity * emberOpacityScale).toFixed(2));
    const style: CSSProperties & Record<string, string | number> = {
      top: `${ember.topPct}%`,
      width: `${ember.sizePx}px`,
      height: `${ember.sizePx}px`,
      backgroundColor: colors.emberCore,
      boxShadow: `0 0 ${ember.sizePx * 1.7}px ${ember.sizePx * 0.55}px ${colors.emberGlow}`,
      opacity: m.embersActive ? undefined : adjustedPeak * 0.65,
      '--ember-dur': `${scaledDuration}s`,
      '--ember-delay': `${ember.delaySec}s`,
      '--ember-drift': `${ember.driftPx}px`,
      '--ember-peak': adjustedPeak,
    };

    if (ember.side === 'left') {
      style.left = `${ember.offsetPct}%`;
    } else {
      style.right = `${ember.offsetPct}%`;
    }

    return (
      <span
        key={ember.id}
        style={style}
        className={`absolute rounded-full ${
          ember.anchored ? 'ember-anchor' : 'ember-particle'
        }`}
      />
    );
  };

  return (
    <div
      aria-hidden="true"
      style={{
        opacity: baseOpacity,
        contain: 'layout style paint',
        transform: 'translateZ(0)',
      }}
      className="pointer-events-none fixed inset-0 z-[1] overflow-hidden"
    >
      {/* Soft fading emerald ambient edge aura (consistent across Dark and Light themes) */}
      <div
        className="aura-breathe absolute inset-y-0 left-0 w-16 sm:w-24"
        style={{
          background: `linear-gradient(to right, ${colors.edge}, transparent)`,
        }}
      />
      <div
        className="aura-breathe absolute inset-y-0 right-0 w-16 sm:w-24"
        style={{
          background: `linear-gradient(to left, ${colors.edge}, transparent)`,
          animationDelay: '1.6s',
        }}
      />

      {/* Precision hairline side light rails */}
      <div
        className="absolute inset-y-10 left-0 w-[1.5px] opacity-65"
        style={{
          background: `linear-gradient(to bottom, transparent, ${colors.rimLine}, transparent)`,
        }}
      />
      <div
        className="absolute inset-y-10 right-0 w-[1.5px] opacity-65"
        style={{
          background: `linear-gradient(to bottom, transparent, ${colors.rimLine}, transparent)`,
        }}
      />

      {/* Gentle GPU edge shimmer on interactions */}
      <AnimatePresence>
        {pulse && m.emberBurstStrength > 0 && !prefersReducedMotion && (
          <motion.div
            key={pulse.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, m.emberBurstStrength * 0.62, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.42, times: [0, 0.28, 1], ease: 'easeOut' }}
            className="pointer-events-none absolute inset-0"
          >
            <motion.div
              initial={{ scaleX: 0.84 }}
              animate={{ scaleX: 1.08 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
              style={{
                transformOrigin: 'left center',
                background: `linear-gradient(to right, ${pulsePalette.pulseEdge}, transparent)`,
              }}
              className="absolute inset-y-0 left-0 w-20 sm:w-28"
            />
            <motion.div
              initial={{ scaleX: 0.84 }}
              animate={{ scaleX: 1.08 }}
              transition={{ duration: 0.42, ease: 'easeOut' }}
              style={{
                transformOrigin: 'right center',
                background: `linear-gradient(to left, ${pulsePalette.pulseEdge}, transparent)`,
              }}
              className="absolute inset-y-0 right-0 w-20 sm:w-28"
            />
            <motion.div
              initial={{ scaleY: 0.42 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              style={{
                background: `linear-gradient(to bottom, transparent, ${pulsePalette.pulseRail}, transparent)`,
              }}
              className="absolute inset-y-6 left-0 w-[1.5px]"
            />
            <motion.div
              initial={{ scaleY: 0.42 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
              style={{
                background: `linear-gradient(to bottom, transparent, ${pulsePalette.pulseRail}, transparent)`,
              }}
              className="absolute inset-y-6 right-0 w-[1.5px]"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary persistent GPU embers */}
      {baseEmbers.map(renderEmber)}

      {/* Extra Home Hub embers faded via GPU opacity without unmounting base layer */}
      {density !== 'luxury' && (
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{ opacity: density === 'home' ? 1 : 0 }}
        >
          {extraHomeEmbers.map(renderEmber)}
        </div>
      )}
    </div>
  );
});

export default AmbientAura;
