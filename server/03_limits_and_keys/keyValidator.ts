/**
 * FILE: server/03_limits_and_keys/keyValidator.ts
 * ROLE: Validates an optional per-request custom Gemini API key header strictly in memory.
 * USED BY: server/04_routes/scanRoute.ts
 * DEPENDS ON: None
 */

import type { Request } from 'express';

const USER_API_KEY_PATTERN = /^[A-Za-z0-9_\-]{20,256}$/;

export interface ExtractedUserKey {
  hasRawHeader: boolean;
  validKey: string | null;
}

export function extractUserApiKey(req: Request): ExtractedUserKey {
  const rawHeader = req.headers['x-user-api-key'];
  const candidate =
    (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader)?.trim() || '';

  if (!candidate) {
    return { hasRawHeader: false, validKey: null };
  }

  const validKey = USER_API_KEY_PATTERN.test(candidate) ? candidate : null;
  return { hasRawHeader: true, validKey };
}
