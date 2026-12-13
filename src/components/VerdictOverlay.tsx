import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  BookmarkPlus,
  Calendar,
  Check,
  ChevronUp,
  X,
} from 'lucide-react';
import AmbientAura from './AmbientAura';
import {
  playDrawerFeedback,
  playMicroTick,
  playSwipeSaveFeedback,
  playTapFeedback,
  playVerdictFeedback,
} from '../lib/feedback';
import { getMotionProfile, triggerInteractionPulse } from '../lib/motion';
import { getLocalDateKey } from '../lib/preferences';
import { evaluateLabelVerdict } from '../lib/verdict';
import type { MotionLevel, RawLabelExtraction, VerdictStatus } from '../types';

interface VerdictOverlayProps {
  capturedImageUrl: string | null;
  extraction: RawLabelExtraction;
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  onGoHome: () => void;
  onDismiss: () => void;
  onSaveToLibrary: (input: {
    productName: string;
    validUntil: string;
    status: VerdictStatus;
  }) => Promise<void>;
}

export default function VerdictOverlay({
  capturedImageUrl,
  extraction,
  soundEnabled,
  motionLevel,
  onGoHome,
  onDismiss,
  onSaveToLibrary,
}: VerdictOverlayProps) {
  const m = getMotionProfile(motionLevel);
  const todayIso = useMemo(() => getLocalDateKey(), []);
  const [openedDateInput, setOpenedDateInput] = useState(todayIso);
  const [submittedOpenedDate, setSubmittedOpenedDate] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  const verdict = useMemo(
    () => evaluateLabelVerdict(extraction, todayIso, submittedOpenedDate),
    [extraction, todayIso, submittedOpenedDate]
  );

  // Trigger audio/haptic feedback once the final verdict is known (or after PAO date is submitted)
  useEffect(() => {
    if (verdict.needsOpenedDate) return;
    playVerdictFeedback(verdict.status, soundEnabled);
    triggerInteractionPulse(
      verdict.status === 'ok' ? 'safe' : verdict.status === 'expired' ? 'danger' : 'amber'
    );
  }, [verdict.needsOpenedDate, verdict.status, soundEnabled]);

  const handleApplyOpenedDate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!openedDateInput) return;
    playTapFeedback(soundEnabled);
    setSubmittedOpenedDate(openedDateInput);
    setIsSaved(false);
  };

  const handleSaveClick = async () => {
    if (isSaving || isSaved || verdict.needsOpenedDate) return;
    setIsSaving(true);
    try {
      await onSaveToLibrary({
        productName: verdict.productName,
        validUntil: verdict.validUntilMonthYear,
        status: verdict.status,
      });
      playSwipeSaveFeedback(soundEnabled);
      triggerInteractionPulse('safe');
      setIsSaved(true);
    } finally {
      setIsSaving(false);
    }
  };

  const auraVariant =
    verdict.status === 'ok'
      ? 'safe'
      : verdict.status === 'expired'
        ? 'danger'
        : 'amber';

  const circleStyles =
    verdict.status === 'ok'
      ? {
          shell:
            'bg-[radial-gradient(circle_at_30%_18%,rgba(16,185,129,0.28)_0%,rgba(12,34,25,0.92)_38%,rgba(10,10,10,0.95)_100%)] border-[#10B981] shadow-[0_6px_0_#04100b,0_24px_56px_rgba(0,0,0,0.82),0_0_46px_rgba(16,185,129,0.36)]',
          iconColor: 'text-[#10B981]',
          ringColor: 'border-[#10B981]/75',
          badgeText: 'text-[#10B981]',
        }
      : verdict.status === 'expired'
        ? {
            shell:
              'bg-[radial-gradient(circle_at_30%_18%,rgba(239,68,68,0.28)_0%,rgba(42,14,14,0.92)_38%,rgba(10,10,10,0.95)_100%)] border-[#EF4444] shadow-[0_6px_0_#140404,0_24px_56px_rgba(0,0,0,0.82),0_0_46px_rgba(239,68,68,0.38)]',
            iconColor: 'text-[#EF4444]',
            ringColor: 'border-[#EF4444]/75',
            badgeText: 'text-[#EF4444]',
          }
        : {
            shell:
              'bg-[radial-gradient(circle_at_30%_18%,rgba(245,158,11,0.28)_0%,rgba(40,28,10,0.92)_38%,rgba(10,10,10,0.95)_100%)] border-[#F59E0B] shadow-[0_6px_0_#140e04,0_24px_56px_rgba(0,0,0,0.82),0_0_46px_rgba(245,158,11,0.36)]',
            iconColor: 'text-[#F59E0B]',
            ringColor: 'border-[#F59E0B]/75',
            badgeText: 'text-[#F59E0B]',
          };

  return (
    <motion.div
      key="verdict-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: m.screenDuration, ease: m.ease }}
      onClick={() => {
        playTapFeedback(soundEnabled);
        onDismiss();
      }}
      className="fixed inset-0 z-30 flex flex-col justify-between bg-[#0A0A0A]/80 overflow-hidden select-none"
    >
      {/* Translucent captured photo stays clearly visible behind the verdict */}
      {capturedImageUrl && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <img
            src={capturedImageUrl}
            alt=""
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/58 via-black/42 to-black/78" />
        </div>
      )}

      {/* Status-matched soft edge aura */}
      <AmbientAura
        variant={auraVariant}
        intensity="normal"
        density="standard"
        motionLevel={motionLevel}
      />

      {/* Top Bar: Exit arrow to Home + subtle dismiss cue */}
      <div className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 sm:pt-5">
        <motion.button
          type="button"
          whileHover={{ scale: m.hoverScale }}
          whileTap={{ scale: m.pressScale, y: m.pressY }}
          transition={m.spring}
          onPointerEnter={() => playMicroTick(soundEnabled)}
          onClick={(e) => {
            e.stopPropagation();
            playTapFeedback(soundEnabled);
            onGoHome();
          }}
          aria-label="Back to Home"
          className="btn-3d-circle min-w-[44px] min-h-[44px] w-11 h-11 rounded-full text-white flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <ArrowLeft className="w-5 h-5" />
        </motion.button>

        <span className="text-[0.76rem] font-medium text-white/75 bg-black/45 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10">
          Tap outside to scan again
        </span>
      </div>

      {/* Center: PAO Date Picker OR Verdict Circle (NO swipe gestures) */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6">
        {verdict.needsOpenedDate ? (
          <motion.form
            onSubmit={handleApplyOpenedDate}
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: motionLevel === 1 ? 1 : 0.94, y: m.cardSlideY }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={m.spring}
            className="w-full max-w-[360px] rounded-[26px] bg-[#111513]/92 backdrop-blur-xl border border-[#F59E0B]/50 p-6 text-center space-y-4 shadow-[0_24px_56px_rgba(0,0,0,0.82)]"
          >
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#F59E0B]/15 border border-[#F59E0B]/45 flex items-center justify-center text-[#F59E0B]">
              <Calendar className="w-7 h-7" />
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-[1.24rem] font-bold text-white">
                When did you open it?
              </h2>
              <p className="text-[0.84rem] text-slate-300 leading-relaxed">
                Found a <strong className="text-[#F59E0B]">{verdict.paoMonths}M</strong> open-jar
                symbol on <span className="text-white font-medium">{verdict.productName}</span>.
              </p>
            </div>

            <div className="space-y-2 text-left">
              <label
                htmlFor="pao-opened-date"
                className="block text-[0.76rem] font-medium text-slate-300"
              >
                Date opened
              </label>
              <input
                id="pao-opened-date"
                type="date"
                max={todayIso}
                value={openedDateInput}
                onChange={(e) => setOpenedDateInput(e.target.value)}
                required
                className="w-full min-h-[46px] rounded-xl bg-black/55 border border-white/18 px-3.5 py-2 text-[0.94rem] text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-[#10B981]"
              />
            </div>

            <motion.button
              type="submit"
              whileHover={{ scale: m.hoverScale }}
              whileTap={{ scale: m.pressScale, y: m.pressY }}
              transition={m.spring}
              className="btn-3d-emerald w-full min-h-[48px] rounded-xl text-white font-display font-semibold text-[0.94rem] cursor-pointer"
            >
              Calculate Expiry
            </motion.button>
          </motion.form>
        ) : (
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex flex-col items-center"
          >
            <div className="relative flex items-center justify-center">
              {motionLevel >= 2 && (
                <motion.div
                  aria-hidden="true"
                  initial={{ scale: 0.82, opacity: 0.45 }}
                  animate={{ scale: m.rippleScale, opacity: 0 }}
                  transition={{ duration: m.cardDuration * 1.4, ease: 'easeOut' }}
                  className={`pointer-events-none absolute w-[224px] h-[224px] sm:w-[244px] sm:h-[244px] rounded-full border-2 ${circleStyles.ringColor}`}
                />
              )}

              {/* Elevated Verdict Circle */}
              <motion.div
                initial={{
                  scale: motionLevel === 1 ? 0.96 : 0.84,
                  opacity: 0,
                  y: m.cardSlideY,
                }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                transition={m.orbSpring}
                className={`relative flex flex-col items-center justify-center w-[224px] h-[224px] sm:w-[244px] sm:h-[244px] rounded-full backdrop-blur-md border-[2px] px-5 overflow-hidden ${circleStyles.shell}`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 inset-x-[19%] h-[26%] rounded-full bg-gradient-to-b from-white/20 to-transparent"
                />

                {verdict.status === 'ok' ? (
                  <Check
                    className={`relative z-10 w-14 h-14 sm:w-16 sm:h-16 ${circleStyles.iconColor}`}
                    strokeWidth={3}
                  />
                ) : verdict.status === 'expired' ? (
                  <X
                    className={`relative z-10 w-14 h-14 sm:w-16 sm:h-16 ${circleStyles.iconColor}`}
                    strokeWidth={3}
                  />
                ) : (
                  <AlertTriangle
                    className={`relative z-10 w-13 h-13 sm:w-14 sm:h-14 ${circleStyles.iconColor}`}
                    strokeWidth={2.4}
                  />
                )}

                <p className="relative z-10 mt-2 font-display text-[1.28rem] sm:text-[1.4rem] font-bold tracking-[-0.015em] text-white text-center leading-tight text-balance">
                  {verdict.label}
                </p>

                {verdict.subline ? (
                  <p className="relative z-10 mt-1 text-[0.76rem] font-medium text-white/80 text-center leading-snug">
                    {verdict.subline}
                  </p>
                ) : verdict.dates.validUntil !== 'Unavailable' ? (
                  <p className="relative z-10 mt-1 text-[0.78rem] font-medium text-white/80 tabular-nums text-center">
                    Until {verdict.dates.validUntil}
                  </p>
                ) : null}
              </motion.div>
            </div>

            {/* Required quiet note directly under verdict circle */}
            <p className="mt-3.5 text-[0.78rem] font-normal text-white/60 text-center bg-black/45 backdrop-blur-sm px-3.5 py-1 rounded-full">
              AI may make mistakes
            </p>
          </div>
        )}
      </div>

      {/* Bottom Expandable Reasoning Drawer */}
      <motion.section
        initial={{ y: m.drawerSlideY, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: m.drawerSlideY, opacity: 0 }}
        transition={m.spring}
        onClick={(e) => e.stopPropagation()}
        aria-label="Scan Reasoning"
        className="relative z-20 w-full max-w-[560px] mx-auto rounded-t-[26px] bg-gradient-to-b from-[#151a18]/96 via-[#0f1311]/97 to-[#0A0A0A] backdrop-blur-xl border-t border-x border-white/14 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_-20px_54px_rgba(0,0,0,0.82)] flex flex-col"
      >
        <button
          type="button"
          onPointerEnter={() => playMicroTick(soundEnabled)}
          onClick={() => {
            const next = !expanded;
            playDrawerFeedback(next, soundEnabled);
            setExpanded(next);
          }}
          aria-expanded={expanded}
          className="w-full min-h-[44px] pt-2.5 pb-2.5 px-5 sm:px-6 flex flex-col items-start cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-400 rounded-t-[26px]"
        >
          <div className="w-full flex justify-center mb-1">
            <ChevronUp
              className={`w-6 h-6 text-slate-400 transition-transform duration-200 ${
                expanded ? 'rotate-180 text-[#10B981]' : ''
              }`}
              strokeWidth={2.2}
            />
          </div>
          <div className="w-full flex items-center justify-between gap-3">
            <div className="min-w-0 text-left">
              <h2 className="font-display text-[1.12rem] sm:text-[1.2rem] font-bold text-white tracking-[-0.015em] leading-tight">
                Reasoning
              </h2>
              <p className="mt-0.5 text-[0.82rem] font-medium text-slate-400 truncate">
                {verdict.productName}
              </p>
            </div>
            <span className={`text-[0.82rem] font-semibold whitespace-nowrap ${circleStyles.badgeText}`}>
              {verdict.label}
            </span>
          </div>
        </button>

        {/* Exact Dates Grid + Summary + Save to Library button */}
        <div className="px-5 sm:px-6 pb-4 max-h-[42dvh] overflow-y-auto library-scroll space-y-3">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-3 text-[0.82rem]">
            <div>
              <dt className="text-white/55 text-[0.74rem]">Manufactured</dt>
              <dd className="text-white font-medium tabular-nums mt-0.5">
                {verdict.dates.manufactured}
              </dd>
            </div>
            <div>
              <dt className="text-white/55 text-[0.74rem]">Shelf life / PAO</dt>
              <dd className="text-white font-medium tabular-nums mt-0.5">
                {verdict.dates.shelfLifeOrPao}
              </dd>
            </div>
            <div>
              <dt className="text-white/55 text-[0.74rem]">Valid until</dt>
              <dd className={`font-semibold tabular-nums mt-0.5 ${circleStyles.badgeText}`}>
                {verdict.dates.validUntil}
              </dd>
            </div>
            <div>
              <dt className="text-white/55 text-[0.74rem]">Today&apos;s date</dt>
              <dd className="text-white font-medium tabular-nums mt-0.5">
                {verdict.dates.today}
              </dd>
            </div>
          </dl>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="space-y-2"
              >
                <p className="text-[0.84rem] leading-relaxed text-slate-200">
                  {verdict.summary}
                </p>
                {verdict.suggestRetakeTip && (
                  <p className="text-[0.8rem] leading-relaxed text-[#F59E0B]">
                    Tip: Move to brighter light, hold the camera steady so the date is in sharp
                    focus, and retake the photo.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {!verdict.needsOpenedDate && (
            <motion.button
              type="button"
              disabled={isSaving || isSaved}
              whileHover={isSaved ? undefined : { scale: m.hoverScale }}
              whileTap={isSaved ? undefined : { scale: m.pressScale, y: m.pressY }}
              transition={m.spring}
              onPointerEnter={() => playMicroTick(soundEnabled)}
              onClick={() => void handleSaveClick()}
              className={`w-full min-h-[46px] px-4 rounded-xl font-display font-semibold text-[0.9rem] flex items-center justify-center gap-2 cursor-pointer transition-opacity ${
                isSaved
                  ? 'bg-[#10B981]/18 border border-[#10B981]/50 text-[#10B981]'
                  : 'btn-3d-emerald text-white'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-4 h-4 shrink-0" />
                  <span>Saved to Library</span>
                </>
              ) : (
                <>
                  <BookmarkPlus className="w-4 h-4 shrink-0" />
                  <span>{isSaving ? 'Saving…' : 'Save to Library'}</span>
                </>
              )}
            </motion.button>
          )}
        </div>

        {/* Slim soft-gray footer disclaimer */}
        <div className="border-t border-white/10 bg-black/70 px-4 py-2 text-center">
          <p className="text-[0.74rem] font-normal leading-snug text-white/60 text-balance">
            AI may make mistakes — always double-check printed labels &amp; inspect products yourself.
          </p>
        </div>
      </motion.section>
    </motion.div>
  );
}
