import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { loadGameState, saveGameState } from '../../utils/storage';

/**
 * Temporary verification scene for Phase 1.
 * Confirms Phaser rendering, responsive scaling, touch/mouse input,
 * animation loop, and LocalStorage persistence.
 * Replace this once final UI and missions are implemented.
 */
export class SandboxScene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.SANDBOX);
    this.titleText = null;
    this.subtitleText = null;
    this.statusText = null;
    this.hintText = null;
    this.marker = null;
    this.ring = null;
    this.tapCount = 0;
    this.lastInput = 'none';
  }

  create() {
    this.setupLifecycleCleanup();

    const { centerX, centerY, width, height } = this.getViewSize();
    const state = loadGameState();
    this.tapCount = state.debugTaps || 0;

    this.cameras.main.setBackgroundColor('#102a22');

    // Simple animated target marker (pure Phaser graphics, zero external assets).
    this.ring = this.add.circle(centerX, centerY + 12, 42);
    this.ring.setStrokeStyle(3, 0xf4c430, 0.75);

    this.marker = this.add.circle(centerX, centerY + 12, 22, 0xe63946);
    this.marker.setStrokeStyle(2, 0xffffff, 0.9);

    this.titleText = this.add
      .text(centerX, centerY - 120, 'APA ASHCE!', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '42px',
        fontStyle: 'bold',
        color: '#f4c430',
        align: 'center',
      })
      .setOrigin(0.5);

    this.subtitleText = this.add
      .text(centerX, centerY - 70, 'আপা আসছে! — Phase 1 Sandbox', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '20px',
        color: '#d8f3dc',
        align: 'center',
      })
      .setOrigin(0.5);

    this.statusText = this.add
      .text(centerX, centerY + 95, this.formatStatus(width, height), {
        fontFamily: 'ui-monospace, SFMono-Regular, monospace',
        fontSize: '14px',
        color: '#b7e4c7',
        align: 'center',
        lineSpacing: 6,
      })
      .setOrigin(0.5);

    this.hintText = this.add
      .text(centerX, height - 36, 'Tap or click anywhere to test input & persistence', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '13px',
        color: '#95d5b2',
        align: 'center',
      })
      .setOrigin(0.5);

    // Gentle idle pulse tween on the marker ring.
    const pulseTween = this.tweens.add({
      targets: this.ring,
      scale: { from: 0.92, to: 1.25 },
      alpha: { from: 0.85, to: 0.25 },
      duration: 1400,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
    });
    this.registerCleanup(() => pulseTween.stop());

    // Unified mouse + mobile touch input.
    this.onPointerTap((pointer) => {
      const inputType = pointer.wasTouch ? 'touch' : 'mouse';
      this.lastInput = inputType;
      this.tapCount += 1;

      const updated = saveGameState({ debugTaps: this.tapCount });
      this.registry.set('gameState', updated);

      this.tweens.add({
        targets: [this.marker, this.ring],
        x: pointer.x,
        y: pointer.y,
        duration: 240,
        ease: 'Back.easeOut',
      });

      this.refreshStatus();
      EventBus.emit(EVENTS.INPUT_DETECTED, {
        type: inputType,
        x: Math.round(pointer.x),
        y: Math.round(pointer.y),
        tapCount: this.tapCount,
      });
    });

    // Responsive layout update on viewport resize / orientation change.
    this.enableResizeHandler((gameSize) => {
      this.layout(gameSize.width, gameSize.height);
    });

    this.layout(width, height);
    EventBus.emit(EVENTS.GAME_READY, {
      scene: SCENE_KEYS.SANDBOX,
      width: Math.round(width),
      height: Math.round(height),
    });
  }

  formatStatus(width, height) {
    return [
      `Canvas: ${Math.round(width)} x ${Math.round(height)}`,
      `Input: ${this.lastInput}  |  Saved taps: ${this.tapCount}`,
      `Renderer: ${this.game.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas'}`,
    ].join('\n');
  }

  refreshStatus() {
    const { width, height } = this.getViewSize();
    if (this.statusText) {
      this.statusText.setText(this.formatStatus(width, height));
    }
  }

  layout(width, height) {
    const centerX = width / 2;
    const centerY = height / 2;
    const isCompact = width < 480;

    if (this.titleText) {
      this.titleText.setFontSize(isCompact ? '32px' : '42px');
      this.titleText.setPosition(centerX, Math.max(64, centerY - 115));
    }

    if (this.subtitleText) {
      this.subtitleText.setFontSize(isCompact ? '16px' : '20px');
      this.subtitleText.setPosition(centerX, Math.max(108, centerY - 68));
    }

    if (this.statusText) {
      this.statusText.setFontSize(isCompact ? '12px' : '14px');
      this.statusText.setPosition(centerX, Math.min(height - 96, centerY + 100));
      this.statusText.setText(this.formatStatus(width, height));
    }

    if (this.hintText) {
      this.hintText.setFontSize(isCompact ? '12px' : '13px');
      this.hintText.setPosition(centerX, Math.max(height - 32, 160));
    }

    // Keep the temporary marker within the visible viewport after resize.
    if (this.marker && this.ring) {
      const clampedX = Phaser.Math.Clamp(this.marker.x, 32, Math.max(32, width - 32));
      const clampedY = Phaser.Math.Clamp(this.marker.y, 32, Math.max(32, height - 32));
      this.marker.setPosition(clampedX, clampedY);
      this.ring.setPosition(clampedX, clampedY);
    }
  }
}
