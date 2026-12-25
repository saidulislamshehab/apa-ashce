import { Router } from 'express';
import { z } from 'zod';
import { CoinTransactionModel, ProfileModel } from '../db/models.js';
import {
  SERVER_ECONOMY_CONFIG,
  getDailyRewardForStreak,
  getUtcDateKey,
} from '../config/economyConfig.js';

export const economyRouter = Router();

const claimMissionSchema = z.object({
  username: z.string().trim().min(2).max(20),
  transactionId: z.string().trim().min(6).max(80),
  missionId: z.string().trim().min(2).max(40),
  difficulty: z.enum(['hard', 'extreme', 'nightmare']),
  won: z.boolean(),
  timeSec: z.number().min(0).max(3600),
  targetHits: z.number().int().min(0).max(200),
  decoyHits: z.number().int().min(0).max(200),
  civilianHits: z.number().int().min(0).max(200),
  remainingHpPct: z.number().min(0).max(100),
  roadCoinsCollected: z.number().int().min(0).max(SERVER_ECONOMY_CONFIG.bonuses.maxRoadCoinsPerRun),
});

const purchaseSchema = z.object({
  username: z.string().trim().min(2).max(20),
  transactionId: z.string().trim().min(6).max(80),
  itemId: z.string().trim().min(2).max(40),
});

const dailySchema = z.object({
  username: z.string().trim().min(2).max(20),
});

async function getOrCreateProfile(username: string) {
  return ProfileModel.findOneAndUpdate(
    { username },
    {
      $setOnInsert: {
        username,
        coinBalance: 0,
        totalCoinsEarned: 0,
        totalCoinsSpent: 0,
        unlockedVehicles: ['old_sedan'],
        purchasedCosmetics: [],
        dailyRewardStreak: 0,
        lastDailyRewardDate: null,
        completedMissionRewards: [],
      },
    },
    { upsert: true, new: true }
  );
}

// GET /api/economy/:username — fetch full player economy profile
economyRouter.get('/:username', async (req, res) => {
  try {
    const username = req.params.username.trim().slice(0, 20);
    if (username.length < 2) {
      return res.status(400).json({ error: 'Invalid username' });
    }
    const profile = await getOrCreateProfile(username);
    const today = getUtcDateKey();
    const canClaimDaily = profile.lastDailyRewardDate !== today;
    const yesterday = getUtcDateKey(new Date(Date.now() - 86400000));
    const nextStreak =
      profile.lastDailyRewardDate === yesterday
        ? (profile.dailyRewardStreak % 7) + 1
        : canClaimDaily
          ? 1
          : profile.dailyRewardStreak;

    return res.json({
      username: profile.username,
      coinBalance: profile.coinBalance,
      totalCoinsEarned: profile.totalCoinsEarned,
      totalCoinsSpent: profile.totalCoinsSpent,
      unlockedVehicles: profile.unlockedVehicles,
      purchasedCosmetics: profile.purchasedCosmetics,
      dailyRewardStreak: profile.dailyRewardStreak,
      lastDailyRewardDate: profile.lastDailyRewardDate,
      completedMissionRewards: profile.completedMissionRewards,
      totalVictories: profile.totalVictories,
      bestMissionTime: profile.bestMissionTime,
      canClaimDaily,
      nextDailyReward: getDailyRewardForStreak(nextStreak),
    });
  } catch (err) {
    console.error('[Economy GET]', err);
    return res.status(500).json({ error: 'Failed to load economy profile' });
  }
});

