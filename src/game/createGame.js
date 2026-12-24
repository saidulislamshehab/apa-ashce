import Phaser from 'phaser';
import { createGameConfig } from './config';
import { SceneManager } from './scenes/SceneManager';

let activeGame = null;
let activeSceneManager = null;

/**
 * Initializes a single Phaser.Game instance inside the given DOM element.
 * Guards against duplicate instances (e.g., React StrictMode double mounts).
 */
export function createGame(container) {
  if (!container) {
    return null;
  }

  if (activeGame) {
    return activeGame;
  }

  // Ensure the mount node is empty before creating a new canvas.
  container.innerHTML = '';

  const game = new Phaser.Game(createGameConfig(container));
  const sceneManager = new SceneManager(game);

  game.registry.set('sceneManager', sceneManager);
  activeGame = game;
  activeSceneManager = sceneManager;

  return game;
}

/**
 * Safely destroys the Phaser game instance and releases references
 * to prevent memory leaks on unmount or hot reload.
 */
export function destroyGame(instance = activeGame) {
  const target = instance || activeGame;
  if (!target) {
    return;
  }

  if (activeSceneManager) {
    activeSceneManager.destroy();
    activeSceneManager = null;
  }

  try {
    target.destroy(true, false);
  } catch {
    // Ignore errors during forced teardown.
  }

  if (target === activeGame) {
    activeGame = null;
  }
}

export function getActiveGame() {
  return activeGame;
}
