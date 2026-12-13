import { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Download, Share } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWA';
import { playMicroTick, playTapFeedback } from '../lib/feedback';

interface PWAInstallButtonProps {
  soundEnabled: boolean;
}

export default function PWAInstallButton({ soundEnabled }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <div className="flex items-center gap-2 text-[0.82rem] font-medium text-emerald-600 dark:text-emerald-400">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>Installed for Offline Use</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <motion.button
        type="button"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.96, y: 2 }}
        transition={{ type: 'spring', stiffness: 460, damping: 24 }}
        onPointerEnter={() => playMicroTick(soundEnabled)}
        onClick={() => {
          playTapFeedback(soundEnabled);
          void install();
        }}
        className="btn-3d-emerald min-h-[44px] px-4 py-2 rounded-xl text-white font-display font-semibold text-[0.84rem] flex items-center gap-2 cursor-pointer whitespace-nowrap"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install Offline App</span>
      </motion.button>
    );
  }

  if (isIOS) {
    return (
      <>
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.96, y: 2 }}
          transition={{ type: 'spring', stiffness: 460, damping: 24 }}
          onPointerEnter={() => playMicroTick(soundEnabled)}
          onClick={() => {
            playTapFeedback(soundEnabled);
            setShowIOSGuide(true);
          }}
          className="pill-3d min-h-[44px] px-3.5 py-2 rounded-xl text-[var(--txt)] font-display font-semibold text-[0.82rem] flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <Share className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>Install on iOS</span>
        </motion.button>

        {showIOSGuide && (
          <div
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-5"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="card-3d w-full max-w-[340px] rounded-[24px] p-6 text-left space-y-4"
            >
              <h3 className="font-display text-[1.12rem] font-bold text-[var(--txt)]">
                Install Expiry Check on iPhone
              </h3>
              <ol className="space-y-2 text-[0.88rem] leading-relaxed text-[var(--mut)] list-decimal pl-5">
                <li>
                  Tap the <strong className="text-[var(--txt)]">Share</strong> button in Safari.
                </li>
                <li>
                  Scroll down and tap{' '}
                  <strong className="text-[var(--txt)]">Add to Home Screen</strong>.
                </li>
                <li>Open from your Home Screen anytime, even completely offline.</li>
              </ol>
              <button
                type="button"
                onClick={() => {
                  playTapFeedback(soundEnabled);
                  setShowIOSGuide(false);
                }}
                className="btn-3d-emerald w-full min-h-[44px] rounded-xl text-white font-display font-semibold text-[0.9rem] cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <span className="text-[0.78rem] font-medium text-[var(--mut)]">
      Cached for Offline Use
    </span>
  );
}
