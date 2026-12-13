let sharedAudioCtx: AudioContext | null = null;
let vibrationEnabledState = true;

export function setVibrationPreference(enabled: boolean): void {
  vibrationEnabledState = enabled;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playFilteredTone(options: {
  startFreq: number;
  endFreq?: number;
  durationSec: number;
  type?: OscillatorType;
  gainPeak?: number;
  delaySec?: number;
  filterHz?: number;
}): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const {
      startFreq,
      endFreq = startFreq,
      durationSec,
      type = 'sine',
      gainPeak = 0.055,
      delaySec = 0,
      filterHz = 2200,
    } = options;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    }

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + Math.min(0.012, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  } catch {
    // Ignore audio context timing errors on restricted devices
  }
}

function playFilteredBreath(durationSec: number, gainPeak = 0.024, centerHz = 420): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerHz, now);
    filter.frequency.exponentialRampToValueAtTime(centerHz * 0.45, now + durationSec);
    filter.Q.setValueAtTime(1.4, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + durationSec * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + durationSec + 0.02);
  } catch {
    // Ignore audio context buffer errors on restricted devices
  }
}

function vibratePattern(pattern: number | number[]): void {
  if (!vibrationEnabledState) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration failures on unsupported devices
    }
  }
}

export function playVibrationPulse(): void {
  vibratePattern(14);
}

/** Subtle cold-launch startup crystalline pulse */
export function playStartupChime(enabled: boolean): void {
  if (!enabled) return;
  playFilteredTone({ startFreq: 261.63, durationSec: 0.38, gainPeak: 0.04, filterHz: 1100 });
  playFilteredTone({
    startFreq: 392.0,
    durationSec: 0.42,
    gainPeak: 0.036,
    delaySec: 0.1,
    filterHz: 1400,
  });
}

/** Whisper-light tactile hover/detent micro-tick */
export function playMicroTick(enabled: boolean): void {
  if (!enabled) return;
  playFilteredTone({
    startFreq: 860,
    endFreq: 520,
    durationSec: 0.026,
    type: 'sine',
    gainPeak: 0.022,
    filterHz: 1600,
  });
}

/** Damped ceramic-glass hardware click for buttons */
export function playTapFeedback(enabled: boolean): void {
  vibratePattern(8);
  if (!enabled) return;
  playFilteredTone({
    startFreq: 540,
    endFreq: 290,
    durationSec: 0.055,
    type: 'sine',
    gainPeak: 0.052,
    filterHz: 1700,
  });
  playFilteredTone({
    startFreq: 190,
    endFreq: 120,
    durationSec: 0.045,
    type: 'triangle',
    gainPeak: 0.032,
    filterHz: 600,
  });
}

/** Deep sculpted 3D orb mechanical-glass press detent */
export function playOrbPressFeedback(enabled: boolean): void {
  vibratePattern(14);
  if (!enabled) return;
  playFilteredTone({
    startFreq: 195,
    endFreq: 98,
    durationSec: 0.12,
    type: 'sine',
    gainPeak: 0.095,
    filterHz: 850,
  });
  playFilteredTone({
    startFreq: 740,
    endFreq: 480,
    durationSec: 0.06,
    type: 'triangle',
    gainPeak: 0.04,
    delaySec: 0.012,
    filterHz: 1650,
  });
}

/** Weighted luxury obsidian black-fade transition swell + velvet air */
export function playHeavyTransitionFeedback(enabled: boolean): void {
  if (!enabled) return;
  playFilteredTone({
    startFreq: 126,
    endFreq: 68,
    durationSec: 0.34,
    type: 'sine',
    gainPeak: 0.072,
    filterHz: 380,
  });
  playFilteredBreath(0.28, 0.018, 480);
}

/** Precision switch detent click for Theme, Text Size, Font, Sound */
export function playToggleFeedback(enabled: boolean): void {
  vibratePattern(10);
  if (!enabled) return;
  playFilteredTone({
    startFreq: 480,
    endFreq: 710,
    durationSec: 0.052,
    type: 'sine',
    gainPeak: 0.048,
    filterHz: 2100,
  });
  playFilteredTone({
    startFreq: 210,
    endFreq: 160,
    durationSec: 0.035,
    type: 'triangle',
    gainPeak: 0.028,
    filterHz: 700,
  });
}

