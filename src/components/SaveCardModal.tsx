import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Loader2, Share2, X } from 'lucide-react';
import { generateProductCardImage, type ProductCardAsset } from '../lib/productCardImage';
import { playMicroTick, playTapFeedback, playToggleFeedback } from '../lib/feedback';
import { getMotionProfile, triggerInteractionPulse } from '../lib/motion';
import type { LibraryItem, MotionLevel } from '../types';

interface SaveCardModalProps {
  item: LibraryItem | null;
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  onClose: () => void;
  onSavedToast: (message: string) => void;
}

export default function SaveCardModal({
  item,
  soundEnabled,
  motionLevel,
  onClose,
  onSavedToast,
}: SaveCardModalProps) {
  const m = getMotionProfile(motionLevel);
  const [asset, setAsset] = useState<ProductCardAsset | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!item) {
      setAsset(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    void generateProductCardImage(item)
      .then((generated) => {
        if (!cancelled) setAsset(generated);
      })
      .catch(() => {
        if (!cancelled) setError('Could not render image card. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [item]);

  const handleDownload = () => {
    if (!asset) return;
    playToggleFeedback(soundEnabled);
    triggerInteractionPulse(item?.status === 'ok' ? 'safe' : 'emerald');
    const url = URL.createObjectURL(asset.blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = asset.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onSavedToast('Image card saved to device');
    onClose();
  };

  const canShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof File !== 'undefined';

  const handleShare = async () => {
    if (!asset || !canShareFiles) return;
    playTapFeedback(soundEnabled);
    try {
      const file = new File([asset.blob], asset.filename, { type: 'image/png' });
      if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
        handleDownload();
        return;
      }
      await navigator.share({
        title: item?.productName || 'Expiry Check Card',
        files: [file],
      });
      onSavedToast('Card shared');
      onClose();
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownload();
      }
    }
  };

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: m.accordionDuration }}
          onClick={() => {
            playTapFeedback(soundEnabled);
            onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 sm:p-6"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-card-title"
            initial={{ opacity: 0, scale: motionLevel === 1 ? 1 : 0.94, y: m.cardSlideY }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: motionLevel === 1 ? 1 : 0.96, y: 10 }}
            transition={m.spring}
            onClick={(e) => e.stopPropagation()}
            style={{ willChange: 'transform, opacity' }}
            className="card-3d w-full max-w-[440px] rounded-[24px] p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="save-card-title"
                className="font-display text-[1.12rem] font-bold text-[var(--txt)] truncate"
              >
                Save Image Card
              </h2>
              <motion.button
                type="button"
                whileTap={{ scale: m.pressScale }}
                onClick={() => {
                  playTapFeedback(soundEnabled);
                  onClose();
                }}
                aria-label="Close preview"
                className="btn-3d-circle w-10 h-10 rounded-full text-[var(--txt)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>

            <div className="track-3d w-full aspect-[1080/640] rounded-2xl overflow-hidden flex items-center justify-center bg-[#0A0A0A]">
              {loading ? (
                <div className="flex flex-col items-center gap-2 text-emerald-400">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span className="text-[0.8rem] text-white/70">Rendering card…</span>
                </div>
              ) : error ? (
                <p className="text-[0.84rem] text-red-400 px-4 text-center">{error}</p>
              ) : asset ? (
                <img
                  src={asset.dataUrl}
                  alt={`${item.productName} safety card preview`}
                  className="w-full h-full object-contain"
                />
              ) : null}
            </div>

            <div className="flex items-center gap-2.5">
              <motion.button
                type="button"
                disabled={!asset || loading}
                whileHover={{ scale: m.hoverScale }}
                whileTap={{ scale: m.pressScale, y: m.pressY }}
                transition={m.spring}
                onPointerEnter={() => playMicroTick(soundEnabled)}
                onClick={handleDownload}
                className="btn-3d-emerald flex-1 min-h-[46px] px-4 rounded-xl text-white font-display font-semibold text-[0.9rem] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Save PNG</span>
              </motion.button>

              {canShareFiles && (
                <motion.button
                  type="button"
                  disabled={!asset || loading}
                  whileHover={{ scale: m.hoverScale }}
                  whileTap={{ scale: m.pressScale, y: m.pressY }}
                  transition={m.spring}
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={() => void handleShare()}
                  className="pill-3d min-h-[46px] px-4 rounded-xl text-[var(--txt)] font-display font-semibold text-[0.9rem] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>Share</span>
                </motion.button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
