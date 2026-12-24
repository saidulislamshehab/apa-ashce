import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export const globalRateLimit = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please slow down!' },
});

export const submitScoreRateLimit = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.scoreSubmitLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Score submission rate limit reached. Wait a minute.' },
});
