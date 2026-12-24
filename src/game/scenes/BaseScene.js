import Phaser from 'phaser';

/**
 * Reusable base class for all game scenes.
 * Handles responsive resize subscriptions, unified touch/mouse input helpers,
 * and automatic cleanup on shutdown/destroy to prevent memory leaks.
 */
export class BaseScene extends Phaser.Scene {
  constructor(key) {
    super({ key });
    this._cleanupTasks = [];
  }

  init() {
    this._cleanupTasks = [];
  }

  get sceneManager() {
    return this.registry.get('sceneManager') || null;
  }

  getViewSize() {
    const { width, height } = this.scale;
    return {
      width,
      height,
      centerX: width / 2,
      centerY: height / 2,
    };
  }

  registerCleanup(fn) {
    if (typeof fn === 'function') {
      this._cleanupTasks.push(fn);
    }
  }

  enableResizeHandler(handler) {
    if (typeof handler !== 'function') {
      return;
    }
    const bound = (gameSize) => handler.call(this, gameSize);
    this.scale.on(Phaser.Scale.Events.RESIZE, bound);
    this.registerCleanup(() => {
      this.scale.off(Phaser.Scale.Events.RESIZE, bound);
    });
  }

  onPointerTap(handler) {
    if (typeof handler !== 'function') {
      return;
    }
    const bound = (pointer) => handler.call(this, pointer);
    this.input.on('pointerdown', bound);
    this.registerCleanup(() => {
      this.input.off('pointerdown', bound);
    });
  }

  transitionTo(targetKey, data = undefined) {
    if (this.sceneManager) {
      return this.sceneManager.start(targetKey, data);
    }
    this.scene.start(targetKey, data);
    return true;
  }

  setupLifecycleCleanup() {
    const runCleanup = () => {
      while (this._cleanupTasks.length > 0) {
        const task = this._cleanupTasks.pop();
        try {
          task();
        } catch {
          // Ensure all remaining cleanup tasks still execute.
        }
      }
    };

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, runCleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, runCleanup);
  }
}
