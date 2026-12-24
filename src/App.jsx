import { useCallback, useEffect, useRef, useState } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { MainMenuOverlay } from './components/MainMenuOverlay';
import { IntroOverlay } from './components/IntroOverlay';
import { MissionHudOverlay } from './components/MissionHudOverlay';
import { VictoryOverlay } from './components/VictoryOverlay';
import { EventBus, EVENTS } from './game/EventBus';
import { MISSION_1_CONFIG } from './game/missions/mission1Config';
import { MISSION_2_CONFIG } from './game/missions/mission2Config';
import { MISSION_3_CONFIG } from './game/missions/mission3Config';
import { MISSION_4_CONFIG } from './game/missions/mission4Config';
import { MISSION_5_CONFIG } from './game/missions/mission5Config';
import { loadGameState, updateHighScore } from './utils/storage';
import { isMuted, playClick, playCountdownTick, playStart, toggleMuted, AudioManager } from './utils/audio';
import './App.css';

const MISSION_SCENES = new Set([
  'MISSION_1',
  'MISSION_2',
  'MISSION_3',
  'MISSION_4',
  'MISSION_5',
]);

const MISSION_META_BY_SCENE = {
  MISSION_1: MISSION_1_CONFIG,
  MISSION_2: MISSION_2_CONFIG,
  MISSION_3: MISSION_3_CONFIG,
  MISSION_4: MISSION_4_CONFIG,
  MISSION_5: MISSION_5_CONFIG,
};