// POST /api/economy/claim-mission — server-side validated reward claim (idempotent via transactionId)
economyRouter.post('/claim-mission', async (req, res) => {
  const parsed = claimMissionSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid mission claim payload', details: parsed.error.flatten() });
  }
  const d = parsed.data;

  try {
    // Prevent duplicate transaction claims
    const existing = await CoinTransactionModel.findOne({ transactionId: d.transactionId }).lean();
    if (existing) {
      const profile = await getOrCreateProfile(d.username);
      return res.json({
        ok: true,
        duplicate: true,
        coinBalance: profile.coinBalance,
        reward: { total: 0 },
      });
    }

    // Never grant completion reward unless the real APA target was disabled
    if (!d.won) {
      return res.json({
        ok: true,
        coinBalance: (await getOrCreateProfile(d.username)).coinBalance,
        reward: {
          base: 0,
          firstTime: 0,
          noDecoy: 0,
          accuracy: 0,
          notDisabled: 0,
          roadCoins: 0,
          total: 0,
        },
      });
    }

    const profile = await getOrCreateProfile(d.username);
    const base = SERVER_ECONOMY_CONFIG.baseMissionRewards[d.difficulty] ?? 100;
    const isFirstTime = !profile.completedMissionRewards.includes(d.missionId);
    const firstTime = isFirstTime ? SERVER_ECONOMY_CONFIG.bonuses.firstTimeMission : 0;
    const noDecoy = d.decoyHits === 0 ? SERVER_ECONOMY_CONFIG.bonuses.noDecoyHit : 0;
    const accuracy = d.civilianHits <= 1 && d.targetHits >= 1 ? SERVER_ECONOMY_CONFIG.bonuses.excellentAccuracy : 0;
    const notDisabled = d.remainingHpPct >= 70 ? SERVER_ECONOMY_CONFIG.bonuses.carNotDisabled : 0;
    const roadCoins =
      Math.min(SERVER_ECONOMY_CONFIG.bonuses.maxRoadCoinsPerRun, d.roadCoinsCollected) *
      SERVER_ECONOMY_CONFIG.bonuses.roadCoinValue;

    const total = base + firstTime + noDecoy + accuracy + notDisabled + roadCoins;
    const prevBalance = profile.coinBalance;

    const update: Record<string, unknown> = {
      $inc: {
        coinBalance: total,
        totalCoinsEarned: total,
        totalVictories: 1,
        runsCompleted: 1,
      },
    };
    if (isFirstTime) {
      update.$addToSet = { completedMissionRewards: d.missionId };
    }
    if (profile.bestMissionTime === null || d.timeSec < profile.bestMissionTime) {
      update.$set = { bestMissionTime: d.timeSec };
    }

    const updated = await ProfileModel.findOneAndUpdate({ username: d.username }, update, { new: true });
    if (!updated) {
      return res.status(500).json({ error: 'Failed to update profile' });
    }

    await CoinTransactionModel.create({
      transactionId: d.transactionId,
      username: d.username,
      type: 'mission_reward',
      amount: total,
      balanceAfter: updated.coinBalance,
      description: `Mission ${d.missionId} (${d.difficulty})`,
      metadata: { base, firstTime, noDecoy, accuracy, notDisabled, roadCoins },
    });

    return res.json({
      ok: true,
      previousBalance: prevBalance,
      coinBalance: updated.coinBalance,
      totalCoinsEarned: updated.totalCoinsEarned,
      reward: { base, firstTime, noDecoy, accuracy, notDisabled, roadCoins, total },
    });
  } catch (err) {
    console.error('[Economy claim-mission]', err);
    return res.status(500).json({ error: 'Failed to claim mission reward' });
  }
});

// POST /api/economy/claim-daily — one claim per UTC day, tracks consecutive streak
economyRouter.post('/claim-daily', async (req, res) => {
  const parsed = dailySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid username' });
  }
  const { username } = parsed.data;

  try {
    const today = getUtcDateKey();
    const yesterday = getUtcDateKey(new Date(Date.now() - 86400000));
    const profile = await getOrCreateProfile(username);

    if (profile.lastDailyRewardDate === today) {
      return res.status(409).json({
        ok: false,
        error: 'Daily reward already claimed today',
        coinBalance: profile.coinBalance,
        dailyRewardStreak: profile.dailyRewardStreak,
      });
    }

    const nextStreak =
      profile.lastDailyRewardDate === yesterday ? (profile.dailyRewardStreak % 7) + 1 : 1;
    const rewardAmount = getDailyRewardForStreak(nextStreak);
    const txId = `daily_${username}_${today}`;

    const updated = await ProfileModel.findOneAndUpdate(
      { username, lastDailyRewardDate: { $ne: today } },
      {
        $inc: { coinBalance: rewardAmount, totalCoinsEarned: rewardAmount },
        $set: { dailyRewardStreak: nextStreak, lastDailyRewardDate: today },
      },
      { new: true }
    );

    if (!updated) {
      return res.status(409).json({ ok: false, error: 'Already claimed today' });
    }

    await CoinTransactionModel.create({
      transactionId: txId,
      username,
      type: 'daily_reward',
      amount: rewardAmount,
      balanceAfter: updated.coinBalance,
      description: `Daily login reward (Day ${nextStreak})`,
      metadata: { streakDay: nextStreak, date: today },
    });

    return res.json({
      ok: true,
      amount: rewardAmount,
      streakDay: nextStreak,
      coinBalance: updated.coinBalance,
      lastDailyRewardDate: today,
    });
  } catch (err) {
    console.error('[Economy claim-daily]', err);
    return res.status(500).json({ error: 'Failed to claim daily reward' });
  }
});

