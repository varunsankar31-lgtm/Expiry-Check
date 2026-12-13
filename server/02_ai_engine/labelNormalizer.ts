/**
 * FILE: server/02_ai_engine/labelNormalizer.ts
 * ROLE: Sanitizes and validates raw OCR fields extracted by Gemini Vision into strict typed values.
 * USED BY: server/02_ai_engine/geminiClient.ts
 * DEPENDS ON: None
 */

export interface ExtractedLabelFields {
  product_name: string | null;
  manufacture_date: string | null;
  printed_expiry_date: string | null;
  shelf_life_months: number | null;
  pao_months: number | null;
  confidence: 'high' | 'medium' | 'low';
}

const IGNORED_NAME_VALUES = new Set<string>(['null', 'unknown', 'n/a', 'none']);

export function normalizeIsoDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;

  const [year, month, day] = trimmed.split('-').map(Number);
  if (year < 1990 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  return trimmed;
}

export function normalizePositiveNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0 && value <= 600) {
    return Math.round(value * 10) / 10;
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value.trim());
    if (Number.isFinite(parsed) && parsed > 0 && parsed <= 600) {
      return Math.round(parsed * 10) / 10;
    }
  }
  return null;
}

export function normalizeProductName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().slice(0, 64);
  if (!cleaned) return null;
  if (IGNORED_NAME_VALUES.has(cleaned.toLowerCase())) {
    return null;
  }
  return cleaned;
}

export function normalizeConfidence(value: unknown): 'high' | 'medium' | 'low' {
  if (value === 'high' || value === 'medium' || value === 'low') {
    return value;
  }
  return 'low';
}

export function normalizeExtractedPayload(
  raw: Record<string, unknown>
): ExtractedLabelFields {
  return {
    product_name: normalizeProductName(raw.product_name),
    manufacture_date: normalizeIsoDate(raw.manufacture_date),
    printed_expiry_date: normalizeIsoDate(raw.printed_expiry_date),
    shelf_life_months: normalizePositiveNumber(raw.shelf_life_months),
    pao_months: normalizePositiveNumber(raw.pao_months),
    confidence: normalizeConfidence(raw.confidence),
  };
}
