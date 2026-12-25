import type { Screen } from '../types/game';

export const SITE_ORIGIN = 'https://apaashce.online';

export type RouteView =
  | Screen
  | 'shop'
  | 'daily_rewards'
  | 'about'
  | 'contact'
  | 'credits'
  | 'privacy'
  | 'terms'
  | 'not_found';

export interface RouteMeta {
  path: string;
  view: RouteView;
  title: string;
  description: string;
  indexable: boolean;
}

export const ROUTES: RouteMeta[] = [
  {
    path: '/',
    view: 'menu',
    title: 'APA ASHCHE? – Play a Free 3D Bangladeshi Car Chase Game',
    description:
      'Play APA ASHCHE?, a free 3D browser-based car chase game inspired by Bangladesh. Complete 10 missions, dodge traffic, unlock vehicles, collect gold coins, and race on mobile or desktop.',
    indexable: true,
  },
  {
    path: '/missions',
    view: 'missions',
    title: 'Missions | APA ASHCHE? – 3D Car Chase Game',
    description:
      'Explore 10 campaign missions across Dhaka highways, flyovers, and rural shortcuts. Choose Easy, Medium, or Hard difficulty and disable the real target car.',
    indexable: true,
  },
  {
    path: '/mission1',
    view: 'missions',
    title: 'Mission 1 – ডিসেম্বরের গুজব | APA ASHCHE?',
    description:
      'Start Mission 1 of APA ASHCHE? on the Dhaka Airport Highway. Spot the real target SUV among decoys, dodge traffic, and earn gold coins.',
    indexable: true,
  },
  {
    path: '/endless',
    view: 'menu',
    title: 'Endless Mode | APA ASHCHE? – 3D Bangladeshi Car Game',
    description:
      'Push your driving skills in Endless Mode. Dodge Bangladeshi buses, CNGs, rickshaws, and trucks while earning coins and climbing the leaderboard.',
    indexable: true,
  },
  {
    path: '/garage',
    view: 'garage',
    title: 'Vehicle Garage | APA ASHCHE?',
    description:
      'Browse and unlock vehicles in the APA ASHCHE? garage including sedans, microbuses, pickups, sports cars, CNGs, trucks, and more.',
    indexable: true,
  },
  {
    path: '/shop',
    view: 'shop',
    title: 'Coin Shop & Cosmetics | APA ASHCHE?',
    description:
      'Spend gold coins earned in missions on paint colors, underglow, custom rims, decals, horns, and nitro effects. Purely cosmetic, zero pay-to-win.',
    indexable: true,
  },
  {
    path: '/leaderboard',
    view: 'leaderboard',
    title: 'Global Leaderboard | APA ASHCHE?',
    description:
      'View top daily, weekly, and all-time scores on the APA ASHCHE? global leaderboard across missions, endless mode, and difficulty tiers.',
    indexable: true,
  },
  {
    path: '/achievements',
    view: 'achievements',
    title: 'Achievements | APA ASHCHE?',
    description:
      'Discover hidden easter eggs and unlock achievements in APA ASHCHE? by mastering precision driving, near misses, and secret shortcuts.',
    indexable: true,
  },
  {
    path: '/daily-rewards',
    view: 'daily_rewards',
    title: 'Daily Rewards | APA ASHCHE?',
    description:
      'Claim daily login gold coin rewards in APA ASHCHE? on a 7-day streak cycle to unlock new vehicles and cosmetics faster.',
    indexable: true,
  },
  {
    path: '/how-to-play',
    view: 'howToPlay',
    title: 'How to Play & Controls | APA ASHCHE?',
    description:
      'Learn APA ASHCHE? controls for desktop keyboard, mobile touch buttons, floating joystick, and gyroscope tilt steering, plus power-ups and mission rules.',
    indexable: true,
  },
  {
    path: '/about',
    view: 'about',
    title: 'About APA ASHCHE? | 3D Bangladeshi Browser Game',
    description:
      'Learn about APA ASHCHE?, a satirical 3D browser-based arcade car chase game built with React, Three.js, and Rapier3D.',
    indexable: true,
  },
  {
    path: '/contact',
    view: 'contact',
    title: 'Contact | APA ASHCHE?',
    description:
      'Feedback, bug reports, and contact information for the APA ASHCHE? browser game.',
    indexable: true,
  },
  {
    path: '/credits',
    view: 'credits',
    title: 'Credits | APA ASHCHE?',
    description: 'Technologies, audio credits, and acknowledgements for APA ASHCHE?.',
    indexable: true,
  },
  {
    path: '/privacy',
    view: 'privacy',
    title: 'Privacy Policy | APA ASHCHE?',
    description:
      'Privacy policy detailing local progress storage, gold coin economy data, and leaderboard submissions in APA ASHCHE?.',
    indexable: true,
  },
  {
    path: '/terms',
    view: 'terms',
    title: 'Terms & Conditions | APA ASHCHE?',
    description:
      'Terms of use and fair-play guidelines for APA ASHCHE?, a satirical fictional browser arcade game.',
    indexable: true,
  },
  {
    path: '/settings',
    view: 'settings',
    title: 'Settings | APA ASHCHE?',
    description: 'Configure graphics, audio, steering mode, and gyroscope sensitivity.',
    indexable: false,
  },
  {
    path: '/profile',
    view: 'profile',
    title: 'Player Profile | APA ASHCHE?',
    description: 'View your personal coin balance, transaction history, and mission stats.',
    indexable: false,
  },
  {
    path: '/mission-results',
    view: 'result',
    title: 'Mission Results | APA ASHCHE?',
    description: 'Mission score breakdown and gold coin rewards summary.',
    indexable: false,
  },
  {
    path: '/not-found',
    view: 'not_found',
    title: '404 – Page Not Found | APA ASHCHE?',
    description: 'The requested page could not be found.',
    indexable: false,
  },
];

export function normalizePath(rawPath: string): string {
  const clean = rawPath.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (clean === '/setting') return '/settings';
  return clean.toLowerCase();
}

export function resolveRoute(pathname: string): RouteMeta {
  const normalized = normalizePath(pathname);
  const found = ROUTES.find((r) => r.path === normalized);
  if (found) return found;
  return ROUTES[ROUTES.length - 1];
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyRouteSeo(route: RouteMeta): void {
  document.title = route.title;
  const canonicalUrl = `${SITE_ORIGIN}${route.path}`;

  setMetaTag('name', 'description', route.description);
  setMetaTag('name', 'robots', route.indexable ? 'index,follow' : 'noindex,follow');
  setMetaTag('property', 'og:title', route.title);
  setMetaTag('property', 'og:description', route.description);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('name', 'twitter:title', route.title);
  setMetaTag('name', 'twitter:description', route.description);

  let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', canonicalUrl);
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
