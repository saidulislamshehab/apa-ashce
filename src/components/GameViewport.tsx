import { useEffect, useRef } from 'react';
import { GameEngine } from '../game/engine/GameEngine';
import { getMissionById } from '../data/missions';
import { useGameStore } from '../store/useGameStore';
import { HudOverlay } from './HudOverlay';
import { MobileControls } from './MobileControls';

export function GameViewport() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const {
    screen,
    selectedMissionId,
    selectedDifficulty,
    selectedVehicleId,
    activeMode,
    activeSeed,
    runNonce,
    settings,
    winStreak,
    ghosts,
    setScreen,
    setHud,
    recordResult,
    registerTeaStallDiscovery,
    registerShortcutDiscovery,
  } = useGameStore();

  useEffect(() => {
    if (!containerRef.current) return;
    const mission = getMissionById(selectedMissionId);
    const engine = new GameEngine(
      containerRef.current,
      {
        mission,
        mode: activeMode,
        difficulty: selectedDifficulty,
        vehicleId: selectedVehicleId,
        seed: activeSeed,
        settings,
        winStreak,
        ghostPlayback: ghosts[mission.id],
      },
      {
        onHudUpdate: (snap) => setHud(snap),
        onMissionComplete: (res, ghostData) => {
          recordResult(res, ghostData);
        },
        onPauseToggle: () => {
          const cur = useGameStore.getState().screen;
          if (cur === 'playing') setScreen('paused');
          else if (cur === 'paused') setScreen('playing');
        },
        onTeaStallDiscovered: () => {
          registerTeaStallDiscovery();
        },
        onShortcutDiscovered: () => {
          registerShortcutDiscovery();
        },
      }
    );

    engineRef.current = engine;
    engine.init().catch((err) => {
      console.error('GameEngine failed to initialize:', err);
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally re-init only when a new run starts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runNonce]);

  useEffect(() => {
    engineRef.current?.setPaused(screen !== 'playing');
  }, [screen]);

  useEffect(() => {
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {screen === 'playing' && (
        <>
          <HudOverlay onPause={() => setScreen('paused')} />
          <MobileControls
            onTouch={(partial) => engineRef.current?.setTouchInput(partial)}
            onHorn={() => engineRef.current?.triggerHorn()}
          />
        </>
      )}
    </div>
  );
}
