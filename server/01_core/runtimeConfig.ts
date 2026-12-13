/**
 * FILE: server/01_core/runtimeConfig.ts
 * ROLE: Centralizes all server runtime settings, limits, MIME allowlists, and API key lookup.
 * USED BY: server.ts, api/index.ts, server/02_ai_engine/geminiClient.ts, server/03_limits_and_keys/quotaStore.ts, server/04_routes/healthRoute.ts, server/04_routes/scanRoute.ts
 * DEPENDS ON: None
 */

const parsedPort = Number(process.env.PORT);
export const PORT =
  Number.isFinite(parsedPort) && parsedPort > 0 ? Math.floor(parsedPort) : 3000;

const parsedDailyLimit = Number(process.env.DAILY_SCAN_LIMIT);
export const DAILY_SCAN_LIMIT =
  Number.isFinite(parsedDailyLimit) && parsedDailyLimit > 0
    ? Math.floor(parsedDailyLimit)
    : 7;

export const GEMINI_MODEL = (
  process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
).trim();

export const JSON_BODY_LIMIT = '12mb';
export const MAX_IMAGE_BASE64_LENGTH = 10_500_000;

export const ALLOWED_MIME_TYPES = new Set<string>([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const PLACEHOLDER_KEYS = new Set<string>([
  'MY_GEMINI_API_KEY',
  'YOUR_GEMINI_API_KEY',
  'REPLACE_ME',
  'CHANGE_ME',
]);

export function getServerGeminiApiKey(): string | null {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key || PLACEHOLDER_KEYS.has(key.toUpperCase())) {
    return null;
  }
  return key;
}
