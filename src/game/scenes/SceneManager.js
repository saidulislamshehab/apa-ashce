import { EventBus, EVENTS } from '../EventBus';

/**
 * Reusable scene transition and lifecycle coordinator.
 * Centralizes scene switching so future missions and menus
 * can share consistent transitions and event reporting.
 */
export class SceneManager {
  constructor(game) {
    this.game = game;
    this.currentKey = null;
  }

  get scenePlugin() {
    return this.game?.scene || null;
  }

  hasScene(key) {
    const plugin = this.scenePlugin;
    if (!plugin) {
      return false;
    }
    return Boolean(plugin.getScene(key) || (plugin.keys && plugin.keys[key]));
  }

  start(key, data = undefined) {
    if (!this.hasScene(key)) {
      console.warn(`[SceneManager] Scene "${key}" is not registered.`);
      return false;
    }

    const previousKey = this.currentKey;
    if (previousKey && previousKey !== key && this.scenePlugin.isActive(previousKey)) {
      this.scenePlugin.stop(previousKey);
    }

    this.scenePlugin.start(key, data);
    this.currentKey = key;
    EventBus.emit(EVENTS.SCENE_CHANGED, { from: previousKey, to: key });
    return true;
  }

  launch(key, data = undefined) {
    if (!this.hasScene(key)) {
      console.warn(`[SceneManager] Scene "${key}" is not registered.`);
      return false;
    }

    if (!this.scenePlugin.isActive(key)) {
      this.scenePlugin.launch(key, data);
    }
    return true;
  }

  stop(key) {
    if (!this.hasScene(key)) {
      return false;
    }
    this.scenePlugin.stop(key);
    if (this.currentKey === key) {
      this.currentKey = null;
    }
    return true;
  }

  restart(key = this.currentKey, data = undefined) {
    if (!key || !this.hasScene(key)) {
      return false;
    }
    this.scenePlugin.start(key, data);
    this.currentKey = key;
    EventBus.emit(EVENTS.SCENE_CHANGED, { from: key, to: key });
    return true;
  }

  getCurrentKey() {
    return this.currentKey;
  }

  destroy() {
    this.currentKey = null;
    this.game = null;
  }
}
