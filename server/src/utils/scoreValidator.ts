import { z } from 'zod';

export const submitScoreSchema = z.object({
  username: z.string().min(2).max(24),
  missionId: z.string().min(3).max(40),
  mode: z.enum(['campaign', 'endless', 'daily']),
  difficulty: z.enum(['hard', 'extreme', 'nightmare']),
  vehicleId: z.enum([
    'old_sedan',
    'sports_car',
    'microbus',
    'patrol_car',
    'cng',
    'rickshaw',
    'mini_pickup',
    'local_truck',
  ]),
  score: z.number().int().min(0).max(250_000),
  timeSec: z.number().min(2).max(3600),
  targetHits: z.number().int().min(0).max(120),
  nearMisses: z.number().int().min(0).max(400),
  driftScore: z.number().int().min(0).max(120_000),
  remainingHpPct: z.number().min(0).max(100),
  civilianHits: z.number().int().min(0).max(200),
  endlessWave: z.number().int().min(1).max(100),
  seed: z.number().int().min(0),
  won: z.boolean(),
  checkpointReached: z.number().int().min(0).max(200),
  submissionKey: z.string().min(8).max(140),
});

export type SubmitScoreInput = z.infer<typeof submitScoreSchema>;

const DIFF_MULT: Record<SubmitScoreInput['difficulty'], number> = {
  hard: 1.0,
  extreme: 1.45,
  nightmare: 2.0,
};

/**
 * Validates score plausibility server-side to prevent blatant client tampering.
 */
export function validateScorePlausibility(data: SubmitScoreInput): {
  verified: boolean;
  suspicious: boolean;
  flags: string[];
  reason?: string;
} {
  const flags: string[] = [];
  const mult = DIFF_MULT[data.difficulty];

  if (data.won && data.timeSec < 6) {
    return { verified: false, suspicious: true, flags: ['impossible_time'], reason: 'Completion time is unrealistically short.' };
  }

  // Theoretical upper bound estimation matching ScoringSystem
  const baseMax = data.mode === 'endless' ? data.endlessWave * 2200 + 4000 : 1800 + 160 * 28 + 1400 + 800;
  const maxDrift = Math.min(data.driftScore, data.timeSec * 850);
  const maxTargetHits = data.targetHits * 340;
  const maxNearMiss = data.nearMisses * 140;
  const maxCp = data.checkpointReached * 220;
  const upperBound = Math.round((baseMax + maxDrift + maxTargetHits + maxNearMiss + maxCp) * mult * 1.35);

  if (data.score > upperBound) {
    flags.push('score_above_upper_bound');
    return {
      verified: false,
      suspicious: true,
      flags,
      reason: 'Score exceeds plausible game limits.',
    };
  }

  if (data.nearMisses > data.timeSec * 3.5) {
    flags.push('excessive_near_misses');
  }
  if (data.driftScore > data.timeSec * 900) {
    flags.push('excessive_drift_rate');
  }

  return {
    verified: flags.length === 0,
    suspicious: flags.length > 0,
    flags,
  };
}
