import type { Difficulty } from '../../types/game';

export type TargetPersonality = 'evasive' | 'lane_changer' | 'erratic';

export interface DifficultyGameplayConfig {
  id: Difficulty;
  labelEn: string;
  labelBn: string;
  descBn: string;
  descEn: string;
  /** Exact number of real APA getaway target cars that spawn (1 / 2 / 3) */
  targetCount: number;
  /** Individual HP for each APA target car */
  targetHealth: number;
  /** Multiplier applied to mission trafficDensity */
  trafficDensity: number;
  /** Traffic vehicle speed multiplier */
  trafficSpeedFactor: number;
  /** Multiplier for road hazard/obstacle frequency */
  obstacleChance: number;
  /** Minimum longitudinal Z gap between spawned traffic cars */
  minTrafficZGap: number;
  /** Normalized AI skill/aggression (0..1) */
  aiDifficulty: number;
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
  /** Extra mission seconds added to accommodate multi-target chases */
  timeBonusSec: number;
  /** Expected completion duration (seconds) */
  expectedDurationSec: number;
  /** Score multiplier */
  scoreMultiplier: number;
  /** Max traffic cap factor relative to graphics preset */
  trafficCapFactor: number;
}

/**
 * Centralized difficulty configuration controlling actual gameplay parameters.
 * Maps project's internal Difficulty IDs to the Bengali UI tiers:
 * - 'hard'      -> সহজ (Easy)
 * - 'extreme'   -> মোটামুটি (Medium)
 * - 'nightmare' -> কঠিন (Hard)
 */
export const DIFFICULTY_CONFIG: Record<Difficulty, DifficultyGameplayConfig> = {
  hard: {
    id: 'hard',
    labelEn: 'Easy',
    labelBn: 'সহজ',
    descBn: '১টি আপার গাড়ি · কম ট্রাফিক',
    descEn: '1 APA car · Low traffic',
    targetCount: 1,
    targetHealth: 100,
    trafficDensity: 0.3,
    trafficSpeedFactor: 0.85,
    obstacleChance: 0.55,
    minTrafficZGap: 38,
    aiDifficulty: 0.25,
    aiSpeedFactor: 0.84,
    aiDecisionInterval: [2.2, 3.6],
    aiEvadeStrength: 0.72,
    aiNitroChance: 0.14,
    aiBrakeChance: 0.08,
    nitroRegenFactor: 1.25,
    playerHitDamage: 6,
    timeBonusSec: 0,
    expectedDurationSec: 30,
    scoreMultiplier: 1.0,
    trafficCapFactor: 0.42,
  },
  extreme: {
    id: 'extreme',
    labelEn: 'Medium',
    labelBn: 'মোটামুটি',
    descBn: '২টি আপার গাড়ি · মাঝারি ট্রাফিক',
    descEn: '2 APA cars · Medium traffic',
    targetCount: 2,
    targetHealth: 120,
    trafficDensity: 0.62,
    trafficSpeedFactor: 1.0,
    obstacleChance: 0.88,
    minTrafficZGap: 25,
    aiDifficulty: 0.55,
    aiSpeedFactor: 0.94,
    aiDecisionInterval: [1.4, 2.5],
    aiEvadeStrength: 1.0,
    aiNitroChance: 0.28,
    aiBrakeChance: 0.18,
    nitroRegenFactor: 1.0,
    playerHitDamage: 10,
    timeBonusSec: 20,
    expectedDurationSec: 55,
    scoreMultiplier: 1.45,
    trafficCapFactor: 0.72,
  },
  nightmare: {
    id: 'nightmare',
    labelEn: 'Hard',
    labelBn: 'কঠিন',
    descBn: '৩টি আপার গাড়ি · বেশি ট্রাফিক',
    descEn: '3 APA cars · High traffic',
    targetCount: 3,
    targetHealth: 150,
    trafficDensity: 0.95,
    trafficSpeedFactor: 1.12,
    obstacleChance: 1.2,
    minTrafficZGap: 18,
    aiDifficulty: 0.85,
    aiSpeedFactor: 1.04,
    aiDecisionInterval: [0.85, 1.75],
    aiEvadeStrength: 1.32,
    aiNitroChance: 0.42,
    aiBrakeChance: 0.28,
    nitroRegenFactor: 0.82,
    playerHitDamage: 14,
    timeBonusSec: 45,
    expectedDurationSec: 80,
    scoreMultiplier: 2.0,
    trafficCapFactor: 1.0,
  },
};

export function getDifficultyConfig(difficulty: Difficulty): DifficultyGameplayConfig {
  return DIFFICULTY_CONFIG[difficulty] ?? DIFFICULTY_CONFIG.hard;
}

export const TARGET_PERSONALITIES: TargetPersonality[] = [
  'evasive',      // Car 1: High-speed evasive driver
  'lane_changer', // Car 2: Aggressive lane-changing driver
  'erratic',      // Car 3: Unpredictable sudden accel/braking driver
];
