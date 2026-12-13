/**
 * FILE: server/04_routes/healthRoute.ts
 * ROLE: Handles GET /api/health to report backend readiness and daily scan configuration.
 * USED BY: server/04_routes/index.ts
 * DEPENDS ON: server/01_core/runtimeConfig.ts
 */

import type { Request, Response } from 'express';
import {
  DAILY_SCAN_LIMIT,
  getServerGeminiApiKey,
} from '../01_core/runtimeConfig.ts';

export function healthRoute(_req: Request, res: Response): void {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    ok: true,
    scannerConfigured: Boolean(getServerGeminiApiKey()),
    dailyScanLimit: DAILY_SCAN_LIMIT,
  });
}
