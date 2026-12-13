import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import {
  playHeavyTransitionFeedback,
  playStartupChime,
} from '../lib/feedback';
import { getMotionProfile, triggerInteractionPulse } from '../lib/motion';
import type { MotionLevel } from '../types';

interface SplashScreenProps {
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  onComplete: () => void;
}

/**
 * Extended ~3.2-Second Cinematic 3D Shield Reveal Intro (at Motion Level 5)
 * Features minimal luxury emerald embers, perspective-tilted 3D titanium
 * bezel reveal, counter-rotating orbital precision rings, specular glass sheen,
 * synchronized hairline progress sweep, and a velvety weighted obsidian fade-out.
 * Automatically scales across Motion Levels 1 through 5 and renders
 * consistently regardless of Light or Dark theme.
 */
export default function SplashScreen({
  soundEnabled,
  motionLevel,
  onComplete,
}: SplashScreenProps) {
  const m = getMotionProfile(motionLevel);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [fadingToBlack, setFadingToBlack] = useState(false);

  const imgRef = useRef<HTMLImageElement | null>(null);
  const completedRef = useRef(false);
  const mountedAtRef = useRef<number>(Date.now());
  const holdTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Detect already-cached image on first paint so there is zero pop-in delay
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setImgLoaded(true);
    }
  }, []);

  const triggerSmoothFadeOut = useCallback(
    (isManualSkip = false) => {
      if (completedRef.current) return;
      // Ignore accidental touches during the first 650ms of the reveal
      if (isManualSkip && Date.now() - mountedAtRef.current < 650) {
        return;
      }
      completedRef.current = true;
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      if (pulseTimerRef.current) {
        window.clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
      playHeavyTransitionFeedback(soundEnabled);
      setFadingToBlack(true);
      fadeTimerRef.current = window.setTimeout(() => {
        onCompleteRef.current();
      }, m.splashFadeMs);
    },
    [m.splashFadeMs, soundEnabled]
  );

  useEffect(() => {
    mountedAtRef.current = Date.now();
    completedRef.current = false;
    setFadingToBlack(false);

    playStartupChime(soundEnabled);

    // Mid-reveal luxury ember shimmer pulse as the shield locks into focus
    if (motionLevel >= 3) {
      pulseTimerRef.current = window.setTimeout(() => {
        triggerInteractionPulse('emerald');
      }, Math.round(m.splashRevealSec * 720));
    }

    holdTimerRef.current = window.setTimeout(() => {
      triggerSmoothFadeOut(false);
    }, m.splashHoldMs);

    return () => {
      if (holdTimerRef.current) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      if (pulseTimerRef.current) {
        window.clearTimeout(pulseTimerRef.current);
        pulseTimerRef.current = null;
      }
      if (fadeTimerRef.current) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
    };
  }, [m.splashHoldMs, m.splashRevealSec, motionLevel, soundEnabled, triggerSmoothFadeOut]);

  return (
    <div
      onClick={() => triggerSmoothFadeOut(true)}
      className="fixed inset-0 z-30 h-[100dvh] w-screen flex flex-col items-center justify-center gap-7 sm:gap-8 bg-transparent text-white select-none cursor-pointer px-6 overflow-hidden isolate"
      role="button"
      tabIndex={0}
      aria-label="Expiry Check loading, tap to continue"
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') triggerSmoothFadeOut(true);
      }}
    >

      {/* Multi-layered radial spotlight blooming smoothly behind the 3D shield */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.14, scale: 0.72 }}
        animate={{
          opacity: fadingToBlack ? 0 : 0.94,
          scale: fadingToBlack ? 1.16 : 1.04,
        }}
        transition={{ duration: m.splashRevealSec * 1.25, ease: m.ease }}
        className="pointer-events-none absolute w-[320px] h-[320px] sm:w-[420px] sm:h-[420px] rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.28)_0%,rgba(16,185,129,0.08)_46%,transparent_72%)] blur-2xl"
      />

      {/* Expanding resonance halo wave on shield arrival */}
      {motionLevel >= 3 && (
        <motion.div
          aria-hidden="true"
          initial={{ scale: 0.76, opacity: 0 }}
          animate={{ scale: fadingToBlack ? 1.55 : 1.42, opacity: [0, 0.55, 0] }}
          transition={{
            duration: Math.max(1.1, m.splashRevealSec * 1.45),
            delay: 0.2,
            ease: 'easeOut',
          }}
          className="pointer-events-none absolute w-[238px] h-[238px] sm:w-[274px] sm:h-[274px] rounded-full border border-emerald-400/55"
        />
      )}

      {/* 3D Perspective Stage for the Obsidian Titanium Shield Housing */}
      <motion.div
        initial={{
          opacity: 0,
          scale: motionLevel === 1 ? 0.96 : 0.8,
          y: m.cardSlideY + 6,
          rotateX: m.splashRotateDeg,
          transformPerspective: 1100,
        }}
        animate={{
          opacity: fadingToBlack ? 0 : 1,
          scale: fadingToBlack ? 0.94 : 1,
          y: fadingToBlack ? -12 : 0,
          rotateX: fadingToBlack ? -m.splashRotateDeg * 0.45 : 0,
          transformPerspective: 1100,
        }}
        transition={{
          duration: fadingToBlack ? m.splashFadeMs / 1000 : m.splashRevealSec,
          ease: m.ease,
        }}
        className="splash-3d-socket relative z-10 p-3.5 rounded-full flex items-center justify-center w-[236px] h-[236px] sm:w-[274px] sm:h-[274px] shrink-0"
      >
        {/* Breathing emerald halo behind the shield dome */}
        <div
          aria-hidden="true"
          className="aura-breathe absolute inset-3 rounded-full bg-emerald-500/22 blur-xl pointer-events-none"
        />

        {/* Outer precision sweep ring */}
        <svg
          className="splash-ring absolute inset-1.5 w-[calc(100%-12px)] h-[calc(100%-12px)] drop-shadow-[0_0_18px_rgba(16,185,129,0.68)]"
          viewBox="0 0 240 240"
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="splashArcOuter" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ecfdf5" />
              <stop offset="44%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#10b981" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <circle
            cx="120"
            cy="120"
            r="112"
            stroke="rgba(255, 255, 255, 0.09)"
            strokeWidth="3.2"
          />
          <circle
            cx="120"
            cy="120"
            r="112"
            stroke="url(#splashArcOuter)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray="430 280"
          />
        </svg>

        {/* Counter-rotating subtle dashed precision bezel ring */}
        <svg
          className="splash-ring-reverse pointer-events-none absolute inset-[10px] w-[calc(100%-20px)] h-[calc(100%-20px)] opacity-55"
          viewBox="0 0 220 220"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="110"
            cy="110"
            r="104"
            stroke="rgba(110, 231, 183, 0.34)"
            strokeWidth="1.25"
            strokeDasharray="6 14"
          />
        </svg>

        {/* Inner calibrated emerald perimeter trace */}
        <svg
          className="pointer-events-none absolute inset-[16px] w-[calc(100%-32px)] h-[calc(100%-32px)]"
          viewBox="0 0 200 200"
          fill="none"
          aria-hidden="true"
        >
          <motion.circle
            cx="100"
            cy="100"
            r="96"
            stroke="rgba(52, 211, 153, 0.44)"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0.2 }}
            animate={{ pathLength: 1, opacity: fadingToBlack ? 0 : 0.92 }}
            transition={{ duration: m.splashRevealSec * 1.25, ease: m.ease }}
          />
        </svg>

        {/* Sculpted 3D Glass-Ceramic Shield Medallion */}
        <motion.div
          initial={{ scale: motionLevel === 1 ? 1 : 0.88, opacity: 0 }}
          animate={{
            scale: fadingToBlack ? 0.95 : 1,
            opacity: fadingToBlack ? 0 : 1,
          }}
          transition={{
            duration: m.splashRevealSec,
            delay: motionLevel === 1 ? 0 : 0.08,
            ease: m.ease,
          }}
          className="relative z-10 w-[186px] h-[186px] sm:w-[214px] sm:h-[214px] rounded-full overflow-hidden bg-[#070908] border border-white/16 flex items-center justify-center shadow-[0_18px_42px_rgba(0,0,0,0.92),inset_0_2px_7px_rgba(255,255,255,0.22)]"
        >
          {/* Overhead specular dome catchlight */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 inset-x-[18%] h-[28%] rounded-full bg-gradient-to-b from-white/28 to-transparent z-20"
          />

          {/* Diagonal luxury glass light sheen */}
          {motionLevel >= 2 && (
            <span
              aria-hidden="true"
              className="shield-sheen pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-transparent via-emerald-100/28 to-transparent"
            />
          )}

          {/* Always-ready emerald shield emblem underneath so there is never an empty black circle */}
          <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_38%,#0f2a20_0%,#08120e_58%,#050706_100%)]">
            <div className="w-24 h-24 rounded-3xl bg-gradient-to-b from-emerald-950/90 to-[#0b1311] border border-emerald-400/45 flex items-center justify-center shadow-[0_0_32px_rgba(16,185,129,0.34)]">
              <ShieldCheck className="w-12 h-12 text-emerald-400" strokeWidth={1.8} />
            </div>
          </div>

          {!imgFailed && (
            <img
              ref={imgRef}
              src={`${import.meta.env.BASE_URL}assets/images/splash_phone_shield.jpg`}
              alt="Sculpted emerald verification shield"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="sync"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgFailed(true)}
              className={`relative z-10 w-full h-full object-cover scale-[1.06] transition-opacity duration-200 ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          )}
        </motion.div>
      </motion.div>

      {/* Smooth sliding luxury wordmark + synchronized 3.2s hairline loading bar */}
      <motion.div
        initial={{ opacity: 0, y: Math.max(10, m.cardSlideY * 0.72) }}
        animate={{
          opacity: fadingToBlack ? 0 : 1,
          y: fadingToBlack ? -10 : 0,
        }}
        transition={{
          duration: m.splashRevealSec * 0.9,
          delay: motionLevel === 1 ? 0 : 0.16,
          ease: m.ease,
        }}
        className="relative z-10 flex flex-col items-center gap-3.5 text-center"
      >
        <h1 className="font-display text-[2.02rem] sm:text-[2.34rem] font-bold tracking-[-0.025em] text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.88)] text-balance">
          Expiry Check
        </h1>

        <div className="relative h-[3px] w-28 rounded-full bg-white/10 overflow-hidden">
          <motion.span
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: Math.max(0.55, (m.splashHoldMs - 100) / 1000),
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{ transformOrigin: 'left center' }}
            className="block h-full w-full rounded-full bg-gradient-to-r from-emerald-500/75 via-emerald-300 to-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.85)]"
          />
        </div>
      </motion.div>

      {/* Velvety weighted obsidian fade-out curtain */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: fadingToBlack ? 1 : 0 }}
        transition={{ duration: m.splashFadeMs / 1000, ease: [0.4, 0, 0.2, 1] }}
        className="pointer-events-none fixed inset-0 z-40 bg-[#020303]"
      />
    </div>
  );
}
