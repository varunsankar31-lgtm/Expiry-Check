/**
 * FILE: server/04_routes/quotaRoute.ts
 * ROLE: Handles GET /api/quota to return the caller's remaining daily AI scan allowance.
 * USED BY: server/04_routes/index.ts
 * DEPENDS ON: server/03_limits_and_keys/quotaStore.ts
 */

import type { Request, Response } from 'express';
import { getQuotaSnapshot } from '../03_limits_and_keys/quotaStore.ts';

export async function quotaRoute(req: Request, res: Response): Promise<void> {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const quota = await getQuotaSnapshot(req);
    res.json(quota);
  } catch {
    res.status(500).json({ error: 'Could not retrieve daily quota.' });
  }
}
