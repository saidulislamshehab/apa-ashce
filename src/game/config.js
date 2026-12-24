import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { IntroScene } from './scenes/IntroScene';
import { Mission1Scene } from './scenes/Mission1Scene';
import { Mission2Scene } from './scenes/Mission2Scene';
import { Mission3Scene } from './scenes/Mission3Scene';
import { Mission4Scene } from './scenes/Mission4Scene';
import { Mission5Scene } from './scenes/Mission5Scene';
import { EndingScene } from './scenes/EndingScene';
import { SandboxScene } from './scenes/SandboxScene';

export const GAME_WIDTH = 540;
export const GAME_HEIGHT = 960;

/**
 * Mobile-first 9:16 vertical portrait Phaser configuration (540x960).
 * Uses Phaser.Scale.FIT so gameplay, hitboxes, and touch coordinates
 * remain crisp and exact on every phone, tablet, and desktop browser.
 */
export function createGameConfig(parent) {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#4cc9f0',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    render: {
      antialias: true,
      roundPixels: true,
      powerPreference: 'default',
    },
    input: {
      activePointers: 2,
      touch: {
        capture: true,
      },
      mouse: {
        preventDefaultDown: false,
      },
    },
    audio: {
      disableWebAudio: false,
    },
    banner: false,
    scene: [
      BootScene,
      MenuScene,
      IntroScene,
      Mission1Scene,
      Mission2Scene,
      Mission3Scene,
      Mission4Scene,
      Mission5Scene,
      EndingScene,
      SandboxScene,
    ],
  };
}
