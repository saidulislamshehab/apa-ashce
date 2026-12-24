import { Router } from 'express';
import { dbMode, memoryStore } from '../db/mongoose.js';
import { ScoreModel, ProfileModel } from '../db/models.js';
import { submitScoreRateLimit } from '../middleware/rateLimit.js';
import { sanitizeUsername } from '../utils/moderation.js';
import { submitScoreSchema, validateScorePlausibility } from '../utils/scoreValidator.js';

export const leaderboardRouter = Router();

function getPeriodCutoff(period: string): Date | null {
  const now = Date.now();
  if (period === 'daily') return new Date(now - 24 * 60 * 60 * 1000);
  if (period === 'weekly') return new Date(now - 7 * 24 * 60 * 60 * 1000);
  return null;
}

leaderboardRouter.get('/', async (req, res) => {
  const period = String(req.query.period || 'all_time');
  const missionId = req.query.missionId ? String(req.query.missionId) : undefined;
  const mode = req.query.mode ? String(req.query.mode) : undefined;
  const difficulty = req.query.difficulty ? String(req.query.difficulty) : undefined;
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 50)));
  const cutoff = getPeriodCutoff(period);

  if (dbMode === 'mongodb') {
    const query: Record<string, unknown> = { suspicious: false };
    if (missionId) query.missionId = missionId;
    if (mode) query.mode = mode;
    if (difficulty) query.difficulty = difficulty;
    if (cutoff) query.createdAt = { $gte: cutoff };

    const docs = await ScoreModel.find(query).sort({ score: -1, timeSec: 1 }).limit(limit).lean();
    const entries = docs.map((d, i) => ({
      id: String(d._id),
      rank: i + 1,
      username: d.username,
      score: d.score,
      difficulty: d.difficulty,
      missionId: d.missionId,
      mode: d.mode,
      timeSec: d.timeSec,
      vehicleId: d.vehicleId,
      createdAt: d.createdAt,
      verified: d.verified,
    }));
    res.json({ period, dbMode, entries });
    return;
  }

  // Memory fallback
  const filtered = memoryStore.scores
    .filter((s) => !s.suspicious)
    .filter((s) => !missionId || s.missionId === missionId)
    .filter((s) => !mode || s.mode === mode)
    .filter((s) => !difficulty || s.difficulty === difficulty)
    .filter((s) => !cutoff || s.createdAt >= cutoff)
    .sort((a, b) => b.score - a.score || a.timeSec - b.timeSec)
    .slice(0, limit)
    .map((s, i) => ({
      id: s.id,
      rank: i + 1,
      username: s.username,
      score: s.score,
      difficulty: s.difficulty,
      missionId: s.missionId,
      mode: s.mode,
      timeSec: s.timeSec,
      vehicleId: s.vehicleId,
      createdAt: s.createdAt.toISOString(),
      verified: s.verified,
    }));

  res.json({ period, dbMode, entries: filtered });
});

leaderboardRouter.post('/submit', submitScoreRateLimit, async (req, res) => {
  const parsed = submitScoreSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid score payload', details: parsed.error.flatten() });
    return;
  }

  const data = parsed.data;
  const mod = sanitizeUsername(data.username);
  if (!mod.ok) {
    res.status(400).json({ error: mod.error });
    return;
  }

  const check = validateScorePlausibility(data);
  if (check.reason) {
    res.status(422).json({ error: check.reason, flags: check.flags });
    return;
  }

  if (dbMode === 'mongodb') {
    const existing = await ScoreModel.findOne({ submissionKey: data.submissionKey }).lean();
    if (existing) {
      res.status(409).json({ error: 'Duplicate submission ignored.' });
      return;
    }

    const doc = await ScoreModel.create({
      username: mod.username,
      missionId: data.missionId,
      mode: data.mode,
      difficulty: data.difficulty,
      vehicleId: data.vehicleId,
      score: data.score,
      timeSec: data.timeSec,
      won: data.won,
      verified: check.verified,
      suspicious: check.suspicious,
      flags: check.flags,
      submissionKey: data.submissionKey,
      seed: data.seed,
    });

    await ProfileModel.findOneAndUpdate(
      { username: mod.username },
      {
        $max: {
          bestScore: data.score,
          endlessBestScore: data.mode === 'endless' ? data.score : 0,
        },
        $inc: { runsCompleted: 1 },
      },
      { upsert: true }
    );

    const higherCount = await ScoreModel.countDocuments({
      missionId: data.missionId,
      score: { $gt: data.score },
      suspicious: false,
    });

    res.status(201).json({
      ok: true,
      id: String(doc._id),
      rank: higherCount + 1,
      verified: check.verified,
      message: 'Score verified and recorded!',
    });
    return;
  }

  // Memory fallback
  if (memoryStore.submissionKeys.has(data.submissionKey)) {
    res.status(409).json({ error: 'Duplicate submission ignored.' });
    return;
  }
  memoryStore.submissionKeys.add(data.submissionKey);

  const record = {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    username: mod.username,
    missionId: data.missionId,
    mode: data.mode,
    difficulty: data.difficulty,
    vehicleId: data.vehicleId,
    score: data.score,
    timeSec: data.timeSec,
    won: data.won,
    verified: check.verified,
    suspicious: check.suspicious,
    flags: check.flags,
    submissionKey: data.submissionKey,
    createdAt: new Date(),
  };
  memoryStore.scores.push(record);

  const prevProf = memoryStore.profiles.get(mod.username);
  memoryStore.profiles.set(mod.username, {
    username: mod.username,
    unlockedVehicles: prevProf?.unlockedVehicles ?? ['old_sedan'],
    unlockedAchievements: prevProf?.unlockedAchievements ?? [],
    bestScore: Math.max(prevProf?.bestScore ?? 0, data.score),
    endlessBestScore: Math.max(prevProf?.endlessBestScore ?? 0, data.mode === 'endless' ? data.score : 0),
    runsCompleted: (prevProf?.runsCompleted ?? 0) + 1,
    updatedAt: new Date(),
  });

  const rank =
    memoryStore.scores.filter((s) => s.missionId === data.missionId && !s.suspicious && s.score > data.score).length + 1;

  res.status(201).json({
    ok: true,
    id: record.id,
    rank,
    verified: check.verified,
    message: 'Score recorded (in-memory mode)!',
  });
});
