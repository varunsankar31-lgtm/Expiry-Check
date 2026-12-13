import { memo, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react';
import type { PanInfo } from 'motion/react';
import { ArrowLeft, Check, ImageDown, Pencil, Scan, Trash2, X } from 'lucide-react';
import SaveCardModal from './SaveCardModal';
import {
  playMicroTick,
  playSwipeDeleteFeedback,
  playSwipeSaveFeedback,
  playSwipeThresholdTick,
  playTapFeedback,
} from '../lib/feedback';
import {
  getMotionProfile,
  getScreenSlideMotion,
  triggerInteractionPulse,
} from '../lib/motion';
import type { LibraryItem, MotionLevel, NavigationDirection, VerdictStatus } from '../types';

interface LibraryScreenProps {
  items: LibraryItem[];
  isLoading: boolean;
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  direction: NavigationDirection;
  onBack: () => void;
  onOpenScanner: () => void;
  onRenameItem: (id: string, nextName: string) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
}

const SWIPE_THRESHOLD = 90;

function getStatusPillStyle(status: VerdictStatus): { label: string; className: string } {
  if (status === 'ok') {
    return {
      label: 'Safe',
      className:
        'bg-emerald-500/14 border-emerald-500/70 text-emerald-700 dark:text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_0_16px_rgba(16,185,129,0.2)]',
    };
  }
  if (status === 'expired') {
    return {
      label: 'Expired',
      className:
        'bg-red-500/14 border-red-500/70 text-red-700 dark:text-red-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_16px_rgba(239,68,68,0.2)]',
    };
  }
  return {
    label: 'Check',
    className:
      'bg-amber-500/14 border-amber-500/70 text-amber-800 dark:text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_14px_rgba(245,158,11,0.18)]',
  };
}

interface SwipeableCardProps {
  item: LibraryItem;
  index: number;
  isEditing: boolean;
  isBusy: boolean;
  draftName: string;
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  onDraftChange: (val: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
  onCommitEdit: () => void;
  onSaveToDevice: () => void;
  onDelete: () => void;
}

const SwipeableLibraryCard = memo(function SwipeableLibraryCard({
  item,
  index,
  isEditing,
  isBusy,
  draftName,
  soundEnabled,
  motionLevel,
  onDraftChange,
  onStartEdit,
  onCancelEdit,
  onCommitEdit,
  onSaveToDevice,
  onDelete,
}: SwipeableCardProps) {
  const m = getMotionProfile(motionLevel);
  const x = useMotionValue(0);
  const saveOpacity = useTransform(x, [18, SWIPE_THRESHOLD], [0, 1]);
  const deleteOpacity = useTransform(x, [-18, -SWIPE_THRESHOLD], [0, 1]);
  const thresholdCrossedRef = useRef(false);
  const didDragRef = useRef(false);

  const formattedDate = item.validUntil.trim();
  const statusPill = getStatusPillStyle(item.status);

  const handleDragStart = () => {
    didDragRef.current = true;
  };

  const handleDrag = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const pastThreshold = Math.abs(info.offset.x) >= SWIPE_THRESHOLD;
    if (pastThreshold && !thresholdCrossedRef.current) {
      thresholdCrossedRef.current = true;
      playSwipeThresholdTick(soundEnabled);
    } else if (!pastThreshold && thresholdCrossedRef.current) {
      thresholdCrossedRef.current = false;
    }
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    thresholdCrossedRef.current = false;
    window.setTimeout(() => {
      didDragRef.current = false;
    }, 60);

    if (info.offset.x >= SWIPE_THRESHOLD) {
      playSwipeSaveFeedback(soundEnabled);
      triggerInteractionPulse('safe');
      onSaveToDevice();
      return;
    }
    if (info.offset.x <= -SWIPE_THRESHOLD) {
      playSwipeDeleteFeedback(soundEnabled);
      triggerInteractionPulse('danger');
      onDelete();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: m.cardSlideY }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: motionLevel === 1 ? 0 : -180 }}
      transition={{
        delay: Math.min(index * m.staggerSec, 0.16),
        duration: m.cardDuration,
        ease: m.ease,
      }}
      style={{ willChange: 'transform, opacity' }}
      className="relative rounded-[20px] pb-1"
    >
      {/* Swipe Right (green Save Card Image) & Swipe Left (red Delete) reveal tracks */}
      <motion.div
        style={{ opacity: saveOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 bottom-1 rounded-[20px] bg-emerald-600/22 border border-emerald-400/50 flex items-center justify-start px-5 gap-2.5 text-emerald-700 dark:text-emerald-300 font-display font-semibold text-[0.9rem]"
      >
        <ImageDown className="w-5 h-5 shrink-0" />
        <span>Save Image Card</span>
      </motion.div>

      <motion.div
        style={{ opacity: deleteOpacity }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 bottom-1 rounded-[20px] bg-red-600/22 border border-red-400/50 flex items-center justify-end px-5 gap-2.5 text-red-700 dark:text-red-300 font-display font-semibold text-[0.9rem]"
      >
        <span>Delete</span>
        <Trash2 className="w-5 h-5 shrink-0" />
      </motion.div>

      {/* Foreground draggable 3D Hardware Card */}
      <motion.article
        drag={isEditing ? false : 'x'}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.55}
        whileHover={isEditing ? undefined : { y: m.hoverLiftY * 0.25 }}
        transition={m.spring}
        onDragStart={handleDragStart}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
        onClick={() => {
          if (isEditing || didDragRef.current) return;
          playTapFeedback(soundEnabled);
          onSaveToDevice();
        }}
        style={{ x, willChange: 'transform' }}
        className="card-3d relative z-10 rounded-[20px] px-4 sm:px-6 py-4 flex items-center justify-between gap-3 touch-pan-y cursor-pointer active:cursor-grabbing"
      >
        <div className="min-w-0 flex-1">
          {isEditing ? (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <input
                type="text"
                value={draftName}
                onChange={(e) => onDraftChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') onCommitEdit();
                  if (e.key === 'Escape') onCancelEdit();
                }}
                autoFocus
                maxLength={64}
                aria-label="Edit product name"
                className="w-full min-w-0 min-h-[40px] rounded-xl bg-slate-100 dark:bg-black/45 border border-emerald-500/55 px-3 py-1.5 text-[0.96rem] font-medium text-[var(--txt)] focus:outline-none focus:ring-2 focus:ring-emerald-400/45"
              />
              <motion.button
                type="button"
                whileTap={{ scale: m.pressScale }}
                disabled={isBusy}
                onClick={onCommitEdit}
                aria-label="Save name"
                className="btn-3d-emerald w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Check className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: m.pressScale }}
                disabled={isBusy}
                onClick={onDelete}
                aria-label="Delete item from library"
                className="w-10 h-10 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/35 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: m.pressScale }}
                disabled={isBusy}
                onClick={onCancelEdit}
                aria-label="Cancel editing"
                className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-white/10 text-[var(--txt)] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="font-display text-[1.05rem] sm:text-[1.12rem] font-semibold tracking-[-0.015em] text-[var(--txt)] truncate">
                {item.productName}
              </h2>
              <motion.button
                type="button"
                whileTap={{ scale: m.pressScale }}
                onPointerEnter={() => playMicroTick(soundEnabled)}
                onClick={(e) => {
                  e.stopPropagation();
                  onStartEdit();
                }}
                aria-label={`Edit ${item.productName}`}
                className="min-w-[36px] min-h-[36px] -my-1 rounded-full hover:bg-slate-900/6 dark:hover:bg-white/8 text-[var(--mut)] hover:text-[var(--txt)] flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <Pencil className="w-3.5 h-3.5" />
              </motion.button>
            </div>
          )}

          {formattedDate && (
            <p className="mt-1 text-[0.84rem] text-[var(--mut)] tabular-nums leading-snug">
              Until: {formattedDate}
            </p>
          )}
        </div>

        {!isEditing && (
          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: m.hoverScale }}
              whileTap={{ scale: m.pressScale }}
              transition={m.spring}
              onPointerEnter={() => playMicroTick(soundEnabled)}
              onClick={(e) => {
                e.stopPropagation();
                playTapFeedback(soundEnabled);
                onSaveToDevice();
              }}
              aria-label={`Save ${item.productName} as image card`}
              title="Preview & save image card"
              className="btn-3d-circle w-10 h-10 rounded-full text-emerald-600 dark:text-emerald-400 flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              <ImageDown className="w-4 h-4" />
            </motion.button>

            <span
              className={`shrink-0 inline-flex items-center justify-center min-w-[72px] px-3 py-1.5 rounded-full text-[0.8rem] font-semibold tracking-[-0.01em] border whitespace-nowrap ${statusPill.className}`}
            >
              {statusPill.label}
            </span>
          </div>
        )}
      </motion.article>
    </motion.div>
  );
});

