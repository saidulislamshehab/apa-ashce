import Phaser from 'phaser';

export const EVENTS = Object.freeze({
  GAME_READY: 'game:ready',
  SCENE_CHANGED: 'scene:changed',
  INPUT_DETECTED: 'input:detected',
  STORAGE_UPDATED: 'storage:updated',
  PLAY_CLICKED: 'menu:play-clicked',
  SOUND_TOGGLED: 'audio:toggled',
  INTRO_PHASE: 'intro:phase',
  INTRO_SKIP: 'intro:skip',
  INTRO_REPLAY: 'intro:replay',
  RETURN_TO_MENU: 'scene:return-menu',
  START_MISSION_1: 'mission1:start',
  START_MISSION_2: 'mission2:start',
  START_MISSION_3: 'mission3:start',
  START_MISSION_4: 'mission4:start',
  START_MISSION_5: 'mission5:start',
  START_ENDING: 'ending:start',
  ENDING_SKIP: 'ending:skip',
  ENDING_COMPLETE: 'ending:complete',
  MISSION_STATE: 'mission:state',
  MISSION_BEGIN: 'mission:begin',
  MISSION_RETRY: 'mission:retry',
  GAME_PAUSE: 'game:pause',
  GAME_RESUME: 'game:resume',
});

export const EventBus = new Phaser.Events.EventEmitter();
