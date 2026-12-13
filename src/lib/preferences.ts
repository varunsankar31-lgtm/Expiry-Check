import type {
  DailyQuota,
  FontFamilyMode,
  LibraryItem,
  MotionLevel,
  TextSizeMode,
  ThemeMode,
} from '../types';

const DISCLAIMER_KEY = 'expiry_check_disclaimer_accepted';
const QUOTA_CACHE_KEY = 'expiry_check_daily_quota_cache';
const CLIENT_ID_KEY = 'expiry_check_client_id';
const THEME_KEY = 'expiry_check_theme';
const TEXT_SIZE_KEY = 'expiry_check_text_size';
const FONT_FAMILY_KEY = 'expiry_check_font_family';
const SOUND_FEEDBACK_KEY = 'expiry_check_sound_feedback';
const VIBRATION_FEEDBACK_KEY = 'expiry_check_vibration_feedback';
const MOTION_LEVEL_KEY = 'expiry_check_motion_level';
const AVATAR_IMAGE_KEY = 'expiry_check_avatar_image';
const USERNAME_KEY = 'expiry_check_username';
const USER_API_KEY_STORAGE_KEY = 'expiry_check_user_api_key';

export const DEFAULT_USERNAME = 'Guest User';
export const MAX_USERNAME_LENGTH = 32;
export const MAX_DAILY_SCANS = 7;

/**
 * Returns today's calendar date in the user's LOCAL timezone (YYYY-MM-DD), never UTC.
 */
