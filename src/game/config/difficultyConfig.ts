import type { Difficulty } from '../../types/game';

export type TargetPersonality = 'evasive' | 'lane_changer' | 'erratic';

export interface DifficultyGameplayConfig {
  id: Difficulty;
  key: 'easy' | 'medium' | 'hard';
  labelEn: string;
  labelBn: string;
  descBn: string;
  descEn: string;
  /** Always EXACTLY 1 real APA target car per mission */
  realTargetCount: 1;
  /** Alias kept for compatibility with existing callers */
  targetCount: 1;
  /** Exact number of wrong/decoy SUVs spawned (1 / 2 / 3) */
  decoyCount: number;
  /** Starting HP of the single real APA target car (1000 / 2000 / 3000) */
  targetHP: number;
  /** Alias kept for compatibility with existing callers */
  targetHealth: number;
  /** Exact damage removed per valid hit (100 HP) */
  damagePerHit: number;
  /** Traffic density (0.25 / 0.50 / 0.75) */
  trafficDensity: number;
  /** Traffic vehicle speed multiplier */
  trafficSpeedFactor: number;
  /** Multiplier for road hazard/obstacle frequency */
  obstacleChance: number;
  /** Minimum longitudinal Z gap between spawned traffic cars */
  minTrafficZGap: number;
  /** Normalized AI skill/aggression (0.25 / 0.55 / 0.90) */
  aiDifficulty: number;
  /** Normalized decoy distraction aggressiveness (0.25 / 0.55 / 0.90) */
  decoyAggressiveness: number;
  /** Base speed multiplier for target AI */
  aiSpeedFactor: number;
  /** Decision interval [min, max] seconds between AI lane changes */
  aiDecisionInterval: [number, number];
  /** Lateral dodge/cut speed multiplier */
  aiEvadeStrength: number;
  /** Probability of tactical nitro burst when player closes in */
  aiNitroChance: number;
  /** Probability of sudden brake check */
  aiBrakeChance: number;
  /** Player nitro passive regen multiplier */
  nitroRegenFactor: number;
  /** Damage player takes from hitting civilian traffic */
  playerHitDamage: number;
  /** Extra mission seconds added to match higher HP targets */
  timeBonusSec: number;
  /** Expected completion duration (seconds) */
  expectedDuration: number;
  expectedDurationSec: number;
  /** Score multiplier */
  scoreMultiplier: number;
  /** Max traffic cap factor relative to graphics preset */
  trafficCapFactor: number;
}

/**
 * Centralized difficulty configuration requested by the game rules.
 * Every mission has EXACTLY ONE real APA target car; additional SUVs are decoys.
 */
export const difficultyConfig = {
  easy: {
    realTargetCount: 1 as const,
    decoyCount: 1,
    targetHP: 1000,
    damagePerHit: 100,
    trafficDensity: 0.25,
    aiDifficulty: 0.25,
    decoyAggressiveness: 0.25,
    expectedDuration: 30,
  },
  medium: {
    realTargetCount: 1 as const,
    decoyCount: 2,
    targetHP: 2000,
    damagePerHit: 100,
    trafficDensity: 0.50,
    aiDifficulty: 0.55,
    decoyAggressiveness: 0.55,
    expectedDuration: 60,
  },
  hard: {
    realTargetCount: 1 as const,
    decoyCount: 3,
    targetHP: 3000,
    damagePerHit: 100,
    trafficDensity: 0.75,
    aiDifficulty: 0.90,
    decoyAggressiveness: 0.90,
    expectedDuration: 90,
  },
};

/**
 * Maps project's internal Difficulty IDs to the Bengali UI tiers:
 * - 'hard'      -> সহজ (Easy)
 * - 'extreme'   -> মোটামুটি (Medium)
 * - 'nightmare' -> কঠিন (Hard)
 */
