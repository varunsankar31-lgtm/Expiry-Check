/**
 * FILE: api/index.ts
 * ROLE: Thin Vercel Serverless Express adapter that mounts the shared backend API router.
 * USED BY: Vercel Serverless Runtime (via vercel.json)
 * DEPENDS ON: server/01_core/runtimeConfig.ts, server/04_routes/index.ts
 */

import express from 'express';
import { JSON_BODY_LIMIT } from '../server/01_core/runtimeConfig.ts';
import { createApiRouter } from '../server/04_routes/index.ts';

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: JSON_BODY_LIMIT }));
app.use('/api', createApiRouter());

export default app;
