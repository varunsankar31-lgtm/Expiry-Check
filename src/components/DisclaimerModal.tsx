import { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldAlert } from 'lucide-react';
import { playMicroTick, playTapFeedback } from '../lib/feedback';
import { getMotionProfile } from '../lib/motion';
import type { MotionLevel } from '../types';

interface DisclaimerModalProps {
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  reviewMode?: boolean;
  onAgree: () => void;
  onExit: () => void;
}

export default function DisclaimerModal({
  soundEnabled,
  motionLevel,
  reviewMode = false,
  onAgree,
  onExit,
}: DisclaimerModalProps) {
  const m = getMotionProfile(motionLevel);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <motion.div
      key="disclaimer"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: m.screenDuration, ease: m.ease }}
      onClick={reviewMode ? () => {
        playTapFeedback(soundEnabled);
        onExit();
      } : undefined}
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto ${
        reviewMode ? 'bg-black/75 backdrop-blur-sm' : 'bg-transparent'
      }`}
    >
      <motion.div
        initial={{ opacity: 0, scale: motionLevel === 1 ? 1 : 0.94, y: m.cardSlideY }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: motionLevel === 1 ? 1 : 0.96, y: m.cardSlideY * 0.5 }}
        transition={{ duration: m.cardDuration, ease: m.ease }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="disclaimer-title"
        style={{ willChange: 'transform, opacity' }}
        className="relative z-10 w-full max-w-[404px] max-h-[90dvh] overflow-y-auto library-scroll rounded-[26px] bg-gradient-to-b from-[#161d1a] via-[#101412] to-[#0A0A0A] border border-white/10 shadow-[0_24px_60px_rgba(0,0,0,0.85)] px-5 py-6 sm:px-7 sm:py-7 text-[#f5f9f7] flex flex-col"
      >
        {/* Recessed 3D Emblem Housing */}
        <div className="mx-auto mb-4 p-1.5 rounded-[20px] bg-black/50 border border-white/8 shrink-0">
          <div className="w-[68px] h-[68px] rounded-[15px] overflow-hidden flex items-center justify-center bg-[#0A0A0A] border border-white/10 shadow-[0_8px_18px_rgba(0,0,0,0.75)]">
            {!imgFailed ? (
              <img
                src={`${import.meta.env.BASE_URL}assets/images/disclaimer_warning_shield.jpg`}
                alt="Safety disclaimer warning shield"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover scale-110"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-amber-400/50 flex items-center justify-center">
                <ShieldAlert className="w-9 h-9 text-amber-300" />
              </div>
            )}
          </div>
        </div>

        <h2
          id="disclaimer-title"
          className="font-display text-center text-[1.22rem] sm:text-[1.32rem] font-bold tracking-[-0.02em] text-yellow-300 mb-3.5 text-balance leading-snug"
        >
          Important Safety &amp; AI Disclaimer
        </h2>

        <p className="text-[0.9rem] leading-[1.58] text-yellow-200/95 mb-3.5">
          This app uses Artificial Intelligence to read labels and estimate expiry dates. AI is not
          100% accurate and can misread text, lighting, or packaging.
        </p>

        <ul className="space-y-2.5 text-[0.875rem] leading-[1.55] text-yellow-200/95 mb-4 pl-4 list-disc marker:text-yellow-400">
          <li>
            Always use your own judgment, common sense, and physical inspection (smell, texture,
            appearance) before consuming food or applying cosmetics/medicine.
          </li>
          <li>Do not rely solely on this tool for health or safety decisions.</li>
          <li>
            By continuing, you agree to our Terms of Service and accept full personal
            responsibility.
          </li>
        </ul>

        <p className="text-[0.82rem] font-semibold leading-snug text-yellow-300 text-center mb-5 px-2">
          Built via vibe coding with Gemini AI.
        </p>

        <div className="flex flex-col gap-3 mt-auto">
          {reviewMode ? (
            <motion.button
              type="button"
              whileHover={{ scale: m.hoverScale }}
              whileTap={{ scale: m.pressScale, y: m.pressY }}
              transition={m.spring}
              onPointerEnter={() => playMicroTick(soundEnabled)}
              onClick={() => {
                playTapFeedback(soundEnabled);
                onExit();
              }}
              className="btn-3d-emerald w-full min-h-[50px] px-4 py-2.5 rounded-xl text-white font-display font-semibold text-[0.95rem] tracking-[-0.01em] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
            >
              Close
            </motion.button>
          ) : (
            <>
              <motion.button
                type="button"
                whileHover={{ scale: m.hoverScale }}
                whileTap={{ scale: m.pressScale, y: m.pressY }}
                transition={m.spring}
                onPointerEnter={() => playMicroTick(soundEnabled)}
                onClick={() => {
                  playTapFeedback(soundEnabled);
                  onAgree();
                }}
                className="btn-3d-emerald w-full min-h-[50px] px-4 py-2.5 rounded-xl text-white font-display font-semibold text-[0.95rem] tracking-[-0.01em] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                I Understand &amp; Agree
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: m.hoverScale }}
                whileTap={{ scale: m.pressScale, y: m.pressY }}
                transition={m.spring}
                onPointerEnter={() => playMicroTick(soundEnabled)}
                onClick={() => {
                  playTapFeedback(soundEnabled);
                  onExit();
                }}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-b from-[#1a221f] to-[#111715] hover:from-[#212b27] hover:to-[#151d1a] border border-white/10 text-slate-200 font-display font-semibold text-[0.92rem] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
              >
                Exit
              </motion.button>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
