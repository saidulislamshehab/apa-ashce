import mongoose, { Schema } from 'mongoose';

const scoreEntrySchema = new Schema(
  {
    username: { type: String, required: true, trim: true, maxlength: 20, index: true },
    missionId: { type: String, required: true, index: true },
    mode: { type: String, enum: ['campaign', 'endless', 'daily'], required: true, index: true },
    difficulty: { type: String, enum: ['hard', 'extreme', 'nightmare'], required: true, index: true },
    vehicleId: { type: String, required: true },
    score: { type: Number, required: true, index: true },
    timeSec: { type: Number, required: true },
    won: { type: Boolean, required: true },
    verified: { type: Boolean, default: true },
    suspicious: { type: Boolean, default: false },
    flags: { type: [String], default: [] },
    submissionKey: { type: String, required: true, unique: true },
    seed: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const playerProfileSchema = new Schema(
  {
    username: { type: String, required: true, unique: true, trim: true, maxlength: 20 },
    coinBalance: { type: Number, default: 0, min: 0 },
    totalCoinsEarned: { type: Number, default: 0, min: 0 },
    totalCoinsSpent: { type: Number, default: 0, min: 0 },
    unlockedVehicles: { type: [String], default: ['old_sedan'] },
    purchasedCosmetics: { type: [String], default: [] },
    equippedCosmetics: { type: Schema.Types.Mixed, default: {} },
    unlockedAchievements: { type: [String], default: [] },
    dailyRewardStreak: { type: Number, default: 0, min: 0 },
    lastDailyRewardDate: { type: String, default: null },
    completedMissionRewards: { type: [String], default: [] },
    bestScore: { type: Number, default: 0 },
    endlessBestScore: { type: Number, default: 0 },
    runsCompleted: { type: Number, default: 0 },
    totalVictories: { type: Number, default: 0 },
    bestMissionTime: { type: Number, default: null },
  },
  { timestamps: true }
);

const coinTransactionSchema = new Schema(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, index: true, trim: true, maxlength: 20 },
    type: {
      type: String,
      enum: ['mission_reward', 'daily_reward', 'vehicle_purchase', 'cosmetic_purchase'],
      required: true,
      index: true,
    },
    amount: { type: Number, required: true },
    balanceAfter: { type: Number, required: true, min: 0 },
    description: { type: String, default: '' },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const ScoreModel = mongoose.models.ScoreEntry || mongoose.model('ScoreEntry', scoreEntrySchema);
export const ProfileModel = mongoose.models.PlayerProfile || mongoose.model('PlayerProfile', playerProfileSchema);
export const CoinTransactionModel =
  mongoose.models.CoinTransaction || mongoose.model('CoinTransaction', coinTransactionSchema);
