import { Router } from 'express';
import { dbMode, memoryStore } from '../db/mongoose.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'apa-ashce-api',
    dbMode,
    cachedScores: memoryStore.scores.length,
    timestamp: new Date().toISOString(),
  });
});
