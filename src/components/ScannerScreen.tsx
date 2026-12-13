import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  Loader2,
  Lock,
  RefreshCw,
  Settings,
  WifiOff,
} from 'lucide-react';
import VerdictOverlay from './VerdictOverlay';
import { useOnlineStatus } from '../hooks/usePWA';
import { saveScannedItem } from '../lib/db';
import {
  playDrawerFeedback,
  playMicroTick,
  playShutterFeedback,
  playTapFeedback,
} from '../lib/feedback';
import {
  getMotionProfile,
  getScreenSlideMotion,
  triggerInteractionPulse,
} from '../lib/motion';
import { ApiClientError, scanProductLabel } from '../lib/api';
import {
  getDailyScanCount,
  MAX_DAILY_SCANS,
} from '../lib/preferences';
import type {
  DailyQuota,
  MotionLevel,
  NavigationDirection,
  RawLabelExtraction,
  VerdictStatus,
} from '../types';

export const MAX_SCANS = MAX_DAILY_SCANS;
const CAMERA_START_TIMEOUT_MS = 5000;

interface ScannerScreenProps {
  soundEnabled: boolean;
  motionLevel: MotionLevel;
  direction: NavigationDirection;
  quota: DailyQuota;
  onQuotaUpdate: (quota: DailyQuota) => void;
  onBack: () => void;
  onOpenSettings: () => void;
  onItemSaved: () => void;
}

type CameraStatus = 'initializing' | 'ready' | 'failed' | 'locked';

interface CapturedPayload {
  dataUrl: string;
  base64: string;
  mimeType: string;
  tooDark: boolean;
}

/**
 * Low-data frame capture (~45–65 KB JPEG) + fast average luminance check
 * to catch pitch-dark or lens-covered photos before calling the scanner API.
 */
async function captureSharpFrame(
  source: HTMLVideoElement | HTMLImageElement,
  cropCenterForVideo: boolean,
  maxDim = 768
): Promise<CapturedPayload> {
  const srcWidth =
    source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcHeight =
    source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;

  const fullW = srcWidth || 960;
  const fullH = srcHeight || 960;

  const cropX = cropCenterForVideo ? Math.round(fullW * 0.1) : 0;
  const cropY = cropCenterForVideo ? Math.round(fullH * 0.1) : 0;
  const cropW = cropCenterForVideo ? Math.round(fullW * 0.8) : fullW;
  const cropH = cropCenterForVideo ? Math.round(fullH * 0.8) : fullH;

  const scale = Math.min(1, maxDim / Math.max(cropW, cropH));
  const targetW = Math.max(1, Math.round(cropW * scale));
  const targetH = Math.max(1, Math.round(cropH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    throw new Error('Unable to prepare image canvas.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);

  // Sample average brightness on a tiny grid to detect completely dark/covered photos
  let tooDark = false;
  try {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 32;
    sampleCanvas.height = 32;
    const sctx = sampleCanvas.getContext('2d', { willReadFrequently: true });
    if (sctx) {
      sctx.drawImage(canvas, 0, 0, 32, 32);
      const pixels = sctx.getImageData(0, 0, 32, 32).data;
      let sumLuma = 0;
      const pixelCount = pixels.length / 4;
      for (let i = 0; i < pixels.length; i += 4) {
        sumLuma += 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
      }
      const avgLuma = sumLuma / Math.max(1, pixelCount);
      tooDark = avgLuma < 16;
    }
  } catch {
    tooDark = false;
  }

  const mimeType = 'image/jpeg';
  const dataUrl = canvas.toDataURL(mimeType, 0.74);
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return { dataUrl, base64, mimeType, tooDark };
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not read the selected image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to load image file.'));
    reader.readAsDataURL(file);
  });
}

function getUserMediaWithTimeout(
  constraints: MediaStreamConstraints,
  timeoutMs: number
): Promise<MediaStream> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new DOMException('Camera startup timed out.', 'TimeoutError'));
    }, timeoutMs);

    navigator.mediaDevices
      .getUserMedia(constraints)
      .then((stream) => {
        if (settled) {
          // Stop any late stream immediately so hardware camera indicator turns off
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        settled = true;
        window.clearTimeout(timer);
        resolve(stream);
      })
      .catch((err: unknown) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timer);
        reject(err);
      });
  });
}

