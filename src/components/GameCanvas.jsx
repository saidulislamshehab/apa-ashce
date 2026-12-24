import { useEffect, useRef } from 'react';
import { createGame, destroyGame } from '../game/createGame';
import { EventBus, EVENTS } from '../game/EventBus';
import { AudioManager } from '../utils/AudioManager';

/**
 * React wrapper that owns the Phaser canvas lifecycle.
 * Prevents duplicate game instances (including React StrictMode)
 * and destroys the engine cleanly on unmount.
 */
export function GameCanvas({ onReady, onSceneChange, onInputDetected }) {
  const containerRef = useRef(null);
  const gameRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    const handleReady = (payload) => {
      if (typeof onReady === 'function') {
        onReady(payload);
      }
    };

    const handleSceneChange = (payload) => {
      if (typeof onSceneChange === 'function') {
        onSceneChange(payload);
      }
    };

    const handleInput = (payload) => {
      if (typeof onInputDetected === 'function') {
        onInputDetected(payload);
      }
    };

    EventBus.on(EVENTS.GAME_READY, handleReady);
    EventBus.on(EVENTS.SCENE_CHANGED, handleSceneChange);
    EventBus.on(EVENTS.INPUT_DETECTED, handleInput);

    // Initialize Phaser instance safely.
    gameRef.current = createGame(container);

    // Pause / resume active gameplay scenes & audio cleanly on tab switch or HUD pause
    const pauseActiveScene = () => {
      AudioManager.pauseAll();
      const game = gameRef.current;
      const manager = game?.registry?.get('sceneManager');
      const key = manager?.getCurrentKey();
      if (key && game?.scene?.isActive(key)) {
        game.scene.pause(key);
      }
    };

    const resumeActiveScene = () => {
      AudioManager.resumeAll();
      const game = gameRef.current;
      const manager = game?.registry?.get('sceneManager');
      const key = manager?.getCurrentKey();
      if (key && game?.scene?.isPaused(key)) {
        game.scene.resume(key);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseActiveScene();
      } else {
        resumeActiveScene();
      }
    };

    EventBus.on(EVENTS.GAME_PAUSE, pauseActiveScene);
    EventBus.on(EVENTS.GAME_RESUME, resumeActiveScene);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      EventBus.off(EVENTS.GAME_READY, handleReady);
      EventBus.off(EVENTS.SCENE_CHANGED, handleSceneChange);
      EventBus.off(EVENTS.INPUT_DETECTED, handleInput);
      EventBus.off(EVENTS.GAME_PAUSE, pauseActiveScene);
      EventBus.off(EVENTS.GAME_RESUME, resumeActiveScene);
      document.removeEventListener('visibilitychange', handleVisibilityChange);

      destroyGame(gameRef.current);
      gameRef.current = null;
    };
  }, [onReady, onSceneChange, onInputDetected]);

  return (
    <div
      ref={containerRef}
      id="game-container"
      className="game-container"
      aria-label="APA ASHCE game canvas"
    />
  );
}
