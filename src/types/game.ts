export type Language = 'en' | 'bn';

export type Difficulty = 'hard' | 'extreme' | 'nightmare';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type SteeringMode = 'tilt' | 'touch' | 'joystick';

export type CameraView = 'close' | 'far' | 'driver';

export type TiltSensitivity = 'low' | 'medium' | 'high';

export type GameMode = 'campaign' | 'endless' | 'daily';

export type Screen =
  | 'menu'
  | 'missions'
  | 'intro'
  | 'playing'
  | 'paused'
  | 'result'
  | 'garage'
  | 'leaderboard'
  | 'achievements'
  | 'settings'
  | 'howToPlay'
  | 'profile';

export type VehicleId =
  | 'old_sedan'
  | 'sports_car'
  | 'microbus'
  | 'patrol_car'
  | 'cng'
  | 'rickshaw'
  | 'mini_pickup'
  | 'local_truck';

export type PowerUpType =
  | 'nitro'
  | 'repair'
  | 'shield'
  | 'traction'
  | 'route_scanner'
  | 'decoy_detector';

export type EnvironmentTheme =
  | 'airport_highway'
  | 'dhaka_jam'
  | 'flyover'
  | 'mirpur_jam'
  | 'rural_shortcut'
  | 'foggy_night'
  | 'ferry_ghat'
  | 'convoy'
  | 'uturn_city'
  | 'final_escape'
  | 'december_mystery';

export type TrafficKind =
  | 'bus'
  | 'cng'
  | 'rickshaw'
  | 'truck'
  | 'sedan'
  | 'bicycle'
  | 'goat'
  | 'wedding_van';

export type ObstacleKind =
  | 'speed_breaker'
  | 'pothole'
  | 'barrier'
  | 'mud_patch'
  | 'construction'
  | 'railway_gate'
  | 'ferry_gate'
  | 'tea_stall_shortcut';

export type EnvironmentalEventKind =
  | 'bus_stop'
  | 'rickshaw_block'
  | 'goat_crossing'
  | 'signal_blackout'
  | 'wedding_procession'
  | 'tea_stall_comment'
  | 'decoy_taunt'
  | 'slow_truck';

export interface VehicleStats {
  topSpeed: number; // km/h arcade display
  acceleration: number; // 1-10
  handling: number; // 1-10
  durability: number; // max HP
  nitroCapacity: number; // max nitro
  mass: number; // affects ramming & mud penalty
}

export interface VehicleDef {
  id: VehicleId;
  nameEn: string;
  nameBn: string;
  taglineEn: string;
  taglineBn: string;
  primaryColor: string;
  accentColor: string;
  roofColor: string;
  stats: VehicleStats;
  unlockRequirementEn: string;
  unlockRequirementBn: string;
  defaultUnlocked?: boolean;
  isSecret?: boolean;
}

export interface MissionDef {
  id: string;
  number: number; // 1..10, 11 for secret, 0 for endless, 99 for daily
  titleEn: string;
  titleBn: string;
  locationEn: string;
  locationBn: string;
  objectiveEn: string;
  objectiveBn: string;
  theme: EnvironmentTheme;
  timeLimitSec: number;
  targetHp: number;
  targetBaseSpeed: number; // world units / s
  trafficDensity: number; // 0.3..1.4
  decoyCount: number;
  roadWidth: number; // world units
  lanes: number;
  fogDensity: number;
  rainIntensity: number; // 0..1
  timeOfDay: 'morning_fog' | 'day' | 'dusk' | 'night' | 'rain_day';
  hasFlyoverSplits: boolean;
  hasMud: boolean;
  hasRailwayCrossing: boolean;
  hasFerryGate: boolean;
  hasUTurnSegment: boolean;
  hasShortcuts: boolean;
  limitedNitro: boolean;
  checkpoints: number;
  fuelEnabled: boolean;
  secret?: boolean;
  scorePar: number;
}

export interface PowerUpDef {
  type: PowerUpType;
  nameEn: string;
  nameBn: string;
  color: string;
  durationSec: number;
  descriptionEn: string;
  descriptionBn: string;
}

export interface EasterEggDef {
  id: string;
  titleEn: string;
  titleBn: string;
  hintEn: string;
  hintBn: string;
  descriptionEn: string;
  descriptionBn: string;
  hidden: boolean;
  rewardTextEn?: string;
  rewardTextBn?: string;
}

export interface DialogueLine {
  id: string;
  speaker: 'apa' | 'driver' | 'npc' | 'tea_mama' | 'radio';
  textBn: string;
  textEn: string;
  audioKey: string;
  cooldownSec: number;
  trigger:
    | 'start'
    | 'jam'
    | 'shortcut'
    | 'speed_breaker'
    | 'decoy_hit'
    | 'target_hit'
    | 'low_time'
    | 'tea_stall'
    | 'goat'
    | 'win'
    | 'fail'
    | 'horn'
    | 'rumor'
    | 'uturn'
    | 'fog';
}