// POST /api/economy/purchase-vehicle — atomic balance check & unlock
economyRouter.post('/purchase-vehicle', async (req, res) => {
  const parsed = purchaseSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid purchase request' });
  }
  const { username, transactionId, itemId } = parsed.data;
  const price = SERVER_ECONOMY_CONFIG.vehiclePrices[itemId];
  if (price === undefined) {
    return res.status(404).json({ error: 'Unknown vehicle ID' });
  }

  try {
    const existing = await CoinTransactionModel.findOne({ transactionId }).lean();
    if (existing) {
      const profile = await getOrCreateProfile(username);
      return res.json({ ok: true, duplicate: true, coinBalance: profile.coinBalance, unlockedVehicles: profile.unlockedVehicles });
    }

    await getOrCreateProfile(username);
    const updated = await ProfileModel.findOneAndUpdate(
      {
        username,
        coinBalance: { $gte: price },
        unlockedVehicles: { $ne: itemId },
      },
      {
        $inc: { coinBalance: -price, totalCoinsSpent: price },
        $addToSet: { unlockedVehicles: itemId },
      },
      { new: true }
    );

    if (!updated) {
      const current = await getOrCreateProfile(username);
      if (current.unlockedVehicles.includes(itemId)) {
        return res.status(409).json({ ok: false, error: 'Vehicle already unlocked' });
      }
      return res.status(402).json({ ok: false, error: 'Insufficient coins' });
    }

    await CoinTransactionModel.create({
      transactionId,
      username,
      type: 'vehicle_purchase',
      amount: -price,
      balanceAfter: updated.coinBalance,
      description: `Purchased vehicle: ${itemId}`,
      metadata: { itemId, price },
    });

    return res.json({
      ok: true,
      coinBalance: updated.coinBalance,
      totalCoinsSpent: updated.totalCoinsSpent,
      unlockedVehicles: updated.unlockedVehicles,
    });
  } catch (err) {
    console.error('[Economy purchase-vehicle]', err);
    return res.status(500).json({ error: 'Purchase failed' });
  }
});

// POST /api/economy/purchase-cosmetic — atomic balance check & unlock
economyRouter.post('/purchase-cosmetic', async (req, res) => {
  const parsed = purchaseSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid purchase request' });
  }
  const { username, transactionId, itemId } = parsed.data;
  const price = SERVER_ECONOMY_CONFIG.cosmeticPrices[itemId];
  if (price === undefined) {
    return res.status(404).json({ error: 'Unknown cosmetic ID' });
  }

  try {
    const existing = await CoinTransactionModel.findOne({ transactionId }).lean();
    if (existing) {
      const profile = await getOrCreateProfile(username);
      return res.json({
        ok: true,
        duplicate: true,
        coinBalance: profile.coinBalance,
        purchasedCosmetics: profile.purchasedCosmetics,
      });
    }

    await getOrCreateProfile(username);
    const updated = await ProfileModel.findOneAndUpdate(
      {
        username,
        coinBalance: { $gte: price },
        purchasedCosmetics: { $ne: itemId },
      },
      {
        $inc: { coinBalance: -price, totalCoinsSpent: price },
        $addToSet: { purchasedCosmetics: itemId },
      },
      { new: true }
    );

    if (!updated) {
      const current = await getOrCreateProfile(username);
      if (current.purchasedCosmetics.includes(itemId)) {
        return res.status(409).json({ ok: false, error: 'Cosmetic already owned' });
      }
      return res.status(402).json({ ok: false, error: 'Insufficient coins' });
    }

    await CoinTransactionModel.create({
      transactionId,
      username,
      type: 'cosmetic_purchase',
      amount: -price,
      balanceAfter: updated.coinBalance,
      description: `Purchased cosmetic: ${itemId}`,
      metadata: { itemId, price },
    });

    return res.json({
      ok: true,
      coinBalance: updated.coinBalance,
      totalCoinsSpent: updated.totalCoinsSpent,
      purchasedCosmetics: updated.purchasedCosmetics,
    });
  } catch (err) {
    console.error('[Economy purchase-cosmetic]', err);
    return res.status(500).json({ error: 'Purchase failed' });
  }
});

// GET /api/economy/:username/transactions — auditable transaction history
economyRouter.get('/:username/transactions', async (req, res) => {
  try {
    const username = req.params.username.trim().slice(0, 20);
    const items = await CoinTransactionModel.find({ username })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    return res.json({ transactions: items });
  } catch (err) {
    console.error('[Economy transactions]', err);
    return res.status(500).json({ error: 'Failed to load transaction history' });
  }
});
