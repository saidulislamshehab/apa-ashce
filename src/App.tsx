import { lazy, Suspense, useState, useEffect, useCallback } from 'react';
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

import { Recovery, RendererBoundary } from './components/Renderer';
import { lobbyMusic } from './game/systems/LobbyMusicManager';

const Intro = lazy(() => import('./components/IntroCutscene').then((m) => ({ default: m.IntroCutscene })));
export default function App() {
  const { screen, settings, runNonce, setScreen, restartGame } = useGameStore();
  const inGame = ['playing', 'paused', 'result'].includes(screen);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const fail = useCallback((reason: unknown) => {
    console.error('3D interrupted', reason);
    if (useGameStore.getState().screen !== 'result') setError(reason || Error());
  }, []);
  function back() {
    setLive(false);
    setScreen('menu');
    setError(null);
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
        setScreen('menu');
        setError(null);
        setLive(false);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [inGame, screen, setScreen]);
  return (
    <div className="app-root">
      <div className="art" aria-hidden="true" />
      <Analytics />
      {!error && (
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
