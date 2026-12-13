import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Check, ChevronDown, Copy, Mail } from 'lucide-react';
import {
  playDrawerFeedback,
  playMicroTick,
  playTapFeedback,
  playToggleFeedback,
} from '../lib/feedback';
import {
  getMotionProfile,
  getScreenSlideMotion,
  triggerInteractionPulse,
} from '../lib/motion';
import type { MotionLevel, NavigationDirection } from '../types';

interface QAScreenProps {
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  direction: NavigationDirection;
  onBack: () => void;
}

const CONTACT_EMAIL = 'i.am.random.guy.12345@gmail.com';

interface QAEntry {
  id: string;
  question: string;
  intro?: string;
  steps?: string[];
  disclaimerTone?: boolean;
}

const QA_ITEMS: QAEntry[] = [
  {
    id: 'how-to-scan',
    question: 'How to scan a product (Step-by-Step)',
    steps: [
      'Open Scanner from the Home screen and allow camera access when prompted. Frame the printed date or label inside the green guide brackets.',
      'Tap the center Camera Shutter button to capture a crisp snapshot, or tap the gallery button on the right to upload an existing photo.',
      'The app reads the printed dates and calculates a clear verdict: Looks OK, Expired, or Couldn’t verify.',
      'Tap the bottom Reasoning drawer to inspect the exact dates used and tap Save to Library to keep it on your device. Tap the back arrow or anywhere outside the verdict to scan again.',
    ],
  },
  {
    id: 'timeline',
    question: 'How does shelf life & PAO expiry work?',
    steps: [
      'If a printed expiry date (EXP / Best Before) is found, Expiry Check compares it directly against today’s date.',
      'If only a manufacturing date (MFG) and shelf life (such as 24 months) are found, the app calculates the exact expiry date for you.',
      'If a Period After Opening symbol (PAO, like 6M or 12M) is found on skincare or cosmetics, the app asks "When did you open it?" with a simple date picker and calculates from that date.',
    ],
  },
  {
    id: 'daily-limit',
    question: 'How does the daily AI scan limit work?',
    steps: [
      'Each day includes 7 completed AI scans to keep scanning fast and reliable.',
      'Once all 7/7 scans are used, scanning pauses for the rest of the day and resets automatically at midnight.',
      'Your saved Library, Settings, and Q&A remain completely available even after reaching the daily limit.',
    ],
  },
  {
    id: 'offline-mode',
    question: 'What works offline without internet?',
    steps: [
      'Open Settings → About → Install Offline App to save Expiry Check directly to your device.',
      'Your saved Library, appearance settings, sound & vibration preferences, and Q&A guide all work 100% offline with zero internet.',
      'An internet connection is only needed when scanning a new label with AI.',
    ],
  },
  {
    id: 'storage',
    question: 'Where are my saved items stored?',
    intro:
      "Saved items stay on your phone. When you scan, the photo is sent to Google's Gemini AI to read the label, and nothing else leaves your device.",
  },
  {
    id: 'accuracy',
    question: 'Is AI 100% accurate? (Safety Disclaimer)',
    disclaimerTone: true,
    intro:
      'No. Glare, curved packaging, faded ink, or low light can cause AI to misread a number. Always double-check the printed date yourself and physically inspect smell, texture, seal, and appearance before consuming food or applying skincare and medicine. Do not rely solely on this app for health or safety decisions. Built via vibe coding with Gemini AI.',
  },
];

