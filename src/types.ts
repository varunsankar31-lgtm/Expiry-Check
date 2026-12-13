export type ScreenId =
  | 'splash'
  | 'disclaimer'
  | 'exited'
  | 'home'
  | 'scanner'
  | 'library'
  | 'settings'
  | 'qa';

export type ThemeMode = 'dark' | 'light';

export type TextSizeMode = 'small' | 'normal' | 'large' | 'xlarge';

export type FontFamilyMode = 'modern' | 'rounded' | 'editorial' | 'easyread';

export type MotionLevel = 1 | 2 | 3 | 4 | 5;

export type NavigationDirection = 'forward' | 'back' | 'neutral';

export type VerdictStatus = 'ok' | 'expired' | 'unverified';

export type ExtractionConfidence = 'high' | 'medium' | 'low';

export interface DailyQuota {
  limit: number;
  used: number;
  remaining: number;
  dateKey: string;
}

/**
 * Exact 6-field strict JSON contract returned by Gemini vision extraction.
 * All date math and final verdicts are computed strictly in JavaScript.
 */
export interface RawLabelExtraction {
  product_name: string | null;
  manufacture_date: string | null; // "YYYY-MM-DD" | null
  printed_expiry_date: string | null; // "YYYY-MM-DD" | null
  shelf_life_months: number | null;
  pao_months: number | null;
  confidence: ExtractionConfidence;
}

export interface ScanApiResponse extends RawLabelExtraction {
  quota?: DailyQuota;
}

export interface LibraryItem {
  id: string;
  productName: string;
  /** Formatted "Month Year" (e.g. "Aug 2027") or empty string if unavailable */
  validUntil: string;
  /** Stored verdict status: Looks OK, Expired, or Couldn't verify */
  status: VerdictStatus;
  /** Backwards compatibility flag for earlier saved records */
  safe?: boolean;
  /** True only for the 6 first-launch demo items */
  isDemo?: boolean;
  createdAt: number;
}
