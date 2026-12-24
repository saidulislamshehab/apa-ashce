import { useCallback, useEffect, useRef, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { MainMenuOverlay } from './components/MainMenuOverlay';
import { IntroOverlay } from './components/IntroOverlay';
import { MissionHudOverlay } from './components/MissionHudOverlay';
import { VictoryOverlay } from './components/VictoryOverlay';
import { EventBus, EVENTS } from './game/EventBus';
import { loadGameState, updateHighScore } from './utils/storage';
import { isMuted, playClick, playStart, toggleMuted, AudioManager } from './utils/audio';
import './App.css';

const MISSION_SCENES = new Set([
  'MISSION_1',
  'MISSION_2',
  'MISSION_3',
  'MISSION_4',
  'MISSION_5',
]);

export function App() {
  const [highScore, setHighScore] = useState(() => loadGameState().highScore || 0);
  const [muted, setMuted] = useState(() => isMuted());
  const [activeModal, setActiveModal] = useState(null);
  const [activeScene, setActiveScene] = useState('BOOT');
  const [introPhase, setIntroPhase] = useState('rural');
  const [missionState, setMissionState] = useState(null);
  const [paused, setPaused] = useState(false);
  const [showVictory, setShowVictory] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('scene')?.toUpperCase() === 'VICTORY';
  });

  // Track cumulative score, completed missions, and total gameplay time per run
  const runScoresRef = useRef({});
  const runStartTimeRef = useRef(null);
  const [runSummary, setRunSummary] = useState({
    totalScore: 0,
    completedMissions: 0,
    totalTimeSeconds: 0,
  });

  const resetRunTracking = useCallback(() => {
    runScoresRef.current = {};
    runStartTimeRef.current = Date.now();
    setRunSummary({ totalScore: 0, completedMissions: 0, totalTimeSeconds: 0 });
  }, []);

  useEffect(() => {
    const syncStorage = () => {
      setHighScore(loadGameState().highScore || 0);
    };
    const handleIntroPhase = (payload) => {
      if (payload?.phase) {
        setIntroPhase(payload.phase);
      }
    };
    const handleMissionState = (payload) => {
      setMissionState(payload);
      if (payload?.missionId && payload.status === 'won') {
        runScoresRef.current[payload.missionId] = payload.score || 0;
        const totalScore = Object.values(runScoresRef.current).reduce((sum, v) => sum + v, 0);
        const saved = updateHighScore(totalScore);
        setHighScore(saved.highScore);
      } else if (payload?.highScore !== undefined) {
        setHighScore(payload.highScore);
      }
    };
    const handleEndingComplete = () => {
      const totalScore = Object.values(runScoresRef.current).reduce((sum, v) => sum + v, 0);
      const completedCount = Object.keys(runScoresRef.current).length;
      const totalTimeSeconds = runStartTimeRef.current
        ? Math.round((Date.now() - runStartTimeRef.current) / 1000)
        : 0;
      const saved = updateHighScore(totalScore);
      setHighScore(saved.highScore);
      setRunSummary({
        totalScore: totalScore || saved.lastScore || 0,
        completedMissions: Math.max(completedCount, 5),
        totalTimeSeconds,
      });
      setShowVictory(true);
    };

    window.addEventListener('storage', syncStorage);
    EventBus.on(EVENTS.INTRO_PHASE, handleIntroPhase);
    EventBus.on(EVENTS.MISSION_STATE, handleMissionState);
    EventBus.on(EVENTS.ENDING_COMPLETE, handleEndingComplete);
    return () => {
      window.removeEventListener('storage', syncStorage);
      EventBus.off(EVENTS.INTRO_PHASE, handleIntroPhase);
      EventBus.off(EVENTS.MISSION_STATE, handleMissionState);
      EventBus.off(EVENTS.ENDING_COMPLETE, handleEndingComplete);
    };
  }, []);

  const handleReady = useCallback((payload) => {
    setActiveScene(payload.scene);
    setHighScore(loadGameState().highScore || 0);
  }, []);

  const handleSceneChange = useCallback((payload) => {
    setActiveScene(payload.to);
    setPaused(false);
    // Scene-based audio transitions (single music track guaranteed)
    if (payload.to === 'MENU') {
      AudioManager.playMusic('menu');
      AudioManager.playAmbient('rural');
      setHighScore(loadGameState().highScore || 0);
      setMissionState(null);
      setShowVictory(false);
    } else if (payload.to === 'INTRO') {
      AudioManager.playMusic('suspense');
      AudioManager.playAmbient('rural');
      setIntroPhase('rural');
      setActiveModal(null);
      setShowVictory(false);
    } else if (payload.to === 'MISSION_5') {
      AudioManager.playMusic('suspense');
      AudioManager.stopAmbient();
    } else if (payload.to === 'ENDING') {
      AudioManager.stopMusic();
      AudioManager.stopAmbient();
    } else if (
      payload.to === 'MISSION_1' ||
      payload.to === 'MISSION_2' ||
      payload.to === 'MISSION_3' ||
      payload.to === 'MISSION_4'
    ) {
      AudioManager.playMusic('menu');
      AudioManager.playAmbient('rural');
    }
    if (payload.to === 'MISSION_1' && !runStartTimeRef.current) {
      runStartTimeRef.current = Date.now();
    }
  }, []);

  const handleStart = useCallback(() => {
    playStart();
    setActiveModal(null);
    setShowVictory(false);
    EventBus.emit(EVENTS.PLAY_CLICKED);
  }, []);

  const handleOpenHelp = useCallback(() => {
    playClick();
    setActiveModal('help');
  }, []);

  const handleCloseModal = useCallback(() => {
    playClick();
    setActiveModal(null);
  }, []);

  const handleToggleSound = useCallback(() => {
    const nextMuted = toggleMuted();
    setMuted(nextMuted);
    EventBus.emit(EVENTS.SOUND_TOGGLED, { muted: nextMuted });
  }, []);

  const handleSkipIntro = useCallback(() => {
    playClick();
    EventBus.emit(EVENTS.INTRO_SKIP);
  }, []);

  const handleReplayIntro = useCallback(() => {
    playClick();
    setIntroPhase('rural');
    EventBus.emit(EVENTS.INTRO_REPLAY);
  }, []);

  const handleReturnMenu = useCallback(() => {
    playClick();
    setActiveModal(null);
    setShowVictory(false);
    EventBus.emit(EVENTS.RETURN_TO_MENU);
  }, []);

  const handleStartMission = useCallback(() => {
    playStart();
    resetRunTracking();
    setShowVictory(false);
    EventBus.emit(EVENTS.START_MISSION_1);
  }, [resetRunTracking]);

  const handleRetryMission = useCallback(() => {
    playStart();
    setPaused(false);
    EventBus.emit(EVENTS.GAME_RESUME);
    EventBus.emit(EVENTS.MISSION_RETRY);
  }, []);

  const handleTogglePause = useCallback(() => {
    playClick();
    setPaused((prev) => {
      const next = !prev;
      EventBus.emit(next ? EVENTS.GAME_PAUSE : EVENTS.GAME_RESUME);
      return next;
    });
  }, []);

  const handleContinueFromWin = useCallback(() => {
    playStart();
    if (activeScene === 'MISSION_1') {
      EventBus.emit(EVENTS.START_MISSION_2);
    } else if (activeScene === 'MISSION_2') {
      EventBus.emit(EVENTS.START_MISSION_3);
    } else if (activeScene === 'MISSION_3') {
      EventBus.emit(EVENTS.START_MISSION_4);
    } else if (activeScene === 'MISSION_4') {
      EventBus.emit(EVENTS.START_MISSION_5);
    } else {
      EventBus.emit(EVENTS.RETURN_TO_MENU);
    }
  }, [activeScene]);

  const handleReplayGame = useCallback(() => {
    playStart();
    resetRunTracking();
    setShowVictory(false);
    EventBus.emit(EVENTS.RETURN_TO_MENU);
    window.setTimeout(() => EventBus.emit(EVENTS.PLAY_CLICKED), 120);
  }, [resetRunTracking]);

  return (
    <main className="app-shell">
      <div className="game-stage">
        <GameCanvas onReady={handleReady} onSceneChange={handleSceneChange} />

        {!showVictory && (activeScene === 'BOOT' || activeScene === 'MENU') && (
          <MainMenuOverlay
            highScore={highScore}
            muted={muted}
            activeModal={activeModal}
            onStart={handleStart}
            onOpenHelp={handleOpenHelp}
            onCloseModal={handleCloseModal}
            onToggleSound={handleToggleSound}
          />
        )}

        {!showVictory && activeScene === 'INTRO' && (
          <IntroOverlay
            phase={introPhase}
            muted={muted}
            onSkip={handleSkipIntro}
            onToggleSound={handleToggleSound}
            onReplay={handleReplayIntro}
            onReturnMenu={handleReturnMenu}
            onStartMission={handleStartMission}
          />
        )}

        {!showVictory && MISSION_SCENES.has(activeScene) && (
          <MissionHudOverlay
            missionState={missionState}
            highScore={highScore}
            muted={muted}
            paused={paused}
            onToggleSound={handleToggleSound}
            onTogglePause={handleTogglePause}
            onRetry={handleRetryMission}
            onContinue={handleContinueFromWin}
            onReturnMenu={handleReturnMenu}
          />
        )}

        {showVictory && (
          <VictoryOverlay
            totalScore={runSummary.totalScore || highScore}
            highScore={highScore}
            completedMissions={runSummary.completedMissions || 5}
            totalTimeSeconds={runSummary.totalTimeSeconds}
            onReplay={handleReplayGame}
            onReturnMenu={handleReturnMenu}
          />
        )}
      </div>
    </main>
  );
}

export default App;
