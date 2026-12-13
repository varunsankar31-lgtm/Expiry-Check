/**
 * FILE: server/04_routes/scanRoute.ts
 * ROLE: Handles POST /api/scan by validating keys, enforcing daily limits, invoking Gemini OCR, and mapping errors.
 * USED BY: server/04_routes/index.ts
 * DEPENDS ON: server/01_core/runtimeConfig.ts, server/02_ai_engine/geminiClient.ts, server/03_limits_and_keys/keyValidator.ts, server/03_limits_and_keys/quotaStore.ts
 */

import type { Request, Response } from 'express';
import {
  ALLOWED_MIME_TYPES,
  DAILY_SCAN_LIMIT,
  MAX_IMAGE_BASE64_LENGTH,
} from '../01_core/runtimeConfig.ts';
import {
  extractLabelFromImage,
  getGeminiClient,
} from '../02_ai_engine/geminiClient.ts';
import { extractUserApiKey } from '../03_limits_and_keys/keyValidator.ts';
import {
  getQuotaSnapshot,
  incrementDailyUsage,
} from '../03_limits_and_keys/quotaStore.ts';

interface ScanRequestBody {
  imageBase64?: unknown;
  mimeType?: unknown;
}

export async function scanRoute(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  const { hasRawHeader, validKey: userApiKey } = extractUserApiKey(req);
  const usingCustomKey = Boolean(userApiKey);

  try {
    const currentQuota = await getQuotaSnapshot(req);

    if (hasRawHeader && !userApiKey) {
      res.status(400).json({
        error: 'The provided Gemini API key format looks invalid.',
        quota: currentQuota,
      });
      return;
    }

    if (!usingCustomKey && currentQuota.remaining <= 0) {
      res.status(429).json({
        error: `Daily scan limit reached (${DAILY_SCAN_LIMIT}/${DAILY_SCAN_LIMIT}). Your limit resets automatically at midnight.`,
        quota: currentQuota,
      });
      return;
    }

    const { imageBase64, mimeType } = (req.body || {}) as ScanRequestBody;
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'No image data provided.', quota: currentQuota });
      return;
    }

    const normalizedMime =
      typeof mimeType === 'string' && ALLOWED_MIME_TYPES.has(mimeType.toLowerCase())
        ? mimeType.toLowerCase()
        : 'image/jpeg';

    const cleanBase64 = imageBase64.includes(',')
      ? imageBase64.slice(imageBase64.indexOf(',') + 1)
      : imageBase64;

    if (cleanBase64.length > MAX_IMAGE_BASE64_LENGTH) {
      res.status(413).json({
        error: 'Photo is too large. Please capture a closer photo.',
        quota: currentQuota,
      });
      return;
    }

    const ai = getGeminiClient(userApiKey);
    if (!ai) {
      res.status(503).json({
        error: 'Scanner service is not configured yet. Please check Settings > Secrets.',
        quota: currentQuota,
      });
      return;
    }

    const extracted = await extractLabelFromImage({
      ai,
      mimeType: normalizedMime,
      base64Data: cleanBase64,
    });

    const updatedQuota = usingCustomKey
      ? currentQuota
      : await incrementDailyUsage(req);

    res.json({ ...extracted, quota: updatedQuota });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('Error in POST /api/scan:', message);
    const quota = await getQuotaSnapshot(req);

    if (message === 'EMPTY_SCANNER_RESPONSE') {
      res.status(502).json({
        error: 'The scanner returned an empty response. Please try again.',
        quota,
      });
      return;
    }
    if (message === 'INVALID_SCANNER_JSON') {
      res.status(502).json({
        error: 'Could not read the scanner response clearly. Please try again.',
        quota,
      });
      return;
    }
    if (
      message.includes('API_KEY_INVALID') ||
      message.includes('PERMISSION_DENIED') ||
      message.includes('403')
    ) {
      res.status(403).json({
        error: usingCustomKey
          ? 'The provided Gemini API key was rejected. Please verify your key.'
          : 'Scanner key configuration issue. Please check Settings > Secrets.',
        quota,
      });
      return;
    }
    if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
      res.status(429).json({
        error: 'Too many requests right now. Please wait a moment and try again.',
        quota,
      });
      return;
    }
    res.status(500).json({
      error: 'Network or scanner error. Please check your connection and try again.',
      quota,
    });
  }
}
