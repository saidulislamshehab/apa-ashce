import type { Difficulty, ScoreBreakdown } from '../../types/game';
import { DIFFICULTY_CONFIG } from '../config/difficultyConfig';

export const DIFFICULTY_MULTIPLIERS: Record<Difficulty, number> = {
  hard: DIFFICULTY_CONFIG.hard.scoreMultiplier,
  extreme: DIFFICULTY_CONFIG.extreme.scoreMultiplier,
  nightmare: DIFFICULTY_CONFIG.nightmare.scoreMultiplier,
};

export function computeScoreBreakdown(input: {
  won: boolean;
  timeRemainingSec: number;
  remainingHpPct: number;
  driftScore: number;
  targetHits: number;
  nearMisses: number;
  checkpointReached: number;
  civilianHits: number;
  decoyHits: number;
  difficulty: Difficulty;
  winStreak: number;
}): ScoreBreakdown {
  const baseCompletion = input.won ? 1800 : 0;
  const timeBonus = input.won ? Math.round(Math.max(0, input.timeRemainingSec) * 28) : 0;
  const durabilityBonus = input.won ? Math.round(Math.max(0, input.remainingHpPct) * 14) : 0;
  const driftBonus = Math.round(input.driftScore);
  const precisionBonus = input.won && input.civilianHits === 0 ? 600 : input.decoyHits === 0 && input.won ? 280 : 0;
  const targetHitBonus = input.targetHits * 260;
  const avoidedTrafficBonus = input.nearMisses * 110;
  const checkpointBonus = input.checkpointReached * 180;
  const streakBonus = input.won ? Math.min(800, input.winStreak * 160) : 0;
  const collisionPenalty = input.civilianHits * 140 + input.decoyHits * 180;
  const difficultyMultiplier = DIFFICULTY_MULTIPLIERS[input.difficulty];

  const raw =
    baseCompletion +
    timeBonus +
    durabilityBonus +
    driftBonus +
    precisionBonus +
    targetHitBonus +
    avoidedTrafficBonus +
    checkpointBonus +
    streakBonus -
    collisionPenalty;

  const totalScore = Math.max(0, Math.round(raw * difficultyMultiplier));

  return {
    baseCompletion,
    timeBonus,
    durabilityBonus,
    driftBonus,
    precisionBonus,
    targetHitBonus,
    avoidedTrafficBonus,
    checkpointBonus,
    streakBonus,
    collisionPenalty,
    difficultyMultiplier,
    totalScore,
  };
}

export function computeStars(won: boolean, score: number, scorePar: number): number {
  if (!won) return 0;
  if (score >= scorePar * 1.2) return 3;
  if (score >= scorePar * 0.85) return 2;
  return 1;
}
