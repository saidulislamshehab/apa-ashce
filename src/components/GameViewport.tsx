import { useCallback, useEffect, useRef, useState } from 'react';
import { SkipForward } from 'lucide-react';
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
  const { bn } = useLanguage();
  const [stage, setStage] = useState(0);
  const [count, setCount] = useState(4);
  const touch = touchDevice;
  const viewport = useRef<HTMLDivElement>(null);
  const mission = getMissionById(selectedMissionId);
  const drive = useCallback((input: Parameters<GameEngine['setTouchInput']>[0]) => {
    engine.current?.setTouchInput(input);
  }, []);
  const bindControlDeck = useCallback((deck: HTMLDivElement | null) => {
    engine.current?.setControlDeck(deck);
  }, []);

  useEffect(() => {
    const visualViewport = touch ? window.visualViewport : null;
    const syncHeight = () => {
      if (visualViewport) viewport.current?.style.setProperty('--visible-height', visualViewport.height + 'px');
    };
    syncHeight();
    visualViewport?.addEventListener('resize', syncHeight);
    let autoPausedByTab = false;
    const pauseForAway = () => {
      if (useGameStore.getState().screen === 'playing' && !autoPausedByTab) {
        autoPausedByTab = true;
        engine.current?.setPaused(true);
      }
    };
    const resumeFromAway = () => {
      if (autoPausedByTab && !document.hidden && useGameStore.getState().screen === 'playing') {
        autoPausedByTab = false;
        engine.current?.setPaused(false);
      }
    };
    const onVisibility = () => {
      if (document.hidden) pauseForAway();
      else resumeFromAway();
    };
    const gestures = (event: Event) => {
      if (event.cancelable && useGameStore.getState().screen === 'playing') event.preventDefault();
    };
    document.addEventListener('gesturestart', gestures, {passive: false});
    document.addEventListener('gesturechange', gestures, {passive: false});
    window.addEventListener('pagehide', pauseForAway);
    window.addEventListener('blur', pauseForAway);
    window.addEventListener('focus', resumeFromAway);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      visualViewport?.removeEventListener('resize', syncHeight);
      document.removeEventListener('gesturestart', gestures);
      document.removeEventListener('gesturechange', gestures);
      window.removeEventListener('pagehide', pauseForAway);
      window.removeEventListener('blur', pauseForAway);
      window.removeEventListener('focus', resumeFromAway);
      document.removeEventListener('visibilitychange', onVisibility);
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
    engine.current?.setPaused(screen !== 'playing');
  }, [screen, stage]);
  useEffect(() => engine.current?.updateSettings(settings), [settings]);
  return (
    <div
      className="viewport"
      data-touch={touch || undefined}
      ref={viewport}
    >
      <div className="scene" ref={container} />
      {screen === 'playing' &&
        (stage < 6 ? (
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
          <HudOverlay
            onPause={() => setScreen('paused')}
            onCycleCamera={() => {
              const next = engine.current?.cycleCameraView();
              if (next) useGameStore.getState().updateSettings({ cameraView: next });
            }}
            deckRef={touch ? bindControlDeck : undefined}
          >
            {touch && (
              <MobileControls
                mode={settings.steeringMode ?? (settings.tiltSteering ? 'tilt' : 'touch')}
                onTouch={drive}
                onHorn={() => engine.current?.triggerHorn()}
                onCalibrate={() => engine.current?.calibrateTilt() ?? false}
              />
            )}
          </HudOverlay>
        ))}
    </div>
  );
}
