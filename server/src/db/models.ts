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
    unlockedVehicles: { type: [String], default: ['old_sedan'] },
    unlockedAchievements: { type: [String], default: [] },
    bestScore: { type: Number, default: 0 },
    endlessBestScore: { type: Number, default: 0 },
    runsCompleted: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const ScoreModel = mongoose.models.ScoreEntry || mongoose.model('ScoreEntry', scoreEntrySchema);
export const ProfileModel = mongoose.models.PlayerProfile || mongoose.model('PlayerProfile', playerProfileSchema);
