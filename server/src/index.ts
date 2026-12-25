import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { connectDatabase } from './db/mongoose.js';
import { globalRateLimit } from './middleware/rateLimit.js';
import { healthRouter } from './routes/health.js';
import { leaderboardRouter } from './routes/leaderboard.js';
import { profileRouter } from './routes/profile.js';
import { economyRouter } from './routes/economy.js';

async function bootstrap(): Promise<void> {
  await connectDatabase();

  const app = express();
  app.use(helmet());
  app.use(
    cors({
      origin: env.clientOrigin === '*' ? true : [env.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: false,
    })
  );
  app.use(express.json({ limit: '64kb' }));
  app.use(globalRateLimit);

  app.use('/api/health', healthRouter);
  app.use('/api/leaderboard', leaderboardRouter);
  app.use('/api/profile', profileRouter);
  app.use('/api/economy', economyRouter);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: 'Internal server error' });
  });

  app.listen(env.port, () => {
    console.log(`APA ASHCE? API listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
