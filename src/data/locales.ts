import type { Language } from '../types/game';

export const LOCALES: Record<
  Language,
  {
    gameTitle: string;
    gameSubtitle: string;
    playCampaign: string;
    endlessMode: string;
    dailyChallenge: string;
    leaderboard: string;
    garage: string;
    achievements: string;
    settings: string;
    howToPlay: string;
    back: string;
    startChase: string;
    selectDifficulty: string;
    hard: string;
    extreme: string;
    nightmare: string;
    nightmareLocked: string;
    speed: string;
    durability: string;
    target: string;
    distance: string;
    nitro: string;
    fuel: string;
    time: string;
    score: string;
    checkpoint: string;
    pause: string;
    resume: string;
    restart: string;
    mainMenu: string;
    victory: string;
    defeat: string;
    wrongWay: string;
    shortcutHint: string;
    submitScore: string;
    share: string;
    usernamePlaceholder: string;
    daily: string;
    weekly: string;
    allTime: string;
    graphics: string;
    low: string;
    medium: string;
    high: string;
    musicVol: string;
    sfxVol: string;
    voiceVol: string;
    language: string;
    tiltSteering: string;
    showFps: string;
    muteAll: string;
    equipped: string;
    equip: string;
    locked: string;
    satireNote: string;
    watchIntro: string;
    skipIntro: string;
  }
> = {
  en: {
    gameTitle: 'APA ASHCE?',
    gameSubtitle: 'The Great Escape',
    playCampaign: 'Play Campaign',
    endlessMode: 'Endless Mode',
    dailyChallenge: 'Daily Challenge',
    leaderboard: 'Leaderboard',
    garage: 'Garage',
    achievements: 'Achievements',
    settings: 'Settings',
    howToPlay: 'How to Play',
    back: 'Back',
    startChase: 'Start Chase',
    selectDifficulty: 'Difficulty',
    hard: 'Hard',
    extreme: 'Extreme',
    nightmare: 'Nightmare',
    nightmareLocked: 'Complete Mission 10 to unlock',
    speed: 'KM/H',
    durability: 'CAR HP',
    target: 'APA CAR',
    distance: 'DIST',
    nitro: 'NITRO',
    fuel: 'FUEL',
    time: 'TIME',
    score: 'SCORE',
    checkpoint: 'CP',
    pause: 'Paused',
    resume: 'Resume',
    restart: 'Restart',
    mainMenu: 'Main Menu',
    victory: 'TARGET STOPPED!',
    defeat: 'GETAWAY ESCAPED',
    wrongWay: 'WRONG WAY! TURN BACK',
    shortcutHint: 'SHORTCUT AHEAD →',
    submitScore: 'Submit Score',
    share: 'Share Summary',
    usernamePlaceholder: 'Enter driver name...',
    daily: 'Daily',
    weekly: 'Weekly',
    allTime: 'All-Time',
    graphics: 'Graphics Quality',
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    musicVol: 'Music Volume',
    sfxVol: 'SFX Volume',
    voiceVol: 'Voice Volume',
    language: 'Language',
    tiltSteering: 'Mobile Tilt Steering',
    showFps: 'Show FPS Counter',
    muteAll: 'Mute All Audio',
    equipped: 'EQUIPPED',
    equip: 'EQUIP',
    locked: 'LOCKED',
    satireNote: 'Purely fictional satire for fun. Non-graphic arcade chase.',
    watchIntro: 'Watch Intro',
    skipIntro: 'Skip Intro',
  },
  bn: {
    gameTitle: 'আপা আসছে?',
    gameSubtitle: 'মহাপলায়ন',
    playCampaign: 'অভিযান শুরু করুন',
    endlessMode: 'অন্তহীন ধাওয়া',
    dailyChallenge: 'দৈনিক চ্যালেঞ্জ',
    leaderboard: 'সেরা খেলোয়াড়',
    garage: 'গ্যারেজ',
    achievements: 'অর্জনসমূহ',
    settings: 'সেটিংস',
    howToPlay: 'খেলার নিয়ম',
    back: 'ফিরে যান',
    startChase: 'ধাওয়া শুরু করুন',
    selectDifficulty: 'কঠিনতা',
    hard: 'কঠিন',
    extreme: 'অতি কঠিন',
    nightmare: 'দুঃস্বপ্ন',
    nightmareLocked: 'মিশন ১০ শেষ করে আনলক করুন',
    speed: 'কি.মি./ঘ.',
    durability: 'গাড়ির হেলথ',
    target: 'আপার গাড়ি',
    distance: 'দূরত্ব',
    nitro: 'নাইট্রো',
    fuel: 'জ্বালানি',
    time: 'সময়',
    score: 'স্কোর',
    checkpoint: 'চেকপয়েন্ট',
    pause: 'বিরতি',
    resume: 'চালিয়ে যান',
    restart: 'পুনরায় শুরু',
    mainMenu: 'মূল মেনু',
    victory: 'গাড়ি ধরা পড়েছে!',
    defeat: 'গাড়ি পালিয়ে গেছে',
    wrongWay: 'ভুল রাস্তা! ঘুরুন',
    shortcutHint: 'শর্টকাট সামনে →',
    submitScore: 'স্কোর পাঠান',
    share: 'শেয়ার করুন',
    usernamePlaceholder: 'আপনার নাম লিখুন...',
    daily: 'আজ',
    weekly: 'সপ্তাহ',
    allTime: 'সর্বকালীন',
    graphics: 'গ্রাফিক্স মান',
    low: 'কম',
    medium: 'মাঝারি',
    high: 'উচ্চ',
    musicVol: 'মিউজিক ভলিউম',
    sfxVol: 'সাউন্ড ইফেক্ট',
    voiceVol: 'ভয়েস ভলিউম',
    language: 'ভাষা',
    tiltSteering: 'টিল্ট স্টিয়ারিং (মোবাইল)',
    showFps: 'এফপিএস দেখান',
    muteAll: 'সব সাউন্ড বন্ধ',
    equipped: 'ব্যবহৃত',
    equip: 'বেছে নিন',
    locked: 'লক করা',
    satireNote: 'সম্পূর্ণ কাল্পনিক ও হাস্যরসাত্মক আর্কেড গেম।',
    watchIntro: 'সূচনা দেখুন',
    skipIntro: 'সূচনা বাদ দিন',
  },
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}
