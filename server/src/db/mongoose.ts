import mongoose from 'mongoose';
import { env } from '../config/env.js';

export interface MemoryScoreRecord {
  id: string;
  username: string;
  missionId: string;
  mode: 'campaign' | 'endless' | 'daily';
  difficulty: 'hard' | 'extreme' | 'nightmare';
  vehicleId: string;
  score: number;
  timeSec: number;
  won: boolean;
  verified: boolean;
  suspicious: boolean;
  flags: string[];
  submissionKey: string;
  createdAt: Date;
}

export interface MemoryProfileRecord {
  username: string;
  unlockedVehicles: string[];
  unlockedAchievements: string[];
  bestScore: number;
  endlessBestScore: number;
  runsCompleted: number;
  updatedAt: Date;
}

export let dbMode: 'mongodb' | 'memory' = 'memory';

export const memoryStore = {
  scores: [] as MemoryScoreRecord[],
  submissionKeys: new Set<string>(),
  profiles: new Map<string, MemoryProfileRecord>(),
};

export async function connectDatabase(): Promise<void> {
  if (!env.mongoUri) {
    console.log('[DB] MONGODB_URI not set — running with in-memory leaderboard store.');
    dbMode = 'memory';
    return;
  }

  try {
    await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 2500 });
    dbMode = 'mongodb';
    console.log('[DB] Connected to MongoDB.');
  } catch (err) {
    console.warn('[DB] MongoDB unavailable — falling back to in-memory store.', (err as Error).message);
    dbMode = 'memory';
  }
}