export default function QAScreen({
  soundEnabled,
  motionLevel,
  direction,
  onBack,
}: QAScreenProps) {
  const m = getMotionProfile(motionLevel);
  const screenMotion = getScreenSlideMotion(motionLevel, direction);
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const toggleItem = (id: string) => {
    const opening = !openIds[id];
    playDrawerFeedback(opening, soundEnabled);
    if (opening) triggerInteractionPulse('emerald');
    setOpenIds((prev) => ({
      ...prev,
      [id]: opening,
    }));
  };

  const handleCopyEmail = async () => {
    playToggleFeedback(soundEnabled);
    triggerInteractionPulse('emerald');
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.div
      key="qa"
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
          Q&amp;A
        </h1>
      </header>

      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto library-scroll px-5 pb-14">
        <div className="w-full max-w-[640px] mx-auto space-y-3.5 pt-1">
          {QA_ITEMS.map((item, idx) => {
            const isOpen = Boolean(openIds[item.id]);
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: m.cardSlideY }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: Math.min(idx * m.staggerSec, 0.24),
                  duration: m.cardDuration,
                  ease: m.ease,
                }}
                style={{ willChange: 'transform, opacity' }}
                className="card-3d card-3d-pressable rounded-[20px] overflow-hidden"
              >
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.99 }}
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="w-full min-h-[68px] px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-400"
                >
                  <span
                    className={`font-display text-[1rem] sm:text-[1.08rem] font-semibold tracking-[-0.015em] leading-snug ${
                      item.disclaimerTone
                        ? 'text-amber-700 dark:text-yellow-300'
                        : 'text-[var(--txt)]'
                    }`}
                  >
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                      isOpen
                        ? item.disclaimerTone
                          ? 'rotate-180 text-amber-600 dark:text-yellow-300'
                          : 'rotate-180 text-emerald-600 dark:text-emerald-400'
                        : 'text-[var(--mut)]'
                    }`}
                  />
                </motion.button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: m.accordionDuration, ease: m.ease }}
                      style={{ willChange: 'transform, opacity' }}
                    >
                      <div className="mx-5 sm:mx-6 border-t border-slate-200/80 dark:border-white/10" />
                      <div className="px-5 sm:px-6 pt-3.5 pb-5 space-y-2.5">
                        {item.intro && (
                          <p
                            className={`text-[0.9rem] leading-[1.6] ${
                              item.disclaimerTone
                                ? 'text-amber-800 dark:text-yellow-200 font-medium'
                                : 'text-[var(--mut)]'
                            }`}
                          >
                            {item.intro}
                          </p>
                        )}
                        {item.steps && (
                          <ol className="space-y-2 text-[0.9rem] leading-[1.55] text-[var(--mut)] list-decimal pl-5 marker:font-semibold marker:text-emerald-600 dark:marker:text-emerald-400">
                            {item.steps.map((step, sIdx) => (
                              <li key={sIdx}>{step}</li>
                            ))}
                          </ol>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}

          {/* Contact Support Card */}
          <motion.section
            initial={{ opacity: 0, y: m.cardSlideY }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: m.staggerSec * 4, duration: m.cardDuration, ease: m.ease }}
            aria-label="Contact Support"
            className="card-3d rounded-[22px] p-5 sm:p-6 space-y-4 mt-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="track-3d w-11 h-11 rounded-xl flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-[1.06rem] font-bold text-[var(--txt)]">
                  Contact Anytime
                </h2>
                <p className="mt-0.5 text-[0.84rem] text-[var(--mut)] leading-snug">
                  Questions, feedback, or support? Reach out via email:
                </p>
                <p className="mt-1.5 font-display text-[0.92rem] font-semibold text-emerald-700 dark:text-emerald-300 break-all">
                  {CONTACT_EMAIL}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <motion.a
                href={`mailto:${CONTACT_EMAIL}?subject=Expiry%20Check%20Support`}
                whileHover={{ scale: m.hoverScale, y: m.hoverLiftY * 0.3 }}
                whileTap={{ scale: m.pressScale, y: m.pressY }}
                transition={m.spring}
                onPointerEnter={() => playMicroTick(soundEnabled)}
                onClick={() => {
                  playTapFeedback(soundEnabled);
                  triggerInteractionPulse('emerald');
                }}
                className="btn-3d-emerald min-h-[46px] px-4 rounded-xl text-white font-display font-semibold text-[0.86rem] flex items-center justify-center gap-2 cursor-pointer no-underline"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Send Email</span>
              </motion.a>

              <motion.button
                type="button"
                whileHover={{ scale: m.hoverScale, y: m.hoverLiftY * 0.3 }}
                whileTap={{ scale: m.pressScale, y: m.pressY }}
                transition={m.spring}
                onPointerEnter={() => playMicroTick(soundEnabled)}
                onClick={() => void handleCopyEmail()}
                className="pill-3d min-h-[46px] px-4 rounded-xl text-[var(--txt)] font-display font-semibold text-[0.86rem] flex items-center justify-center gap-2 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Email Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Copy Email</span>
                  </>
                )}
              </motion.button>
            </div>
          </motion.section>

          {/* Yellow Disclaimer Footer */}
          <p className="pt-2 text-center text-[0.76rem] font-medium leading-snug text-amber-700 dark:text-yellow-300 text-balance">
            Disclaimer: AI may make mistakes — always verify printed expiry labels and physically
            inspect products before use. Built via vibe coding with Gemini AI.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
