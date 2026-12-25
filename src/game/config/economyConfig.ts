import type { Difficulty, VehicleId } from '../../types/game';

export const ECONOMY_CONFIG = {
  /** Base coin reward on disabling the real APA target car */
  baseMissionRewards: {
    hard: 100,      // Easy (সহজ)
    extreme: 200,   // Medium (মোটামুটি)
    nightmare: 350, // Hard (কঠিন)
  } as Record<Difficulty, number>,

  /** Bonus rewards (validated on backend & deduplicated) */
  bonuses: {
    firstTimeMission: 100,
    noDecoyHit: 50,
    excellentAccuracy: 30,
    carNotDisabled: 25,
    roadCoinValue: 5,
  },

  /** 7-day daily login reward cycle (repeats after Day 7) */
  dailyRewards: [50, 75, 100, 125, 150, 200, 350] as const,

  /** Configurable vehicle shop prices (coins) */
  vehiclePrices: {
    old_sedan: 0,      // Starter Sedan (Free)
    sports_car: 500,   // Sports Car
    microbus: 800,     // Modified Sedan / Microbus
    mini_pickup: 1200, // Mini Pickup
    patrol_car: 1500,  // Patrol / Interceptor
    local_truck: 2000, // Monster / Local Truck
    cng: 2500,         // CNG Legend
    rickshaw: 3500,    // Special / Turbo Rickshaw
  } as Record<VehicleId, number>,
} as const;

export type CosmeticCategory = 'paint' | 'underglow' | 'rims' | 'decal' | 'horn' | 'nitro' | 'trail';

export interface CosmeticItemDef {
  id: string;
  category: CosmeticCategory;
  nameEn: string;
  nameBn: string;
  price: number;
  previewColor: string;
  descriptionEn: string;
  descriptionBn: string;
}

export const COSMETIC_ITEMS: CosmeticItemDef[] = [
  {
    id: 'paint_emerald',
    category: 'paint',
    nameEn: 'Dhaka Emerald',
    nameBn: 'ঢাকা এমারেল্ড',
    price: 150,
    previewColor: '#10b981',
    descriptionEn: 'Deep glossy emerald metallic coat.',
    descriptionBn: 'উজ্জ্বল সবুজ মেটালিক রঙ।',
  },
  {
    id: 'paint_gold',
    category: 'paint',
    nameEn: 'Royal Gold',
    nameBn: 'রয়্যাল গোল্ড',
    price: 400,
    previewColor: '#f59e0b',
    descriptionEn: 'Championship gold body finish.',
    descriptionBn: 'চ্যাম্পিয়ন সোনালি রঙ।',
  },
  {
    id: 'underglow_emerald',
    category: 'underglow',
    nameEn: 'Emerald Underglow',
    nameBn: 'সবুজ আন্ডারগ্লো',
    price: 220,
    previewColor: '#34d399',
    descriptionEn: 'Subtle neon green chassis glow.',
    descriptionBn: 'গাড়ির নিচে সবুজ আলো।',
  },
  {
    id: 'underglow_amber',
    category: 'underglow',
    nameEn: 'Amber Underglow',
    nameBn: 'অ্যাম্বার আন্ডারগ্লো',
    price: 220,
    previewColor: '#fbbf24',
    descriptionEn: 'Warm golden street underglow.',
    descriptionBn: 'গাড়ির নিচে সোনালি আলো।',
  },
  {
    id: 'rims_chrome',
    category: 'rims',
    nameEn: 'Chrome Turbine Rims',
    nameBn: 'ক্রোম টারবাইন রিমস',
    price: 260,
    previewColor: '#e5e7eb',
    descriptionEn: 'Custom brushed steel alloy rims.',
    descriptionBn: 'কাস্টম স্টাইলিশ অ্যালয় রিম।',
  },
  {
    id: 'decal_bengal',
    category: 'decal',
    nameEn: 'Bengal Tiger Stripes',
    nameBn: 'বেঙ্গল টাইগার স্ট্রাইপ',
    price: 300,
    previewColor: '#ef4444',
    descriptionEn: 'Bold racing stripes across the hood.',
    descriptionBn: 'হুডে রেসিং স্ট্রাইপ ডিকাল।',
  },
  {
    id: 'horn_air',
    category: 'horn',
    nameEn: 'Highway Air Horn',
    nameBn: 'হাইওয়ে এয়ার হর্ন',
    price: 180,
    previewColor: '#f97316',
    descriptionEn: 'Classic loud Bangladeshi highway horn.',
    descriptionBn: 'ক্লাসিক হাইওয়ে এয়ার হর্ন সাউন্ড।',
  },
  {
    id: 'nitro_gold',
    category: 'nitro',
    nameEn: 'Golden Flame Nitro',
    nameBn: 'গোল্ডেন নাইট্রো ফ্লেম',
    price: 350,
    previewColor: '#facc15',
    descriptionEn: 'Cosmetic golden nitro exhaust burst.',
    descriptionBn: 'সোনালি রঙের নাইট্রো ফ্লেম ইফেক্ট।',
  },
  {
    id: 'trail_spark',
    category: 'trail',
    nameEn: 'Gold Spark Trail',
    nameBn: 'গোল্ড স্পার্ক ট্রেইল',
    price: 450,
    previewColor: '#fde047',
    descriptionEn: 'Cosmetic tire spark trail while boosting.',
    descriptionBn: 'নাইট্রোতে সোনালি স্পার্ক ট্রেইল।',
  },
];

export const COSMETIC_MAP = Object.fromEntries(COSMETIC_ITEMS.map((c) => [c.id, c])) as Record<
  string,
  CosmeticItemDef
>;

export function getDailyRewardForStreak(streakDay: number): number {
  const idx = ((Math.max(1, streakDay) - 1) % ECONOMY_CONFIG.dailyRewards.length);
  return ECONOMY_CONFIG.dailyRewards[idx];
}

export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}