/** Smooth hydraulic-glass slide tone for Reasoning drawer & Q&A accordions */
export function playDrawerFeedback(opening: boolean, enabled: boolean): void {
  vibratePattern(8);
  if (!enabled) return;
  playFilteredTone({
    startFreq: opening ? 270 : 440,
    endFreq: opening ? 440 : 240,
    durationSec: 0.12,
    type: 'sine',
    gainPeak: 0.048,
    filterHz: 1400,
  });
  playFilteredBreath(0.11, 0.014, opening ? 620 : 380);
}

/** Crisp tactile detent when dragging a card past the swipe threshold */
export function playSwipeThresholdTick(enabled: boolean): void {
  if (!enabled) return;
  playFilteredTone({
    startFreq: 680,
    endFreq: 820,
    durationSec: 0.035,
    type: 'sine',
    gainPeak: 0.04,
    filterHz: 2000,
  });
  vibratePattern(10);
}

/** Authentic dual-curtain mechanical camera shutter */
export function playShutterFeedback(enabled: boolean): void {
  vibratePattern(16);
  if (!enabled) return;
  playFilteredTone({
    startFreq: 980,
    endFreq: 240,
    durationSec: 0.042,
    type: 'triangle',
    gainPeak: 0.08,
    filterHz: 2500,
  });
  playFilteredBreath(0.055, 0.032, 1600);
  playFilteredTone({
    startFreq: 360,
    endFreq: 135,
    durationSec: 0.068,
    type: 'sine',
    gainPeak: 0.065,
    delaySec: 0.042,
    filterHz: 1050,
  });
}

/** Warm harmonic triad for Looks OK, soft neutral pulse for Couldn't verify, deep tone for Expired */
export function playVerdictFeedback(status: 'ok' | 'expired' | 'unverified', enabled: boolean): void {
  if (status === 'ok') {
    vibratePattern([18, 45, 28]);
    if (!enabled) return;
    playFilteredTone({ startFreq: 392.0, durationSec: 0.24, gainPeak: 0.058, filterHz: 1800 });
    playFilteredTone({
      startFreq: 493.88,
      durationSec: 0.28,
      gainPeak: 0.06,
      delaySec: 0.08,
      filterHz: 1900,
    });
    playFilteredTone({
      startFreq: 587.33,
      durationSec: 0.36,
      gainPeak: 0.055,
      delaySec: 0.16,
      filterHz: 2100,
    });
  } else if (status === 'unverified') {
    vibratePattern([22, 40]);
    if (!enabled) return;
    playFilteredTone({ startFreq: 349.23, durationSec: 0.2, gainPeak: 0.055, filterHz: 1400 });
    playFilteredTone({
      startFreq: 329.63,
      durationSec: 0.24,
      gainPeak: 0.05,
      delaySec: 0.11,
      filterHz: 1200,
    });
  } else {
    vibratePattern([42, 50, 60]);
    if (!enabled) return;
    playFilteredTone({
      startFreq: 261.63,
      endFreq: 246.94,
      durationSec: 0.22,
      type: 'triangle',
      gainPeak: 0.08,
      filterHz: 820,
    });
    playFilteredTone({
      startFreq: 196.0,
      endFreq: 174.61,
      durationSec: 0.34,
      type: 'triangle',
      gainPeak: 0.08,
      delaySec: 0.15,
      filterHz: 720,
    });
  }
}

export function playSwipeSaveFeedback(enabled: boolean): void {
  if (!enabled) return;
  playFilteredTone({ startFreq: 523.25, durationSec: 0.14, gainPeak: 0.06, filterHz: 2000 });
  playFilteredTone({
    startFreq: 783.99,
    durationSec: 0.24,
    gainPeak: 0.062,
    delaySec: 0.075,
    filterHz: 2200,
  });
  vibratePattern(18);
}

export function playSwipeDeleteFeedback(enabled: boolean): void {
  if (!enabled) return;
  playFilteredTone({
    startFreq: 310,
    endFreq: 155,
    durationSec: 0.16,
    type: 'triangle',
    gainPeak: 0.065,
    filterHz: 880,
  });
  vibratePattern(22);
}