export interface GhostSample {
  t: number; // seconds
  x: number;
  z: number;
  yaw: number;
}

export interface ActiveDialogue {
  speaker: DialogueLine['speaker'];
  textBn: string;
  textEn: string;
  timestamp: number;
}

export interface MinimapBlip {
  x: number; // -1..1 normalized across road
  y: number; // -1..1 relative ahead/behind
  kind: 'player' | 'target' | 'decoy' | 'traffic' | 'checkpoint' | 'shortcut' | 'powerup';
}

export interface TargetHudStatus {
  id: string;
  label: string;
  hp: number;
  maxHp: number;
  disabled: boolean;
  distanceM: number;
  personality: 'evasive' | 'lane_changer' | 'erratic';
}

export interface HudSnapshot {
  speedKmh: number;
  gear: number;
  playerHp: number;
  playerMaxHp: number;
  targetHp: number;
  targetMaxHp: number;
  targetDistanceM: number;
  targets: TargetHudStatus[];
  targetsRemaining: number;
  targetsTotal: number;
  decoyCount: number;
  nitro: number;
  nitroMax: number;
  fuel: number;
  timeRemainingSec: number;
  elapsedSec: number;
  score: number;
  combo: number;
  checkpoint: number;
  totalCheckpoints: number;
  isDrifting: boolean;
  isBoosting: boolean;
  isOnMud: boolean;
  shieldActiveSec: number;
  tractionActiveSec: number;
  scannerActiveSec: number;
  detectorActiveSec: number;
  wrongWayWarning: boolean;
  routePrompt: string | null;
  activeEventText: string | null;
  activeDialogue: ActiveDialogue | null;
  discoveredDecoyWarning: string | null;
  targetRevealed: boolean;
  mode: GameMode;
  missionId: string;
  difficulty: Difficulty;
  endlessWave: number;
  minimap: MinimapBlip[];
  damageFlash: number; // 0..1
  hitFlash: number; // 0..1
  fps: number;
  nearMissCount: number;
  targetHits: number;
  driftScore: number;
  decoyHits: number;
  restarts?: number;
  isUTurnActive: boolean;
  shortcutPrompt: boolean;
  fpsLowWarning: boolean;
  mobileTiltActive: boolean;
  steeringMode: SteeringMode;
  tiltSteerValue: number; // -1..1 live indicator
  tiltConnected: boolean;
  distanceDrivenM: number;
  pendingCoins: number;
  roadCoinsCollected: number;
  coinPickupFlash: number;
  cameraView: CameraView;
}

export interface ScoreBreakdown {
  baseCompletion: number;
  timeBonus: number;
  durabilityBonus: number;
  driftBonus: number;
  precisionBonus: number;
  targetHitBonus: number;
  avoidedTrafficBonus: number;
  checkpointBonus: number;
  streakBonus: number;
  collisionPenalty: number;
  difficultyMultiplier: number;
  totalScore: number;
}

export interface MissionResult {
  won: boolean;
  reason: 'takedown' | 'timeout' | 'wrecked' | 'escaped' | 'fuel_out' | 'aborted';
  missionId: string;
  mode: GameMode;
  difficulty: Difficulty;
  vehicleId: VehicleId;
  timeSec: number;
  stars: number; // 0..3
  score: number;
  breakdown: ScoreBreakdown;
  remainingHpPct: number;
  targetHpPct: number;
  nearMisses: number;
  targetHits: number;
  decoyHits: number;
  driftScore: number;
  civilianHits: number;
  distanceM: number;
  endlessWave: number;
  targetsDisabled?: number;
  targetsTotal?: number;
  roadCoinsCollected?: number;
  coinReward?: {
    base: number;
    firstTime: number;
    noDecoy: number;
    accuracy: number;
    notDisabled: number;
    roadCoins: number;
    total: number;
    previousBalance: number;
    newBalance: number;
  };
  newlyUnlockedAchievements: string[];
  newlyUnlockedVehicles: VehicleId[];
  isPersonalBest: boolean;
  previousBest?: number;
  seed: number;
  checkpointReached: number;
}

export interface SettingsState {
  language: Language;
  graphics: GraphicsQuality;
  masterVolume: number;
  resolution: number;
  shadows: boolean;
  effects: boolean;
  cameraShake: boolean;
  skipIntros: boolean;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  voiceVolume: number; // 0..1
  muted: boolean;
  tiltSteering: boolean;
  steeringMode: SteeringMode;
  tiltSensitivity: TiltSensitivity;
  showFps: boolean;
  cameraView?: CameraView;
}

export interface LeaderboardEntry {
  id: string;
  username: string;
  rank: number;
  score: number;
  difficulty: Difficulty;
  missionId: string;
  mode: GameMode;
  timeSec: number;
  vehicleId: VehicleId;
  createdAt: string;
  verified: boolean;
}

export type LeaderboardPeriod = 'daily' | 'weekly' | 'all_time';
