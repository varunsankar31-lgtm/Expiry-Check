/**
 * FILE: server/04_routes/index.ts
 * ROLE: Assembles all Expiry Check HTTP endpoints onto a single shared Express router.
 * USED BY: server.ts, api/index.ts
 * DEPENDS ON: server/04_routes/healthRoute.ts, server/04_routes/quotaRoute.ts, server/04_routes/scanRoute.ts
 */

import { Router } from 'express';
import type { Request, Response } from 'express';
import { healthRoute } from './healthRoute.ts';
import { quotaRoute } from './quotaRoute.ts';
import { scanRoute } from './scanRoute.ts';

export function createApiRouter(): Router {
  const router = Router();

  router.get('/health', healthRoute);
  router.get('/quota', quotaRoute);
  router.post('/scan', scanRoute);

  router.use((_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  return router;
}