export function App() {
  const [highScore, setHighScore] = useState(() => {
    const raw = loadGameState().highScore || 0;
    return raw > 500 ? 0 : raw;
  });
  const [muted, setMuted] = useState(() => isMuted());
  const [activeModal, setActiveModal] = useState(null);
  const [activeScene, setActiveScene] = useState('BOOT');
  const [introPhase, setIntroPhase] = useState('rural');
  const [missionState, setMissionState] = useState(null);
  const [paused, setPaused] = useState(false);

  // GDD Sec 2.3 common mission sequence: 'intro' -> 'countdown' -> 'playing'
  const [missionFlowPhase, setMissionFlowPhase] = useState('playing');
  const [countdownValue, setCountdownValue] = useState(null);
  const countdownTimersRef = useRef([]);

  const [showVictory, setShowVictory] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('scene')?.toUpperCase() === 'VICTORY';
  });

  // Track committed scores per mission ID (GDD Sec 10.3: max 500, no double counting)
  const runScoresRef = useRef({});
  const retriesRef = useRef({});
  const [runSummary, setRunSummary] = useState({
    totalScore: 0,
    completedMissions: 0,
    missionScores: {},
  });

  const clearCountdownTimers = useCallback(() => {
    countdownTimersRef.current.forEach((id) => window.clearTimeout(id));
    countdownTimersRef.current = [];
    setCountdownValue(null);
  }, []);

  const resetRunTracking = useCallback(() => {
    runScoresRef.current = {};
    retriesRef.current = {};
    setRunSummary({ totalScore: 0, completedMissions: 0, missionScores: {} });
  }, []);

  useEffect(() => {
    const syncStorage = () => {
      const raw = loadGameState().highScore || 0;
      setHighScore(raw > 500 ? 0 : raw);
    };
    const handleIntroPhase = (payload) => {
      if (payload?.phase) {
        setIntroPhase(payload.phase);
      }
    };
    const handleMissionState = (payload) => {
      setMissionState(payload);
      if (payload?.missionId && payload.status === 'won') {
        // Commit each mission score once per run
        if (runScoresRef.current[payload.missionId] === undefined) {
          runScoresRef.current[payload.missionId] = Math.min(100, payload.score || 0);
        }
        const total = Object.values(runScoresRef.current).reduce((sum, v) => sum + v, 0);
        setHighScore((prev) => Math.max(prev, Math.min(500, total)));
      }
    };
    const handleEndingComplete = () => {
      const scores = { ...runScoresRef.current };
      const totalScore = Math.min(
        500,
        Object.values(scores).reduce((sum, v) => sum + v, 0)
      );
      const completedCount = Object.keys(scores).length;
      if (totalScore > 0) {
        const saved = updateHighScore(totalScore);
        setHighScore(Math.min(500, Math.max(saved.highScore, totalScore)));
      }
      setRunSummary({
        totalScore,
        completedMissions: Math.max(completedCount, 5),
        missionScores: scores,
      });
      setShowVictory(true);
    };

    window.addEventListener('storage', syncStorage);
    EventBus.on(EVENTS.INTRO_PHASE, handleIntroPhase);
    EventBus.on(EVENTS.MISSION_STATE, handleMissionState);
    EventBus.on(EVENTS.ENDING_COMPLETE, handleEndingComplete);
    return () => {
      clearCountdownTimers();
      window.removeEventListener('storage', syncStorage);
      EventBus.off(EVENTS.INTRO_PHASE, handleIntroPhase);
      EventBus.off(EVENTS.MISSION_STATE, handleMissionState);
      EventBus.off(EVENTS.ENDING_COMPLETE, handleEndingComplete);
    };
  }, [clearCountdownTimers]);

  const handleReady = useCallback(
    (payload) => {
      setActiveScene(payload.scene);
      if (MISSION_SCENES.has(payload.scene)) {
        // Pause newly started mission and display GDD Intro Card first
        clearCountdownTimers();
        setMissionFlowPhase('intro');
        window.setTimeout(() => EventBus.emit(EVENTS.GAME_PAUSE), 40);
      }
    },
    [clearCountdownTimers]
  );

  const handleSceneChange = useCallback(
    (payload) => {
      setActiveScene(payload.to);
      setPaused(false);
      clearCountdownTimers();

      if (payload.to === 'MENU') {
        AudioManager.playMusic('menu');
        AudioManager.playAmbient('rural');
        const raw = loadGameState().highScore || 0;
        setHighScore(raw > 500 ? 0 : raw);
        setMissionState(null);
        setShowVictory(false);
        setMissionFlowPhase('playing');
      } else if (payload.to === 'INTRO') {
        AudioManager.playMusic('suspense');
        AudioManager.playAmbient('rural');
        setIntroPhase('rural');
        setActiveModal(null);
        setShowVictory(false);
      } else if (payload.to === 'MISSION_5') {
        AudioManager.playMusic('suspense');
        AudioManager.stopAmbient();
        setMissionFlowPhase('intro');
      } else if (payload.to === 'ENDING') {
        AudioManager.stopMusic();
        AudioManager.stopAmbient();
        setMissionFlowPhase('playing');
      } else if (MISSION_SCENES.has(payload.to)) {
        AudioManager.playMusic('menu');
        AudioManager.playAmbient('rural');
        setMissionFlowPhase('intro');
      }
    },
    [clearCountdownTimers]
  );

  const handleStartMissionPlay = useCallback(() => {
    playClick();
    clearCountdownTimers();
    setMissionFlowPhase('countdown');

    const steps = ['৩', '২', '১', 'শুরু!'];
    steps.forEach((label, idx) => {
      const id = window.setTimeout(() => {
        setCountdownValue(label);
        if (idx < 3) {
          playCountdownTick(idx === 2);
        } else {
          playStart();
        }
      }, idx * 550);
      countdownTimersRef.current.push(id);
    });

    const doneId = window.setTimeout(() => {
      setCountdownValue(null);
      setMissionFlowPhase('playing');
      EventBus.emit(EVENTS.GAME_RESUME);
    }, steps.length * 550);
    countdownTimersRef.current.push(doneId);
  }, [clearCountdownTimers]);

  const handleStart = useCallback(() => {
    playStart();
    resetRunTracking();
    setActiveModal(null);
    setShowVictory(false);
    EventBus.emit(EVENTS.PLAY_CLICKED);
  }, [resetRunTracking]);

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

  const handleSkipEnding = useCallback(() => {
    playClick();
    EventBus.emit(EVENTS.ENDING_SKIP);
  }, []);

  const handleReplayIntro = useCallback(() => {
    playClick();
    setIntroPhase('rural');
    EventBus.emit(EVENTS.INTRO_REPLAY);
  }, []);

  const handleReturnMenu = useCallback(() => {
    playClick();
    clearCountdownTimers();
    setActiveModal(null);
    setShowVictory(false);
    EventBus.emit(EVENTS.GAME_RESUME);
    EventBus.emit(EVENTS.RETURN_TO_MENU);
  }, [clearCountdownTimers]);

  const handleStartMission = useCallback(() => {
    playStart();
    resetRunTracking();
    setShowVictory(false);
    EventBus.emit(EVENTS.START_MISSION_1);
  }, [resetRunTracking]);

  const handleRetryMission = useCallback(() => {
    playStart();
    setPaused(false);
    clearCountdownTimers();
    setMissionFlowPhase('playing');
    const id = MISSION_META_BY_SCENE[activeScene]?.id;
    if (id) {
      retriesRef.current[id] = (retriesRef.current[id] || 0) + 1;
    }
    EventBus.emit(EVENTS.GAME_RESUME);
    EventBus.emit(EVENTS.MISSION_RETRY);
  }, [activeScene, clearCountdownTimers]);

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

  const currentMeta = MISSION_META_BY_SCENE[activeScene] || null;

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
            introPhase={missionFlowPhase}
            countdownValue={countdownValue}
            missionMeta={currentMeta}
            retryCount={currentMeta ? retriesRef.current[currentMeta.id] || 0 : 0}
            onStartMissionPlay={handleStartMissionPlay}
            onToggleSound={handleToggleSound}
            onTogglePause={handleTogglePause}
            onRetry={handleRetryMission}
            onContinue={handleContinueFromWin}
            onReturnMenu={handleReturnMenu}
          />
        )}

        {!showVictory && activeScene === 'ENDING' && (
          <div style={{ position: 'absolute', top: 12, right: 14, zIndex: 20 }}>
            <button type="button" className="intro-chip-btn intro-skip-btn" onClick={handleSkipEnding}>
              স্কিপ »
            </button>
          </div>
        )}

        {showVictory && (
          <VictoryOverlay
            totalScore={runSummary.totalScore}
            highScore={highScore}
            completedMissions={runSummary.completedMissions || 5}
            missionScores={runSummary.missionScores}
            onReplay={handleReplayGame}
            onReturnMenu={handleReturnMenu}
          />
        )}
      </div>
    </main>
  );
}

export default App;
