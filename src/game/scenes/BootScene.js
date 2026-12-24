import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { loadGameState } from '../../utils/storage';

/**
 * Bootstrap scene.
 * Initializes lightweight runtime data and transitions immediately
 * to the active starting scene. Future global preloading belongs here
 * or in a dedicated PreloadScene.
 */
export class BootScene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  create() {
    this.setupLifecycleCleanup();

    const savedState = loadGameState();
    this.registry.set('gameState', savedState);

    // Optional ?scene=MISSION_2 query param for direct scene testing (defaults to MENU).
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('scene')?.toUpperCase();
    const targetScene =
      requested && Object.prototype.hasOwnProperty.call(SCENE_KEYS, requested)
        ? SCENE_KEYS[requested]
        : SCENE_KEYS.MENU;

    // Defer transition by one tick so Phaser finishes registering all scenes
    // from config.scene before SceneManager starts the next scene.
    this.time.delayedCall(0, () => {
      this.transitionTo(targetScene);
    });
  }
}
