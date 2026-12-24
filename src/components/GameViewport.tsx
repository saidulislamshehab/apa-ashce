import { useCallback, useEffect, useRef, useState } from 'react';
import { SkipForward, RotateCw } from 'lucide-react';
import type { GameEngine } from '../game/engine/GameEngine';
import { getMissionById } from '../data/missions';
import { useGameStore, useHud } from '../store/useGameStore';
import { touchDevice } from '../game/engine/GraphicsConfig';
import { HudOverlay } from './HudOverlay';
import { MobileControls } from './MobileControls';
import { checkWebGL } from './Renderer';
import { useLanguage } from './UI';

const statuses = [
  'Loading driving engine',
  'Starting WebGL',
  'Loading physics',
  'Building roads and signs',
  'Preparing traffic',
  'Rendering first frame',
];
const bengali = [
  'গেম লোড হচ্ছে',
  'ওয়েবজিএল চালু হচ্ছে',
  'ফিজিক্স লোড হচ্ছে',
  'রাস্তা তৈরি হচ্ছে',
  'গাড়ি তৈরি হচ্ছে',
  'দৃশ্য তৈরি হচ্ছে',
];

export function GameViewport({ fail }: { fail: (reason: unknown) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const engine = useRef<GameEngine | null>(null);
  const { screen, settings, selectedMissionId, setScreen } = useGameStore();
  const { bn, t } = useLanguage();
  const [stage, setStage] = useState(0);
  const [count, setCount] = useState(4);
  const touch = touchDevice;
  const [portrait, setPortrait] = useState(() => touch && innerHeight > innerWidth);
  const mission = getMissionById(selectedMissionId);
  const drive = useCallback((input: Parameters<GameEngine['setTouchInput']>[0]) => {
    engine.current?.setTouchInput(input);
  }, []);

  useEffect(() => {
    const rotate = () => setPortrait(touch && innerHeight > innerWidth);
    const resize = new ResizeObserver(rotate);
    if (container.current) resize.observe(container.current);
    const hide = (event: Event) => {
      if ((document.hidden || event.type === 'pagehide') && useGameStore.getState().screen === 'playing') setScreen('paused');
    };
    window.addEventListener('resize', rotate);
    const gestures = (event: Event) => {
      if (event.cancelable && useGameStore.getState().screen === 'playing') event.preventDefault();
    };
    document.addEventListener('gesturestart', gestures, {passive: false});
    document.addEventListener('gesturechange', gestures, {passive: false});
    window.addEventListener('pagehide', hide);
    window.visualViewport?.addEventListener('resize', rotate);
    document.addEventListener('visibilitychange', hide);
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', rotate);
      document.removeEventListener('gesturestart', gestures);
      document.removeEventListener('gesturechange', gestures);
      window.removeEventListener('pagehide', hide);
      window.visualViewport?.removeEventListener('resize', rotate);
      document.removeEventListener('visibilitychange', hide);
    };
  }, [setScreen, touch]);
  useEffect(() => {
    let active = true;
    useHud.setState({ snapshot: null });
    const timeout = setTimeout(() => {
      if (active && !document.hidden) fail(Error('Loading timed out'));
    }, 30000);
    async function start() {
      await Promise.resolve();
      if (!active) return;
      checkWebGL();
      const { GameEngine } = await import('../game/engine/GameEngine');
      if (!active || !container.current) return;
      setStage(1);
      const s = useGameStore.getState();
      const game = new GameEngine(
        container.current,
        {
          mission,
          mode: s.activeMode,
          difficulty: s.selectedDifficulty,
          vehicleId: s.selectedVehicleId,
          seed: s.activeSeed,
          settings: s.settings,
          winStreak: s.winStreak,
          ghostPlayback: s.ghosts[mission.id],
        },
        {
          onStage: (n) => {
            if (active) setStage(n);
          },
          onFailure: fail,
          onCountdown: (n) => {
            if (n === 3) s.markWatched(mission.id);
            setCount(n);
          },
          onHudUpdate: (snapshot) => useHud.setState({ snapshot }),
          onMissionComplete: s.recordResult,
          onPauseToggle: () => {
            if (useGameStore.getState().screen === 'playing') setScreen('paused');
          },
          onTeaStallDiscovered: s.registerTeaStallDiscovery,
          onShortcutDiscovered: s.registerShortcutDiscovery,
        },
      );
      engine.current = game;
      if (mission.id === 'mission_01' || (s.settings.skipIntros && s.watched.includes(mission.id)))
        game.skipIntro(s.cinematicCountdown);
      await game.init();
      clearTimeout(timeout);
    }
    start().catch((e) => {
      if (active) fail(e);
    });
    return () => {
      active = false;
      clearTimeout(timeout);
      engine.current?.dispose();
      engine.current = null;
    };
  }, [fail]);
  useEffect(() => {
    engine.current?.setPaused(portrait || screen !== 'playing');
  }, [screen, portrait, stage]);
  useEffect(() => engine.current?.updateSettings(settings), [settings]);
  return (
    <div className="viewport" data-touch={touch || undefined}>
      <div className="scene" ref={container} />
      {screen === 'playing' &&
        (portrait ? (
          <div className="overlay">
            <section className="compact">
              <RotateCw />
              <h2>খেলার জন্য আপনার ফোনটি আড়াআড়ি করুন।</h2>
              <p>{bn ? 'খেলা আপাতত বন্ধ আছে।' : 'Your chase is paused until you rotate your device.'}</p>
              <button className="btn" onClick={() => setScreen('menu')}>
                {t.mainMenu}
              </button>
            </section>
          </div>
        ) : stage < 6 ? (
          <div role="status" className="loading">
            <h2>{bn ? mission.titleBn : mission.titleEn}</h2>
            <progress value={stage} max="6" />
            <span>
              {(bn ? bengali : statuses)[stage]} · {stage}/6
            </span>
          </div>
        ) : count > 0 ? (
          <div className={'intro ' + (count < 4 ? 'closing' : '')}>
            {count === 4 ? (
              <>
                <button className="btn" onClick={() => engine.current?.skipIntro()}>
                  {bn ? 'স্কিপ' : 'Skip intro'}
                  <SkipForward />
                </button>
                <section>
                  <small>{bn ? mission.locationBn : mission.locationEn}</small>
                  <h2>{bn ? mission.titleBn : mission.titleEn}</h2>
                </section>
                <p>{bn ? mission.objectiveBn : mission.objectiveEn}</p>
              </>
            ) : (
              <strong key={count}>{count}</strong>
            )}
          </div>
        ) : (
          <>
            <HudOverlay onPause={() => setScreen('paused')} />
            {touch && <MobileControls
              onTouch={drive}
              onHorn={() => engine.current?.triggerHorn()}
            />}
          </>
        ))}
    </div>
  );
}
