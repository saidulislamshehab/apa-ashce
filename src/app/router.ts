import type { Screen } from '../types/game';

export type RouteView =
  | Screen
  | 'shop'
  | 'daily_rewards'
  | 'credits'
  | 'privacy'
  | 'not_found';

export interface RouteMeta {
  path: string;
  view: RouteView;
  title: string;
}

export const ROUTES: RouteMeta[] = [
  { path: '/', view: 'menu', title: 'মূল মেনু | আপা আসছে?' },
  { path: '/settings', view: 'settings', title: 'সেটিংস | আপা আসছে?' },
  { path: '/missions', view: 'missions', title: 'মিশনসমূহ | আপা আসছে?' },
  { path: '/mission1', view: 'missions', title: 'মিশন ১ | আপা আসছে?' },
  { path: '/endless', view: 'menu', title: 'অন্তহীন ধাওয়া | আপা আসছে?' },
  { path: '/garage', view: 'garage', title: 'গ্যারেজ | আপা আসছে?' },
  { path: '/shop', view: 'shop', title: 'কয়েন শপ | আপা আসছে?' },
  { path: '/leaderboard', view: 'leaderboard', title: 'সেরা খেলোয়াড় | আপা আসছে?' },
  { path: '/profile', view: 'profile', title: 'খেলোয়াড় প্রোফাইল | আপা আসছে?' },
  { path: '/daily-rewards', view: 'daily_rewards', title: 'দৈনিক পুরস্কার | আপা আসছে?' },
  { path: '/achievements', view: 'achievements', title: 'অর্জনসমূহ | আপা আসছে?' },
  { path: '/how-to-play', view: 'howToPlay', title: 'খেলার নিয়ম | আপা আসছে?' },
  { path: '/mission-results', view: 'result', title: 'মিশন ফলাফল | আপা আসছে?' },
  { path: '/credits', view: 'credits', title: 'ক্রেডিট | আপা আসছে?' },
  { path: '/privacy', view: 'privacy', title: 'গোপনীয়তা নীতি | আপা আসছে?' },
  { path: '/not-found', view: 'not_found', title: '৪০৪ — পাতা পাওয়া যায়নি | আপা আসছে?' },
];

export function normalizePath(rawPath: string): string {
  const clean = rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (clean === '/setting') return '/settings';
  return clean;
}

export function resolveRoute(pathname: string): RouteMeta {
  const normalized = normalizePath(pathname);
  const found = ROUTES.find((r) => r.path === normalized);
  if (found) return found;
  return { path: '/not-found', view: 'not_found', title: '৪০৪ — পাতা পাওয়া যায়নি | আপা আসছে?' };
}

export function screenToPath(screen: Screen, dailyModalOpen: boolean): string {
  if (dailyModalOpen) return '/daily-rewards';
  switch (screen) {
    case 'menu':
      return '/';
    case 'settings':
      return '/settings';
    case 'missions':
      return '/missions';
    case 'garage':
      return '/garage';
    case 'leaderboard':
      return '/leaderboard';
    case 'profile':
      return '/profile';
    case 'achievements':
      return '/achievements';
    case 'howToPlay':
      return '/how-to-play';
    case 'result':
      return '/mission-results';
    case 'intro':
    case 'playing':
    case 'paused':
      return window.location.pathname === '/endless' ? '/endless' : '/mission1';
    default:
      return '/';
  }
}

export function navigatePath(path: string, replace = false): void {
  const normalized = normalizePath(path);
  if (window.location.pathname === normalized) return;
  if (replace) {
    window.history.replaceState({ path: normalized }, '', normalized);
  } else {
    window.history.pushState({ path: normalized }, '', normalized);
  }
}
