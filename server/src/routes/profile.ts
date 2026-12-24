import { Router } from 'express';
import { z } from 'zod';
import { dbMode, memoryStore } from '../db/mongoose.js';
import { ProfileModel } from '../db/models.js';
import { sanitizeUsername } from '../utils/moderation.js';

export const profileRouter = Router();

const updateProfileSchema = z.object({
  unlockedVehicles: z.array(z.string()).max(16).optional(),
  unlockedAchievements: z.array(z.string()).max(30).optional(),
});

profileRouter.get('/:username', async (req, res) => {
  const mod = sanitizeUsername(req.params.username);
  if (!mod.ok) {
    res.status(400).json({ error: mod.error });
    return;
  }

  if (dbMode === 'mongodb') {
    const prof = await ProfileModel.findOne({ username: mod.username }).lean();
    if (!prof) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    res.json(prof);
    return;
  }

  const prof = memoryStore.profiles.get(mod.username);
  if (!prof) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  res.json(prof);
});

profileRouter.put('/:username', async (req, res) => {
  const mod = sanitizeUsername(req.params.username);
  if (!mod.ok) {
    res.status(400).json({ error: mod.error });
    return;
  }
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update payload' });
    return;
  }

  if (dbMode === 'mongodb') {
    const updated = await ProfileModel.findOneAndUpdate(
      { username: mod.username },
      { $set: parsed.data },
      { upsert: true, new: true }
    ).lean();
    res.json(updated);
    return;
  }

  const prev = memoryStore.profiles.get(mod.username) ?? {
    username: mod.username,
    unlockedVehicles: ['old_sedan'],
    unlockedAchievements: [],
    bestScore: 0,
    endlessBestScore: 0,
    runsCompleted: 0,
    updatedAt: new Date(),
  };
  const next = {
    ...prev,
    ...parsed.data,
    updatedAt: new Date(),
  };
  memoryStore.profiles.set(mod.username, next);
  res.json(next);
});
