import { lazy, Suspense, useState, useEffect, useCallback, useRef } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { useGameStore } from './store/useGameStore';
import { MenuBackdrop3D } from './components/MenuBackdrop3D';
import { MainMenu } from './components/MainMenu';
import { MissionSelect } from './components/MissionSelect';
import { GameViewport } from './components/GameViewport';
import { GarageModal } from './components/GarageModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { AchievementsModal } from './components/AchievementsModal';
import { SettingsModal } from './components/SettingsModal';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PauseModal } from './components/PauseModal';
import { ResultModal } from './components/ResultModal';
import { DailyRewardModal } from './components/DailyRewardModal';
import { ProfileModal } from './components/ProfileModal';
import { AboutPage, ContactPage, CreditsPage, PrivacyPage, TermsPage, NotFoundPage } from './components/StaticPages';
import { applyRouteSeo, navigatePath, normalizePath, resolveRoute, screenToPath } from './app/router';

import { Recovery, RendererBoundary } from './components/Renderer';
import { lobbyMusic } from './game/systems/LobbyMusicManager';

const Intro = lazy(() => import('./components/IntroCutscene').then((m) => ({ default: m.IntroCutscene })));
export default function App() {
  const { screen, settings, runNonce, dailyModalOpen, setScreen, setDailyModalOpen, setSelectedMission, restartGame } =
    useGameStore();
  const inGame = ['playing', 'paused', 'result'].includes(screen);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [staticView, setStaticView] = useState<'none' | 'about' | 'contact' | 'credits' | 'privacy' | 'terms' | 'not_found'>('none');
  const hydratedRoute = useRef(false);

  const fail = useCallback((reason: unknown) => {
    console.error('3D interrupted', reason);
    if (useGameStore.getState().screen !== 'result') setError(reason || Error());
  }, []);

  const applyUrlToState = useCallback(
    (pathname: string, replaceAlias = false) => {
      const normalized = normalizePath(pathname);
      if (replaceAlias && pathname !== normalized) {
        navigatePath(normalized, true);
      }
      const route = resolveRoute(normalized);
      applyRouteSeo(route);

      if (
        route.view === 'about' ||
        route.view === 'contact' ||
        route.view === 'credits' ||
        route.view === 'privacy' ||
        route.view === 'terms' ||
        route.view === 'not_found'
      ) {
        setStaticView(route.view);
        setDailyModalOpen(false);
        return;
      }

      setStaticView('none');
      if (route.view === 'daily_rewards') {
        setScreen('menu');
        setDailyModalOpen(true);
      } else if (route.view === 'shop') {
        setDailyModalOpen(false);
        setScreen('garage');
      } else if (normalized === '/mission1') {
        setDailyModalOpen(false);
        setSelectedMission('mission_01');
        setScreen('missions');
      } else if (normalized === '/endless') {
        setDailyModalOpen(false);
        setScreen('menu');
      } else {
        setDailyModalOpen(false);
        setScreen(route.view);
      }
    },
    [setDailyModalOpen, setScreen, setSelectedMission],
  );

  // Sync URL → Store once on initial page load (preserves route on refresh!)
  useEffect(() => {
    if (hydratedRoute.current) return;
    hydratedRoute.current = true;
    applyUrlToState(window.location.pathname, true);

    const onPopState = () => applyUrlToState(window.location.pathname, false);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applyUrlToState]);

  // Sync Store → URL whenever user navigates via UI buttons
  useEffect(() => {
    if (!hydratedRoute.current || staticView !== 'none') return;
    const targetPath = screenToPath(screen, dailyModalOpen);
    navigatePath(targetPath, false);
    applyRouteSeo(resolveRoute(targetPath));
  }, [screen, dailyModalOpen, staticView]);

  function back() {
    setLive(false);
    setStaticView('none');
    setDailyModalOpen(false);
    setScreen('menu');
    setError(null);
    navigatePath('/', false);
  }
  useEffect(() => {
    document.documentElement.lang = settings.language;
  }, [settings.language]);
  useEffect(() => {
    // Play dim lobby music across the intro and every menu/settings screen until active gameplay starts
    lobbyMusic.sync(screen !== 'playing', settings);
  }, [screen, settings]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented && !inGame && screen !== 'intro' && !e.repeat) {
        setStaticView('none');
        setDailyModalOpen(false);
        setScreen('menu');
        setError(null);
        setLive(false);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [inGame, screen, setScreen, setDailyModalOpen]);
  return (
    <div className="app-root">
      <div className="art" aria-hidden="true" />
      <Analytics />
      {!error && staticView === 'none' && (
        <RendererBoundary key={runNonce} fail={fail}>
          {screen === 'intro' ? (
            <Suspense
              fallback={
                <div className="loading" role="status">
                  {settings.language === 'bn' ? 'লোড হচ্ছে' : 'Loading intro…'}
                </div>
              }
            >
              <Intro fail={fail} />
            </Suspense>
          ) : inGame ? (
            <GameViewport key={runNonce} fail={fail} />
          ) : screen === 'menu' && live ? (
            <MenuBackdrop3D fail={fail} />
          ) : null}
        </RendererBoundary>
      )}
      {error ? (
        <Recovery
          error={error}
          retry={() => {
            setError(null);
            if (inGame) restartGame();
          }}
          back={back}
        />
      ) : staticView === 'about' ? (
        <AboutPage onHome={back} />
      ) : staticView === 'contact' ? (
        <ContactPage onHome={back} />
      ) : staticView === 'credits' ? (
        <CreditsPage onHome={back} />
      ) : staticView === 'privacy' ? (
        <PrivacyPage onHome={back} />
      ) : staticView === 'terms' ? (
        <TermsPage onHome={back} />
      ) : staticView === 'not_found' ? (
        <NotFoundPage onHome={back} />
      ) : (
        <>
          {screen === 'menu' && <MainMenu live={live} toggle={() => setLive(!live)} />}

          {screen === 'missions' && <MissionSelect />}
          {screen === 'garage' && <GarageModal />}
          {screen === 'leaderboard' && <LeaderboardModal />}
          {screen === 'achievements' && <AchievementsModal />}
          {screen === 'settings' && <SettingsModal />}
          {screen === 'howToPlay' && <HowToPlayModal />}
          {screen === 'paused' && <PauseModal />}
          {screen === 'result' && <ResultModal />}
          {screen === 'profile' && <ProfileModal />}
          <DailyRewardModal />
        </>
      )}
    </div>
  );
}
