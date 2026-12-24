import type { PowerUpDef } from '../types/game';

export const POWERUPS: PowerUpDef[] = [
  {
    type: 'nitro',
    nameEn: 'Nitro Boost',
    nameBn: 'নাইট্রো বুস্ট',
    color: '#06b6d4',
    durationSec: 3.0,
    descriptionEn: 'Refills +40 nitro and fires a short turbo burst.',
    descriptionBn: 'নাইট্রো বাড়ায় ও দ্রুত স্পিড দেয়।',
  },
  {
    type: 'repair',
    nameEn: 'Emergency Repair',
    nameBn: 'মেরামত কিট',
    color: '#22c55e',
    durationSec: 0,
    descriptionEn: 'Restores +32% durability on the move.',
    descriptionBn: 'তাৎক্ষণিক গাড়ির হেলথ ঠিক করে।',
  },
  {
    type: 'shield',
    nameEn: 'Temporary Shield',
    nameBn: 'সুরক্ষা শিল্ড',
    color: '#a855f7',
    durationSec: 6.5,
    descriptionEn: 'Blocks traffic damage & boosts ramming impact.',
    descriptionBn: 'সাময়িকভাবে ধাক্কার ক্ষতি আটকায়।',
  },
  {
    type: 'traction',
    nameEn: 'Super Traction',
    nameBn: 'সুপার গ্রিপ',
    color: '#f59e0b',
    durationSec: 8.0,
    descriptionEn: 'Ignores mud slip and sharpens drift control.',
    descriptionBn: 'কাদায় স্লিপ করে না, টার্ন হয় শার্প।',
  },
  {
    type: 'route_scanner',
    nameEn: 'Route Scanner',
    nameBn: 'রুট স্ক্যানার',
    color: '#3b82f6',
    durationSec: 10.0,
    descriptionEn: 'Highlights safe lanes, flyover branch, & shortcuts.',
    descriptionBn: 'সঠিক ফ্লাইওভার ও শর্টকাট দেখিয়ে দেয়।',
  },
  {
    type: 'decoy_detector',
    nameEn: 'Decoy Detector',
    nameBn: 'ভুয়া গাড়ি ডিটেক্টর',
    color: '#f43f5e',
    durationSec: 12.0,
    descriptionEn: 'Marks the real getaway vehicle and flags decoys.',
    descriptionBn: 'আসল গাড়ি লাল রিং দিয়ে চিহ্নিত করে।',
  },
];

export const POWERUP_MAP = Object.fromEntries(POWERUPS.map((p) => [p.type, p])) as Record<
  PowerUpDef['type'],
  PowerUpDef
>;