export const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyGameplayConfig> = {
  hard: {
    id: 'hard',
    key: 'easy',
    labelEn: 'Easy',
    labelBn: 'সহজ',
    descBn: '১টি আসল আপা · ১টি ডিকয় · ১০০০ HP',
    descEn: '1 Real APA · 1 Decoy · 1000 HP',
    realTargetCount: difficultyConfig.easy.realTargetCount,
    targetCount: difficultyConfig.easy.realTargetCount,
    decoyCount: difficultyConfig.easy.decoyCount,
    targetHP: difficultyConfig.easy.targetHP,
    targetHealth: difficultyConfig.easy.targetHP,
    damagePerHit: difficultyConfig.easy.damagePerHit,
    trafficDensity: difficultyConfig.easy.trafficDensity,
    trafficSpeedFactor: 0.85,
    obstacleChance: 0.5,
    minTrafficZGap: 38,
    aiDifficulty: difficultyConfig.easy.aiDifficulty,
    decoyAggressiveness: difficultyConfig.easy.decoyAggressiveness,
    aiSpeedFactor: 0.84,
    aiDecisionInterval: [2.2, 3.6],
    aiEvadeStrength: 0.72,
    aiNitroChance: 0.14,
    aiBrakeChance: 0.08,
    nitroRegenFactor: 1.25,
    playerHitDamage: 6,
    timeBonusSec: 0,
    expectedDuration: difficultyConfig.easy.expectedDuration,
    expectedDurationSec: difficultyConfig.easy.expectedDuration,
    scoreMultiplier: 1.0,
    trafficCapFactor: 0.35,
  },
  extreme: {
    id: 'extreme',
    key: 'medium',
    labelEn: 'Medium',
    labelBn: 'মোটামুটি',
    descBn: '১টি আসল আপা · ২টি ডিকয় · ২০০০ HP',
    descEn: '1 Real APA · 2 Decoys · 2000 HP',
    realTargetCount: difficultyConfig.medium.realTargetCount,
    targetCount: difficultyConfig.medium.realTargetCount,
    decoyCount: difficultyConfig.medium.decoyCount,
    targetHP: difficultyConfig.medium.targetHP,
    targetHealth: difficultyConfig.medium.targetHP,
    damagePerHit: difficultyConfig.medium.damagePerHit,
    trafficDensity: difficultyConfig.medium.trafficDensity,
    trafficSpeedFactor: 1.0,
    obstacleChance: 0.85,
    minTrafficZGap: 26,
    aiDifficulty: difficultyConfig.medium.aiDifficulty,
    decoyAggressiveness: difficultyConfig.medium.decoyAggressiveness,
    aiSpeedFactor: 0.94,
    aiDecisionInterval: [1.4, 2.5],
    aiEvadeStrength: 1.0,
    aiNitroChance: 0.28,
    aiBrakeChance: 0.18,
    nitroRegenFactor: 1.0,
    playerHitDamage: 10,
    timeBonusSec: 30,
    expectedDuration: difficultyConfig.medium.expectedDuration,
    expectedDurationSec: difficultyConfig.medium.expectedDuration,
    scoreMultiplier: 1.45,
    trafficCapFactor: 0.65,
  },
  nightmare: {
    id: 'nightmare',
    key: 'hard',
    labelEn: 'Hard',
    labelBn: 'কঠিন',
    descBn: '১টি আসল আপা · ৩টি ডিকয় · ৩০০০ HP',
    descEn: '1 Real APA · 3 Decoys · 3000 HP',
    realTargetCount: difficultyConfig.hard.realTargetCount,
    targetCount: difficultyConfig.hard.realTargetCount,
    decoyCount: difficultyConfig.hard.decoyCount,
    targetHP: difficultyConfig.hard.targetHP,
    targetHealth: difficultyConfig.hard.targetHP,
    damagePerHit: difficultyConfig.hard.damagePerHit,
    trafficDensity: difficultyConfig.hard.trafficDensity,
    trafficSpeedFactor: 1.12,
    obstacleChance: 1.2,
    minTrafficZGap: 18,
    aiDifficulty: difficultyConfig.hard.aiDifficulty,
    decoyAggressiveness: difficultyConfig.hard.decoyAggressiveness,
    aiSpeedFactor: 1.04,
    aiDecisionInterval: [0.85, 1.75],
    aiEvadeStrength: 1.32,
    aiNitroChance: 0.42,
    aiBrakeChance: 0.28,
    nitroRegenFactor: 0.85,
    playerHitDamage: 14,
    timeBonusSec: 60,
    expectedDuration: difficultyConfig.hard.expectedDuration,
    expectedDurationSec: difficultyConfig.hard.expectedDuration,
    scoreMultiplier: 2.0,
    trafficCapFactor: 0.95,
  },
};

export function getDifficultyConfig(difficulty: Difficulty): DifficultyGameplayConfig {
  return DIFFICULTY_CONFIG[difficulty] ?? DIFFICULTY_CONFIG.hard;
}

export const TARGET_PERSONALITIES: TargetPersonality[] = [
  'evasive',      // High-speed evasive driver
  'lane_changer', // Aggressive lane-changing driver
  'erratic',      // Unpredictable sudden accel/braking driver
];
