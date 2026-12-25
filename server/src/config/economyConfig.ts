export const SERVER_ECONOMY_CONFIG = {
  baseMissionRewards: {
    hard: 100,
    extreme: 200,
    nightmare: 350,
  } as Record<string, number>,

  bonuses: {
    firstTimeMission: 100,
    noDecoyHit: 50,
    excellentAccuracy: 30,
    carNotDisabled: 25,
    roadCoinValue: 5,
    maxRoadCoinsPerRun: 50, // Anti-cheat cap (max 250 pending coins from road)
  },

  dailyRewards: [50, 75, 100, 125, 150, 200, 350] as const,

  vehiclePrices: {
    old_sedan: 0,
    sports_car: 500,
    microbus: 800,
    mini_pickup: 1200,
    patrol_car: 1500,
    local_truck: 2000,
    cng: 2500,
    rickshaw: 3500,
  } as Record<string, number>,

  cosmeticPrices: {
    paint_emerald: 150,
    paint_gold: 400,
    underglow_emerald: 220,
    underglow_amber: 220,
    rims_chrome: 260,
    decal_bengal: 300,
    horn_air: 180,
    nitro_gold: 350,
    trail_spark: 450,
  } as Record<string, number>,
};

export function getDailyRewardForStreak(streakDay: number): number {
  const idx = (Math.max(1, streakDay) - 1) % SERVER_ECONOMY_CONFIG.dailyRewards.length;
  return SERVER_ECONOMY_CONFIG.dailyRewards[idx];
}

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