export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `ec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return 'local-device';
  }
}

export function saveCachedDailyQuota(quota: DailyQuota): void {
  try {
    localStorage.setItem(QUOTA_CACHE_KEY, JSON.stringify(quota));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Single shared source of truth for today's scan count in the user's LOCAL timezone.
 * Automatically resets to 0 when the local calendar date changes at midnight.
 */
export function getDailyScanCount(): number {
  const todayLocal = getLocalDateKey();
  try {
    const raw = localStorage.getItem(QUOTA_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyQuota>;
      if (
        parsed.dateKey === todayLocal &&
        typeof parsed.used === 'number' &&
        Number.isFinite(parsed.used)
      ) {
        return Math.min(MAX_DAILY_SCANS, Math.max(0, Math.floor(parsed.used)));
      }
    }
  } catch {
    // Fall through and reset corrupted storage cleanly
  }

  const resetQuota: DailyQuota = {
    limit: MAX_DAILY_SCANS,
    used: 0,
    remaining: MAX_DAILY_SCANS,
    dateKey: todayLocal,
  };
  saveCachedDailyQuota(resetQuota);
  return 0;
}

export function getCachedDailyQuota(defaultLimit = MAX_DAILY_SCANS): DailyQuota {
  const todayLocal = getLocalDateKey();
  const limit = Math.max(1, defaultLimit);
  const used = Math.min(limit, getDailyScanCount());
  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    dateKey: todayLocal,
  };
}

export function mergeDailyQuota(
  incoming: DailyQuota,
  defaultLimit = MAX_DAILY_SCANS
): DailyQuota {
  const todayLocal = getLocalDateKey();
  const currentLocalUsed = getDailyScanCount();
  const limit = Math.max(1, incoming.limit || defaultLimit);
  const used =
    incoming.dateKey === todayLocal
      ? Math.min(limit, Math.max(currentLocalUsed, Math.max(0, Math.floor(incoming.used))))
      : currentLocalUsed;

  const merged: DailyQuota = {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    dateKey: todayLocal,
  };
  saveCachedDailyQuota(merged);
  return merged;
}

export function hasAcceptedDisclaimer(): boolean {
  try {
    return localStorage.getItem(DISCLAIMER_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setDisclaimerAccepted(accepted: boolean): void {
  try {
    localStorage.setItem(DISCLAIMER_KEY, accepted ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function getSavedTheme(): ThemeMode {
  try {
    return localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
  } catch {
    return 'dark';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}

export function getSavedTextSize(): TextSizeMode {
  try {
    const val = localStorage.getItem(TEXT_SIZE_KEY);
    if (val === 'small' || val === 'normal' || val === 'large' || val === 'xlarge') {
      return val;
    }
    return 'normal';
  } catch {
    return 'normal';
  }
}

export function saveTextSize(size: TextSizeMode): void {
  try {
    localStorage.setItem(TEXT_SIZE_KEY, size);
  } catch {
    // Ignore storage errors
  }
}

export function getSavedFontFamily(): FontFamilyMode {
  try {
    const val = localStorage.getItem(FONT_FAMILY_KEY);
    if (val === 'modern' || val === 'rounded' || val === 'editorial' || val === 'easyread') {
      return val;
    }
    return 'modern';
  } catch {
    return 'modern';
  }
}

export function saveFontFamily(font: FontFamilyMode): void {
  try {
    localStorage.setItem(FONT_FAMILY_KEY, font);
  } catch {
    // Ignore storage errors
  }
}

export function getSavedSoundFeedback(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_FEEDBACK_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundFeedback(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_FEEDBACK_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function getSavedVibrationFeedback(): boolean {
  try {
    const raw = localStorage.getItem(VIBRATION_FEEDBACK_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveVibrationFeedback(enabled: boolean): void {
  try {
    localStorage.setItem(VIBRATION_FEEDBACK_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage errors
  }
}

export function getSavedMotionLevel(): MotionLevel {
  try {
    const parsed = Number(localStorage.getItem(MOTION_LEVEL_KEY));
    if (parsed === 1 || parsed === 2 || parsed === 3 || parsed === 4 || parsed === 5) {
      return parsed;
    }
    return 5;
  } catch {
    return 5;
  }
}

export function saveMotionLevel(level: MotionLevel): void {
  try {
    localStorage.setItem(MOTION_LEVEL_KEY, String(level));
  } catch {
    // Ignore storage errors
  }
}

export function getSavedUsername(): string {
  try {
    const raw = localStorage.getItem(USERNAME_KEY);
    const cleaned = (raw ?? '').trim().slice(0, MAX_USERNAME_LENGTH);
    return cleaned || DEFAULT_USERNAME;
  } catch {
    return DEFAULT_USERNAME;
  }
}

export function saveUsername(name: string): string {
  const cleaned = name.trim().slice(0, MAX_USERNAME_LENGTH) || DEFAULT_USERNAME;
  try {
    localStorage.setItem(USERNAME_KEY, cleaned);
  } catch {
    // Ignore storage errors
  }
  return cleaned;
}

export function getSavedAvatarImage(): string | null {
  try {
    const raw = localStorage.getItem(AVATAR_IMAGE_KEY);
    if (raw && raw.startsWith('data:image/')) {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveAvatarImage(dataUrl: string | null): void {
  try {
    if (!dataUrl) {
      localStorage.removeItem(AVATAR_IMAGE_KEY);
    } else {
      localStorage.setItem(AVATAR_IMAGE_KEY, dataUrl);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function getSavedUserApiKey(): string | null {
  try {
    const raw = localStorage.getItem(USER_API_KEY_STORAGE_KEY);
    const cleaned = (raw ?? '').trim();
    return cleaned || null;
  } catch {
    return null;
  }
}

export function saveUserApiKey(key: string | null): void {
  try {
    const cleaned = (key ?? '').trim();
    if (!cleaned) {
      localStorage.removeItem(USER_API_KEY_STORAGE_KEY);
    } else {
      localStorage.setItem(USER_API_KEY_STORAGE_KEY, cleaned);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Downloads all locally stored Library items and preferences as a clean JSON backup.
 */
export function exportUserDataJson(items: LibraryItem[]): void {
  const payload = {
    app: 'Expiry Check',
    exportedAt: new Date().toISOString(),
    preferences: {
      theme: getSavedTheme(),
      textSize: getSavedTextSize(),
      fontFamily: getSavedFontFamily(),
      motionLevel: getSavedMotionLevel(),
      soundEnabled: getSavedSoundFeedback(),
      vibrationEnabled: getSavedVibrationFeedback(),
    },
    library: items.map((item) => ({
      productName: item.productName,
      validUntil: item.validUntil,
      status: item.status,
      isDemo: Boolean(item.isDemo),
    })),
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `expiry-check-data-${getLocalDateKey()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Resets local user preferences cleanly (keeps disclaimer accepted and demo-seeded flag
 * so "Clear all data" leaves the Library genuinely empty).
 */
export function resetLocalPreferences(): void {
  const keysToClear = [
    THEME_KEY,
    TEXT_SIZE_KEY,
    FONT_FAMILY_KEY,
    SOUND_FEEDBACK_KEY,
    VIBRATION_FEEDBACK_KEY,
    MOTION_LEVEL_KEY,
    'expiry_check_avatar_image',
    'expiry_check_username',
    'expiry_check_camera_permission_allowed',
    USER_API_KEY_STORAGE_KEY,
  ];
  try {
    keysToClear.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Ignore storage restrictions
  }
}