export default function LibraryScreen({
  items,
  isLoading,
  soundEnabled,
  motionLevel,
  direction,
  onBack,
  onOpenScanner,
  onRenameItem,
  onDeleteItem,
}: LibraryScreenProps) {
  const m = getMotionProfile(motionLevel);
  const screenMotion = getScreenSlideMotion(motionLevel, direction);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [previewItem, setPreviewItem] = useState<LibraryItem | null>(null);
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

  const startEditing = (item: LibraryItem) => {
    playTapFeedback(soundEnabled);
    setEditingId(item.id);
    setDraftName(item.productName);
  };

  const cancelEditing = () => {
    playTapFeedback(soundEnabled);
    setEditingId(null);
    setDraftName('');
  };

  const commitRename = async (id: string) => {
    const cleaned = draftName.trim();
    if (!cleaned) {
      cancelEditing();
      return;
    }
    playTapFeedback(soundEnabled);
    setSavingId(id);
    try {
      await onRenameItem(id, cleaned);
      setEditingId(null);
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setSavingId(id);
    try {
      await onDeleteItem(id);
      setEditingId(null);
      setPreviewItem((curr) => (curr?.id === id ? null : curr));
      triggerToast('Item deleted');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <motion.div
      key="library"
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
          Library
        </h1>
      </header>

      {items.length > 0 && !isLoading && (
        <p className="relative z-10 w-full max-w-[640px] mx-auto px-5 pb-2.5 text-[0.78rem] text-[var(--mut)]">
          Tap or swipe right to save image card · Swipe left to delete
        </p>
      )}

      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto library-scroll px-5 pb-12">
        <div className="w-full max-w-[640px] mx-auto space-y-3.5 pt-1">
          {isLoading ? (
            <div className="space-y-3.5 pt-2">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="card-3d h-[82px] rounded-[20px] animate-pulse"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: m.cardSlideY }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: m.cardDuration, ease: m.ease }}
              className="card-3d mt-10 sm:mt-14 rounded-[24px] p-7 sm:p-8 text-center flex flex-col items-center gap-4"
            >
              <div className="track-3d w-16 h-16 rounded-2xl flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Scan className="w-7 h-7" />
              </div>
              <div className="space-y-1.5 max-w-[300px]">
                <h2 className="font-display text-[1.12rem] font-semibold text-[var(--txt)]">
                  Your Library is empty
                </h2>
                <p className="text-[0.88rem] leading-relaxed text-[var(--mut)]">
                  Products you scan and save appear here. Tap or swipe right on any item to save a
                  visual image card, or swipe left to delete.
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
                  onOpenScanner();
                }}
                className="btn-3d-emerald min-h-[48px] px-7 py-2.5 rounded-xl text-white font-display font-semibold text-[0.93rem] cursor-pointer"
              >
                Open Scanner
              </motion.button>
            </motion.div>
          ) : (
            <AnimatePresence initial={false}>
              {items.map((item, index) => (
                <SwipeableLibraryCard
                  key={item.id}
                  item={item}
                  index={index}
                  isEditing={editingId === item.id}
                  isBusy={savingId === item.id}
                  draftName={draftName}
                  soundEnabled={soundEnabled}
                  motionLevel={motionLevel}
                  onDraftChange={setDraftName}
                  onStartEdit={() => startEditing(item)}
                  onCancelEdit={cancelEditing}
                  onCommitEdit={() => void commitRename(item.id)}
                  onSaveToDevice={() => setPreviewItem(item)}
                  onDelete={() => void handleDelete(item.id)}
                />
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Visual PNG Safety Card Preview & Save Modal */}
      <SaveCardModal
        item={previewItem}
        soundEnabled={soundEnabled}
        motionLevel={motionLevel}
        onClose={() => setPreviewItem(null)}
        onSavedToast={triggerToast}
      />

      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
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
