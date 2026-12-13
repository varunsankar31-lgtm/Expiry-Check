import { motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { useNavigation, usePreferences } from '../../context/AppContext';
import { playMicroTick, playTapFeedback } from '../../lib/feedback';
import { getMotionProfile } from '../../lib/motion';

export default function ExitedModule() {
  const { soundEnabled, motionLevel } = usePreferences();
  const { navigate } = useNavigation();
  const m = getMotionProfile(motionLevel);

  return (
    <motion.div
      key="exited"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: m.screenDuration, ease: m.ease }}
      style={{ willChange: 'opacity' }}
      className="fixed inset-0 z-10 flex flex-col items-center justify-center bg-transparent text-white px-6 text-center gap-6"
    >
      <div className="card-3d relative z-10 w-18 h-18 rounded-2xl flex items-center justify-center">
        <ShieldCheck className="w-9 h-9 text-yellow-300 drop-shadow-[0_2px_10px_rgba(250,204,21,0.45)]" />
      </div>
      <div className="relative z-10 space-y-2 max-w-[320px]">
        <h1 className="font-display text-[1.45rem] font-bold tracking-tight text-white">
          Expiry Check Closed
        </h1>
        <p className="text-[0.9rem] text-yellow-300 leading-relaxed font-medium">
          You must review and accept the Safety &amp; AI Disclaimer before using the scanner.
          Built via vibe coding with Gemini AI.
        </p>
      </div>
      <motion.button
        type="button"
        whileHover={{ scale: m.hoverScale }}
        whileTap={{ scale: m.pressScale, y: m.pressY }}
        transition={m.spring}
        onPointerEnter={() => playMicroTick(soundEnabled)}
        onClick={() => {
          playTapFeedback(soundEnabled);
          navigate('splash', 'neutral');
        }}
        className="btn-3d-emerald relative z-10 min-h-[50px] px-7 rounded-xl text-white font-display font-semibold text-[0.94rem] cursor-pointer"
      >
        Reopen App
      </motion.button>
    </motion.div>
  );
}