export default function ScannerScreen({
  soundEnabled,
  motionLevel,
  direction,
  quota,
  onQuotaUpdate,
  onBack,
  onOpenSettings,
  onItemSaved,
}: ScannerScreenProps) {
  const m = getMotionProfile(motionLevel);
  const screenMotion = getScreenSlideMotion(motionLevel, direction);
  const isOnline = useOnlineStatus();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef(false);
  const cameraAttemptRef = useRef(0);
  const isMountedRef = useRef(true);
  const shutterTimerRef = useRef<number | null>(null);
  const lastPayloadRef = useRef<CapturedPayload | null>(null);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('initializing');
  const [cameraErrorReason, setCameraErrorReason] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [shutterFlash, setShutterFlash] = useState(false);
  const [capturePulseKey, setCapturePulseKey] = useState(0);
  const [errorState, setErrorState] = useState<{
    message: string;
    canRetry: boolean;
  } | null>(null);
  const [capturedImageUrl, setCapturedImageUrl] = useState<string | null>(null);
  const [rawExtraction, setRawExtraction] = useState<RawLabelExtraction | null>(null);

  void quota.used;
  const scansToday = Math.min(MAX_SCANS, Math.max(0, getDailyScanCount()));
  const isLimitReached = scansToday >= MAX_SCANS;
  const scanDisabled = isAnalyzing || isLimitReached || !isOnline;

  const stopCamera = useCallback(() => {
    cameraAttemptRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleLeaveScanner = useCallback(() => {
    stopCamera();
    playTapFeedback(soundEnabled);
    onBack();
  }, [onBack, soundEnabled, stopCamera]);

  const handleGoToSettings = useCallback(() => {
    stopCamera();
    playTapFeedback(soundEnabled);
    onOpenSettings();
  }, [onOpenSettings, soundEnabled, stopCamera]);

  const startCamera = useCallback(async () => {
    stopCamera();
    const attemptId = cameraAttemptRef.current;

    if (getDailyScanCount() >= MAX_SCANS) {
      setCameraStatus('locked');
      setCameraErrorReason(null);
      return;
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setCameraStatus('failed');
      setCameraErrorReason(
        'Live camera is not available in this browser view. You can upload a clear label photo from your gallery.'
      );
      return;
    }

    setCameraStatus('initializing');
    setCameraErrorReason(null);

    const deadline = Date.now() + CAMERA_START_TIMEOUT_MS;
    const constraintTiers: MediaStreamConstraints[] = [
      { video: { facingMode: 'environment' }, audio: false },
      { video: true, audio: false },
    ];

    let stream: MediaStream | null = null;
    let lastError: unknown = null;

    for (let i = 0; i < constraintTiers.length; i += 1) {
      if (!isMountedRef.current || cameraAttemptRef.current !== attemptId) return;
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 150) {
        lastError = new DOMException('Camera startup timed out.', 'TimeoutError');
        break;
      }

      try {
        stream = await getUserMediaWithTimeout(constraintTiers[i], remainingMs);
        break;
      } catch (err: unknown) {
        lastError = err;
        const errName = err instanceof DOMException ? err.name : '';
        if (
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError' ||
          errName === 'SecurityError' ||
          errName === 'TimeoutError'
        ) {
          break;
        }
      }
    }

    if (!stream) {
      if (isMountedRef.current && cameraAttemptRef.current === attemptId) {
        const errName = lastError instanceof DOMException ? lastError.name : '';
        if (
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError' ||
          errName === 'SecurityError'
        ) {
          setCameraErrorReason(
            'Camera access was denied or blocked. Allow camera permission and tap Try again, or upload a photo from your gallery.'
          );
        } else if (errName === 'TimeoutError') {
          setCameraErrorReason(
            'Camera took too long to respond. Tap Try again or upload a photo from your gallery.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setCameraErrorReason(
            'No camera was detected on this device. Upload a photo of any label from your gallery.'
          );
        } else {
          setCameraErrorReason(
            'Could not start the camera right now. Tap Try again or upload a photo from your gallery.'
          );
        }
        setCameraStatus('failed');
      }
      return;
    }

    if (!isMountedRef.current || cameraAttemptRef.current !== attemptId) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    const [videoTrack] = stream.getVideoTracks();
    if (videoTrack) {
      if (typeof videoTrack.applyConstraints === 'function') {
        void videoTrack
          .applyConstraints({
            advanced: [{ focusMode: 'continuous' } as MediaTrackConstraintSet],
          })
          .catch(() => {});
      }
      videoTrack.onended = () => {
        if (isMountedRef.current && streamRef.current === stream) {
          setCameraStatus('failed');
          setCameraErrorReason('Camera stopped unexpectedly. Tap Try again to reconnect.');
        }
      };
    }

    streamRef.current = stream;
    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.setAttribute('playsinline', 'true');
      videoEl.setAttribute('webkit-playsinline', 'true');
      videoEl.muted = true;
      videoEl.srcObject = stream;
      videoEl.onloadedmetadata = () => {
        void videoEl.play().catch(() => {});
      };
      try {
        await videoEl.play();
      } catch {
        // Playback resumes via onloadedmetadata
      }
    }

    if (isMountedRef.current && cameraAttemptRef.current === attemptId) {
      setCameraStatus('ready');
    }
  }, [stopCamera]);

  // Request camera permission ONLY when Scanner mounts, and always stop stream on exit
  useEffect(() => {
    isMountedRef.current = true;
    if (isLimitReached) {
      stopCamera();
      setCameraStatus('locked');
      return () => {
        isMountedRef.current = false;
      };
    }

    void startCamera();
    return () => {
      isMountedRef.current = false;
      if (shutterTimerRef.current !== null) {
        window.clearTimeout(shutterTimerRef.current);
        shutterTimerRef.current = null;
      }
      stopCamera();
    };
  }, [isLimitReached, startCamera, stopCamera]);

  // Resume video cleanly if mobile OS pauses it when returning from gallery picker
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== 'visible' || isLimitReached) return;
      const stream = streamRef.current;
      const video = videoRef.current;
      if (stream) {
        const hasLiveTrack = stream.getVideoTracks().some((t) => t.readyState === 'live');
        if (!hasLiveTrack) {
          void startCamera();
        } else if (video && video.paused) {
          void video.play().catch(() => {});
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isLimitReached, startCamera]);

  const analyzePayload = useCallback(
    async (payload: CapturedPayload) => {
      if (inFlightRef.current) return;

      if (getDailyScanCount() >= MAX_SCANS) {
        stopCamera();
        playDrawerFeedback(true, soundEnabled);
        triggerInteractionPulse('danger');
        setCameraStatus('locked');
        return;
      }

      if (!isOnline) {
        setErrorState({
          message:
            'No internet connection — connect to scan labels. Your Library and Q&A still work offline.',
          canRetry: false,
        });
        return;
      }

      if (payload.tooDark) {
        setErrorState({
          message:
            'This photo looks too dark to read the label. Move to brighter light, hold steady, and try again.',
          canRetry: false,
        });
        return;
      }

      lastPayloadRef.current = payload;
      inFlightRef.current = true;
      setIsAnalyzing(true);
      setErrorState(null);

      try {
        const data = await scanProductLabel({
          imageBase64: payload.base64,
          mimeType: payload.mimeType,
        });

        if (data.quota) {
          onQuotaUpdate(data.quota);
        }

        setCapturedImageUrl(payload.dataUrl);
        setRawExtraction({
          product_name: data.product_name ?? null,
          manufacture_date: data.manufacture_date ?? null,
          printed_expiry_date: data.printed_expiry_date ?? null,
          shelf_life_months: data.shelf_life_months ?? null,
          pao_months: data.pao_months ?? null,
          confidence: data.confidence ?? 'low',
        });
      } catch (err: unknown) {
        if (err instanceof ApiClientError) {
          if (err.quota) {
            onQuotaUpdate(err.quota);
          }
          if (err.status === 429 && err.quota && err.quota.used >= MAX_SCANS) {
            stopCamera();
            setCameraStatus('locked');
            return;
          }
          setErrorState({ message: err.message, canRetry: true });
          return;
        }
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Network error while reaching the scanner. Check your connection and retry.';
        setErrorState({ message: msg, canRetry: true });
      } finally {
        inFlightRef.current = false;
        setIsAnalyzing(false);
      }
    },
    [isOnline, onQuotaUpdate, soundEnabled, stopCamera]
  );

  const handleCameraScanClick = useCallback(async () => {
    if (getDailyScanCount() >= MAX_SCANS) {
      stopCamera();
      setCameraStatus('locked');
      return;
    }
    if (!isOnline) {
      playTapFeedback(soundEnabled);
      setErrorState({
        message:
          'No internet connection — connect to scan labels. Your Library and Q&A still work offline.',
        canRetry: false,
      });
      return;
    }

    const video = videoRef.current;
    if (!video || cameraStatus !== 'ready' || video.readyState < 2) {
      playTapFeedback(soundEnabled);
      fileInputRef.current?.click();
      return;
    }

    playShutterFeedback(soundEnabled);
    triggerInteractionPulse('emerald');
    setShutterFlash(true);
    setCapturePulseKey((k) => k + 1);
    if (shutterTimerRef.current !== null) {
      window.clearTimeout(shutterTimerRef.current);
    }
    shutterTimerRef.current = window.setTimeout(() => {
      shutterTimerRef.current = null;
      setShutterFlash(false);
    }, 150);

    try {
      const payload = await captureSharpFrame(video, true, 768);
      await analyzePayload(payload);
    } catch (err: unknown) {
      setErrorState({
        message:
          err instanceof Error ? err.message : 'Could not capture frame. Hold steady and try again.',
        canRetry: false,
      });
    }
  }, [analyzePayload, cameraStatus, isOnline, soundEnabled, stopCamera]);

  const handleGalleryClick = () => {
    if (getDailyScanCount() >= MAX_SCANS) {
      stopCamera();
      setCameraStatus('locked');
      return;
    }
    if (!isOnline) {
      playTapFeedback(soundEnabled);
      setErrorState({
        message:
          'No internet connection — connect to scan labels. Your Library and Q&A still work offline.',
        canRetry: false,
      });
      return;
    }
    playTapFeedback(soundEnabled);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (getDailyScanCount() >= MAX_SCANS) {
      stopCamera();
      setCameraStatus('locked');
      return;
    }
    if (!isOnline) {
      setErrorState({
        message:
          'No internet connection — connect to scan labels. Your Library and Q&A still work offline.',
        canRetry: false,
      });
      return;
    }

    playShutterFeedback(soundEnabled);
    triggerInteractionPulse('emerald');
    try {
      const img = await loadImageFromFile(file);
      const payload = await captureSharpFrame(img, false, 768);
      await analyzePayload(payload);
    } catch (err: unknown) {
      setErrorState({
        message:
          err instanceof Error ? err.message : 'Could not open that image file. Try another photo.',
        canRetry: false,
      });
    }
  };

  const handleSaveToLibrary = async (input: {
    productName: string;
    validUntil: string;
    status: VerdictStatus;
  }) => {
    await saveScannedItem(input);
    onItemSaved();
  };

  const handleDismissVerdict = () => {
    setRawExtraction(null);
    setCapturedImageUrl(null);
    setErrorState(null);
    if (getDailyScanCount() >= MAX_SCANS) {
      stopCamera();
      setCameraStatus('locked');
    }
  };

  const handleGoHomeFromVerdict = () => {
    setRawExtraction(null);
    setCapturedImageUrl(null);
    stopCamera();
    onBack();
  };

  return (
    <motion.div
      key="scanner"
      {...screenMotion}
      style={{ willChange: 'transform, opacity' }}
      className="fixed inset-0 z-10 flex flex-col bg-transparent text-white overflow-hidden"
    >
      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-5 pt-4 sm:pt-5 pb-3">
        <motion.button
          type="button"
          whileHover={{ scale: m.hoverScale }}
          whileTap={{ scale: m.pressScale, y: m.pressY }}
          transition={m.spring}
          onPointerEnter={() => playMicroTick(soundEnabled)}
          onClick={handleLeaveScanner}
          aria-label="Back to Home"
          className="btn-3d-circle min-w-[44px] min-h-[44px] w-11 h-11 rounded-full text-white flex items-center justify-center cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
        >
          <ArrowLeft className="w-5 h-5" />
        </motion.button>

        <span
          className={`text-[0.8rem] font-semibold tabular-nums whitespace-nowrap ${
            !isOnline
              ? 'text-amber-400'
              : isLimitReached
                ? 'text-red-400'
                : 'text-slate-300'
          }`}
        >
          {!isOnline
            ? 'Offline'
            : isLimitReached
              ? `Daily Limit (${MAX_SCANS}/${MAX_SCANS})`
              : `${scansToday}/${MAX_SCANS} used today`}
        </span>
      </header>

      {/* Camera Viewfinder */}
      <div className="relative z-10 flex-1 min-h-0 px-4 sm:px-6 flex items-center justify-center">
        <div className="track-3d p-[5px] rounded-[30px] w-full max-w-[520px] h-full max-h-[580px] flex">
          <div className="relative flex-1 rounded-[25px] overflow-hidden bg-[#0A0A0A] border border-white/10 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)] flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover bg-[#0A0A0A] transition-opacity duration-200 ${
                !isLimitReached && cameraStatus === 'ready' ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {/* Soft shutter pulse */}
            <AnimatePresence>
              {shutterFlash && (
                <motion.div
                  aria-hidden="true"
                  initial={{ opacity: 0.14 }}
                  animate={{ opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15, ease: 'easeOut' }}
                  className="pointer-events-none absolute inset-0 z-20 bg-emerald-200"
                />
              )}
            </AnimatePresence>

            {/* Daily Limit Reached Lock View */}
            {isLimitReached ? (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center px-6 gap-4 bg-gradient-to-b from-[#170c0d] to-[#0A0A0A]">
                <div className="card-3d w-16 h-16 rounded-2xl flex items-center justify-center border border-red-500/40">
                  <Lock className="w-7 h-7 text-red-400" />
                </div>
                <div className="space-y-2 max-w-[310px]">
                  <p className="font-display text-[1.15rem] font-bold text-white">
                    Daily limit reached ({MAX_SCANS}/{MAX_SCANS})
                  </p>
                  <p className="text-[0.86rem] leading-relaxed text-slate-300">
                    Your free daily scans reset automatically at midnight. Open Settings to check
                    your usage and preferences.
                  </p>
                </div>
                <motion.button
                  type="button"
                  whileHover={{ scale: m.hoverScale }}
                  whileTap={{ scale: m.pressScale, y: m.pressY }}
                  transition={m.spring}
                  onPointerEnter={() => playMicroTick(soundEnabled)}
                  onClick={handleGoToSettings}
                  className="btn-3d-emerald min-h-[46px] px-5 py-2.5 rounded-xl text-white font-display font-semibold text-[0.9rem] flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 shrink-0" />
                  <span>Open Settings</span>
                </motion.button>
              </div>
            ) : cameraStatus !== 'ready' ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 gap-4 bg-gradient-to-b from-[#121614] to-[#0A0A0A]">
                {cameraStatus === 'initializing' ? (
                  <>
                    <Loader2 className="w-10 h-10 text-emerald-400 animate-spin" />
                    <p className="text-[0.95rem] font-medium text-slate-200">Starting camera…</p>
                  </>
                ) : (
                  <>
                    <div className="card-3d w-16 h-16 rounded-2xl flex items-center justify-center">
                      <Camera className="w-7 h-7 text-emerald-400" />
                    </div>
                    <div className="space-y-1.5 max-w-[300px]">
                      <p className="font-display text-[1.06rem] font-semibold text-white">
                        Camera unavailable
                      </p>
                      <p className="text-[0.84rem] leading-relaxed text-slate-300">
                        {cameraErrorReason ||
                          'Camera access is unavailable right now. Tap Try again or upload a label photo from your gallery.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <motion.button
                        type="button"
                        whileHover={{ scale: m.hoverScale }}
                        whileTap={{ scale: m.pressScale, y: m.pressY }}
                        transition={m.spring}
                        onPointerEnter={() => playMicroTick(soundEnabled)}
                        onClick={() => {
                          playTapFeedback(soundEnabled);
                          triggerInteractionPulse('emerald');
                          void startCamera();
                        }}
                        className="btn-3d-emerald min-h-[44px] px-5 py-2.5 rounded-xl text-white font-display font-semibold text-[0.88rem] flex items-center gap-2 cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-4 h-4 shrink-0" />
                        <span>Try again</span>
                      </motion.button>
                      <motion.button
                        type="button"
                        whileHover={scanDisabled ? undefined : { scale: m.hoverScale }}
                        whileTap={scanDisabled ? undefined : { scale: m.pressScale, y: m.pressY }}
                        transition={m.spring}
                        disabled={scanDisabled}
                        onPointerEnter={() => playMicroTick(soundEnabled)}
                        onClick={handleGalleryClick}
                        className="card-3d card-3d-pressable min-h-[44px] px-4 py-2.5 rounded-xl text-slate-100 font-medium text-[0.88rem] flex items-center gap-2 cursor-pointer whitespace-nowrap disabled:opacity-50"
                      >
                        <ImageIcon className="w-4 h-4 shrink-0 text-emerald-400" />
                        <span>Upload from gallery</span>
                      </motion.button>
                    </div>
                  </>
                )}
              </div>
            ) : null}

            {/* Corner Framing Brackets */}
            {!isLimitReached && (
              <motion.div
                aria-hidden="true"
                animate={{ scale: isAnalyzing ? 0.93 : 1 }}
                transition={m.spring}
                className="bracket-breathe pointer-events-none absolute inset-[12%] sm:inset-[14%] flex items-center justify-center"
              >
                <span className="absolute top-0 left-0 w-12 h-12 sm:w-14 sm:h-14 border-t-[3.5px] border-l-[3.5px] border-emerald-400 rounded-tl-2xl drop-shadow-[0_0_12px_rgba(16,185,129,0.6)]" />
                <span className="absolute top-0 right-0 w-12 h-12 sm:w-14 sm:h-14 border-t-[3.5px] border-r-[3.5px] border-emerald-400 rounded-tr-2xl drop-shadow-[0_0_12px_rgba(16,185,129,0.6)]" />
                <span className="absolute bottom-0 left-0 w-12 h-12 sm:w-14 sm:h-14 border-b-[3.5px] border-l-[3.5px] border-emerald-400 rounded-bl-2xl drop-shadow-[0_0_12px_rgba(16,185,129,0.6)]" />
                <span className="absolute bottom-0 right-0 w-12 h-12 sm:w-14 sm:h-14 border-b-[3.5px] border-r-[3.5px] border-emerald-400 rounded-br-2xl drop-shadow-[0_0_12px_rgba(16,185,129,0.6)]" />

                {isAnalyzing && (
                  <div className="scan-laser w-[88%] h-[2.5px] rounded-full bg-gradient-to-r from-transparent via-emerald-300 to-transparent shadow-[0_0_14px_rgba(16,185,129,0.85)]" />
                )}
              </motion.div>
            )}

            {/* Status / Offline / Error Banner */}
            <AnimatePresence>
              {!isLimitReached && (isAnalyzing || errorState || !isOnline) && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  transition={{ duration: m.accordionDuration, ease: m.ease }}
                  className="absolute bottom-4 inset-x-4 flex justify-center pointer-events-auto z-20"
                >
                  {!isOnline ? (
                    <div className="max-w-full rounded-2xl bg-[#18140d]/95 border border-amber-500/45 backdrop-blur-md px-4 py-2.5 text-center shadow-lg flex items-center gap-2.5">
                      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
                      <p className="text-[0.82rem] text-amber-100 leading-snug text-left">
                        No internet connection to scan. Your Library and Q&amp;A still work offline.
                      </p>
                    </div>
                  ) : errorState ? (
                    <div className="max-w-full rounded-2xl bg-[#1c0e0e]/95 border border-red-500/45 backdrop-blur-md px-4 py-3 text-center shadow-lg flex flex-col items-center gap-2.5">
                      <p className="text-[0.82rem] text-red-100 leading-snug">
                        {errorState.message}
                      </p>
                      {errorState.canRetry && lastPayloadRef.current && (
                        <button
                          type="button"
                          onClick={() => {
                            playTapFeedback(soundEnabled);
                            if (lastPayloadRef.current) {
                              void analyzePayload(lastPayloadRef.current);
                            }
                          }}
                          className="btn-3d-emerald min-h-[44px] px-4 py-1.5 rounded-xl text-white font-display font-semibold text-[0.82rem] flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Retry</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-[#0b1210]/94 border border-emerald-400/38 backdrop-blur-md px-4 py-2.5 flex items-center gap-2.5 shadow-lg">
                      <Loader2 className="w-4 h-4 text-emerald-400 animate-spin shrink-0" />
                      <span className="text-[0.82rem] font-medium text-emerald-100">
                        Reading product label…
                      </span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Bottom Thumb Dock: Shutter + Gallery Upload */}
      <div className="relative z-10 grid grid-cols-3 items-center w-full max-w-[340px] mx-auto py-4 sm:py-5 px-6">
        <div aria-hidden="true" />

        <div className="flex justify-center">
          <div className="orb-3d-socket relative p-[6px] rounded-full flex items-center justify-center">
            {capturePulseKey > 0 && motionLevel >= 2 && (
              <motion.span
                key={`primary-${capturePulseKey}`}
                aria-hidden="true"
                initial={{ scale: 0.92, opacity: 0.48 }}
                animate={{ scale: m.rippleScale, opacity: 0 }}
                transition={{ duration: Math.max(0.28, m.cardDuration), ease: 'easeOut' }}
                className="pointer-events-none absolute inset-0 rounded-full border border-emerald-400/75"
              />
            )}
            <motion.button
              type="button"
              whileHover={scanDisabled ? undefined : { scale: m.hoverScale }}
              whileTap={scanDisabled ? undefined : { scale: m.pressScale, y: m.pressY }}
              transition={m.spring}
              disabled={scanDisabled}
              onPointerEnter={() => playMicroTick(soundEnabled)}
              onClick={() => void handleCameraScanClick()}
              aria-label={
                isLimitReached
                  ? 'Daily scan limit reached'
                  : 'Capture product label photo'
              }
              className="btn-3d-emerald relative w-[78px] h-[78px] rounded-full flex items-center justify-center text-white cursor-pointer disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-400"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-[5px] inset-x-[20%] h-[32%] rounded-full bg-gradient-to-b from-white/40 to-transparent"
              />
              {isAnalyzing ? (
                <Loader2 className="w-8 h-8 animate-spin relative z-10" />
              ) : isLimitReached ? (
                <Lock className="w-7 h-7 relative z-10" strokeWidth={2} />
              ) : (
                <Camera className="w-8 h-8 relative z-10" strokeWidth={2} />
              )}
            </motion.button>
          </div>
        </div>

        <div className="flex justify-center">
          <motion.button
            type="button"
            whileHover={scanDisabled ? undefined : { scale: m.hoverScale }}
            whileTap={scanDisabled ? undefined : { scale: m.pressScale, y: m.pressY }}
            transition={m.spring}
            disabled={scanDisabled}
            onPointerEnter={() => playMicroTick(soundEnabled)}
            onClick={handleGalleryClick}
            aria-label="Upload from gallery"
            title="Upload from gallery"
            className="btn-3d-circle min-w-[44px] min-h-[44px] w-[56px] h-[56px] rounded-full text-slate-200 flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <ImageIcon className="w-5 h-5" />
          </motion.button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelected}
          className="hidden"
          aria-hidden="true"
        />
      </div>

      {/* Slim gray disclaimer bar at very bottom */}
      <footer className="relative z-10 border-t border-white/10 bg-black/70 px-4 py-2 text-center">
        <p className="text-[0.74rem] font-normal leading-snug text-white/60 text-balance">
          AI may make mistakes — always double-check printed labels &amp; inspect products yourself.
        </p>
      </footer>

      {/* Translucent Verdict Overlay on top of captured photo */}
      <AnimatePresence>
        {rawExtraction && (
          <VerdictOverlay
            capturedImageUrl={capturedImageUrl}
            extraction={rawExtraction}
            soundEnabled={soundEnabled}
            motionLevel={motionLevel}
            onGoHome={handleGoHomeFromVerdict}
            onDismiss={handleDismissVerdict}
            onSaveToLibrary={handleSaveToLibrary}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
