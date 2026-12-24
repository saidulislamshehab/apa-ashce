import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { CharacterAnimator } from '../entities/CharacterAnimator';
import { MISSION_5_CONFIG } from '../missions/mission5Config';
import { recordMissionComplete } from '../../utils/storage';
import { AudioManager, playCelebrate, playFail, playPop, playWhistle } from '../../utils/audio';

/**
 * Final Mission: মিশন ৫: কামব্যাক ঠেকাও!
 * Tap the big central arcade button 12 times within 10 seconds to fill
 * the cartoon meter and push Apa's fictional comeback vehicle back!
 */
export class Mission5Scene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.MISSION_5);
    this.worldGraphics = null;
    this.booth = null;
    this.apaCar = null;
    this.player = null;
    this.mama = null;
    this.playerAnim = null;
    this.mamaAnim = null;
    this.meterBg = null;
    this.meterFill = null;
    this.meterLabel = null;
    this.tapButton = null;
    this.tapRing = null;
    this.speechBubble = null;
    this.speechTimer = null;
    this.countdownEvent = null;
    this.transitionTimer = null;
    this.holdEvent = null;
    this.spaceKey = null;

    // Layout metrics
    this.meterRect = { x: 0, y: 0, w: 0, h: 0 };
    this.carStartX = 0;
    this.carBackX = 0;

    // Gameplay state
    this.status = 'playing'; // 'playing' | 'won' | 'failed'
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_5_CONFIG.durationSeconds;
    this.milestone = 0;
  }

  preload() {
    this.load.svg('apa-vehicle', 'assets/sprites/apa-vehicle.svg', { width: 320, height: 210 });
    this.load.svg('player', 'assets/characters/player-character.svg', { width: 260, height: 320 });
    this.load.svg('guard-mama', 'assets/characters/guard-mama.svg', { width: 260, height: 320 });
    this.load.svg('checkpoint', 'assets/sprites/border-checkpoint.svg', { width: 320, height: 260 });
  }

  create() {
    this.setupLifecycleCleanup();

    this.status = 'playing';
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_5_CONFIG.durationSeconds;
    this.milestone = 0;

    const { width, height } = this.getViewSize();

    this.worldGraphics = this.add.graphics().setDepth(0);
    this.booth = this.add.image(0, 0, 'checkpoint').setOrigin(0.5, 0.94).setDepth(3);
    this.apaCar = this.add.image(0, 0, 'apa-vehicle').setOrigin(0.5, 0.92).setDepth(6);
    this.player = this.add.image(0, 0, 'player').setOrigin(0.5, 0.94).setDepth(7);
    this.mama = this.add.image(0, 0, 'guard-mama').setOrigin(0.5, 0.94).setDepth(7);

    this.playerAnim = new CharacterAnimator(this, this.player);
    this.mamaAnim = new CharacterAnimator(this, this.mama);
    this.playerAnim.play('idle');
    this.mamaAnim.play('idle');

    // Big cartoon progress meter
    this.meterBg = this.add.graphics().setDepth(10);
    this.meterFill = this.add.graphics().setDepth(11);
    this.meterLabel = this.add
      .text(0, 0, '0 / 12', {
        fontFamily: "'Baloo Da 2', system-ui, sans-serif",
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#1b1b1b',
      })
      .setOrigin(0.5)
      .setDepth(12);

    // Huge juicy central action button
    this.createActionButton();

    // Speech bubble
    this.speechBubble = this.add.container(0, 0).setDepth(22).setVisible(false);

    // Keyboard shortcut (Space) on desktop
    if (this.input.keyboard) {
      this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      const onSpace = () => this.handleActionTap();
      this.spaceKey.on('down', onSpace);
      this.registerCleanup(() => {
        if (this.spaceKey) this.spaceKey.off('down', onSpace);
      });
    }

    // Overlay hooks
    const onRetry = () => this.restartMission();
    const onReturnMenu = () => this.transitionTo(SCENE_KEYS.MENU);
    EventBus.on(EVENTS.MISSION_RETRY, onRetry);
    EventBus.on(EVENTS.RETURN_TO_MENU, onReturnMenu);

    this.registerCleanup(() => {
      EventBus.off(EVENTS.MISSION_RETRY, onRetry);
      EventBus.off(EVENTS.RETURN_TO_MENU, onReturnMenu);
      this.clearTimers();
      if (this.playerAnim) {
        this.playerAnim.destroy();
        this.playerAnim = null;
      }
      if (this.mamaAnim) {
        this.mamaAnim.destroy();
        this.mamaAnim = null;
      }
    });

    this.layout(width, height);
    this.enableResizeHandler((gameSize) => this.layout(gameSize.width, gameSize.height));

    this.cameras.main.fadeIn(260, 76, 201, 240);

    this.emitMissionState();
    this.showDialogue(MISSION_5_CONFIG.dialogues.start, this.mama, '#ffe066', 1600);
    this.startTimer();

    EventBus.emit(EVENTS.GAME_READY, { scene: SCENE_KEYS.MISSION_5 });
  }

  createActionButton() {
    const c = this.add.container(0, 0).setDepth(14);
    this.tapRing = this.add.circle(0, 0, 84, 0xffe066, 0.35);
    this.tapRing.setStrokeStyle(5, 0xf4c430, 0.9);

    const shadow = this.add.circle(0, 11, 70, 0x1b1b1b, 0.9);
    const body = this.add.circle(0, 0, 68, 0xe63946);
    body.setStrokeStyle(6, 0x1b1b1b);

    const shine = this.add.ellipse(-20, -24, 34, 15, 0xffffff, 0.42).setRotation(-0.45);
    const label = this.add
      .text(0, 2, 'ট্যাপ!', {
        fontFamily: "'Baloo Da 2', 'Hind Siliguri', system-ui, sans-serif",
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#fffdf0',
        stroke: '#1b1b1b',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const hit = this.add.circle(0, 0, 86, 0xffffff, 0.001);
    hit.setInteractive({ useHandCursor: true });
    hit.on('pointerdown', () => {
      this.handleActionTap();
      // GDD 8.4: Optional hold-to-fill accessibility (~650ms per segment while held)
      if (this.holdEvent) this.holdEvent.remove(false);
      this.holdEvent = this.time.addEvent({
        delay: 650,
        loop: true,
        callback: () => {
          if (this.status === 'playing') this.handleActionTap();
        },
      });
    });
    const stopHold = () => {
      if (this.holdEvent) {
        this.holdEvent.remove(false);
        this.holdEvent = null;
      }
    };
    hit.on('pointerup', stopHold);
    hit.on('pointerout', stopHold);

    c.add([this.tapRing, shadow, body, shine, label, hit]);

    this.tweens.add({
      targets: this.tapRing,
      scale: { from: 0.92, to: 1.18 },
      alpha: { from: 0.72, to: 0.16 },
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    this.tapButton = c;
  }

  emitMissionState(extra = {}) {
    EventBus.emit(EVENTS.MISSION_STATE, {
      missionId: MISSION_5_CONFIG.id,
      name: MISSION_5_CONFIG.name,
      instruction: MISSION_5_CONFIG.instruction,
      status: this.status,
      score: this.score,
      collected: this.collected,
      targetCount: MISSION_5_CONFIG.targetCount,
      timeLeft: Math.max(0, this.timeLeft),
      durationSeconds: MISSION_5_CONFIG.durationSeconds,
      ...extra,
    });
  }

  startTimer() {
    if (this.countdownEvent) this.countdownEvent.remove(false);
    this.countdownEvent = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.status !== 'playing') return;
        this.timeLeft -= 1;
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this.handleMissionFail();
        } else {
          this.emitMissionState();
        }
      },
    });
  }

  clearTimers() {
    if (this.countdownEvent) {
      this.countdownEvent.remove(false);
      this.countdownEvent = null;
    }
    if (this.transitionTimer) {
      this.transitionTimer.remove(false);
      this.transitionTimer = null;
    }
    if (this.speechTimer) {
      this.speechTimer.remove(false);
      this.speechTimer = null;
    }
    if (this.holdEvent) {
      this.holdEvent.remove(false);
      this.holdEvent = null;
    }
  }

  handleActionTap() {
    if (this.status !== 'playing') return;

    playPop();
    this.collected = Math.min(MISSION_5_CONFIG.targetCount, this.collected + 1);
    this.score = Math.floor((this.collected * MISSION_5_CONFIG.maxScore) / MISSION_5_CONFIG.targetCount);

    // Juicy button bounce squash
    const baseScale = this.tapButton.getData('baseScale') || 1;
    this.tweens.killTweensOf(this.tapButton);
    this.tapButton.setScale(baseScale * 0.86);
    this.tweens.add({
      targets: this.tapButton,
      scale: baseScale,
      duration: 110,
      ease: 'Back.easeOut',
    });

    // Spark burst around button
    this.spawnTapSpark(this.tapButton.x, this.tapButton.y);
    if (this.collected >= 8) {
      this.cameras.main.shake(65, 0.004);
    }

    // Push Apa's VIP vehicle backward smoothly as meter fills!
    const progress = Phaser.Math.Clamp(this.collected / MISSION_5_CONFIG.targetCount, 0, 1);
    const desiredCarX = Phaser.Math.Linear(this.carStartX, this.carBackX, progress);
    this.tweens.add({
      targets: this.apaCar,
      x: desiredCarX,
      angle: { from: -4, to: 2 },
      duration: 140,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (this.apaCar) this.apaCar.setAngle(0);
      },
    });

    // Update animated progress meter
    this.drawMeter();

    // Humorous reactions at milestones (GDD 8.5)
    if (this.collected === 6 && this.milestone < 1) {
      this.milestone = 1;
      playWhistle();
      this.showDialogue(MISSION_5_CONFIG.dialogues.mid, this.player, '#ffe066', 1300);
      this.playerAnim.play('jump', { height: 48, duration: 260, onComplete: () => this.status === 'playing' && this.playerAnim.play('idle') });
    }

    if (this.collected >= MISSION_5_CONFIG.targetCount) {
      this.handleMissionWin();
      return;
    }

    this.emitMissionState();
  }

  spawnTapSpark(x, y) {
    const colors = [0xffe066, 0xffffff, 0x00a878, 0xe63946];
    for (let i = 0; i < 6; i += 1) {
      const dot = this.add.circle(x, y, 6, colors[i % colors.length]).setDepth(16);
      const a = Math.random() * Math.PI * 2;
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(a) * Phaser.Math.Between(68, 108),
        y: y + Math.sin(a) * Phaser.Math.Between(68, 108),
        scale: 0.2,
        alpha: 0,
        duration: 320,
        onComplete: () => dot.destroy(),
      });
    }
  }

  handleMissionWin() {
    this.status = 'won';
    this.clearTimers();

    // GDD 8.5: Commit exactly 100 points on mission success
    this.score = MISSION_5_CONFIG.maxScore;
    const saved = recordMissionComplete(MISSION_5_CONFIG.id, this.score);

    AudioManager.playMeme('win', { volume: 0.92 });
    this.showDialogue(MISSION_5_CONFIG.dialogues.cancel, this.player, '#ffe066', 1800);
    this.playerAnim.play('celebration', { showConfetti: true });
    this.mamaAnim.play('celebration', { showConfetti: true });
    this.tapButton.setAlpha(0.45);

    this.emitMissionState({
      timeBonus: 0,
      highScore: saved.highScore,
      transitioningToEnding: true,
    });

    // Smoothly launch the Ending Cinematic!
    this.transitionTimer = this.time.delayedCall(950, () => {
      this.cameras.main.fadeOut(320, 76, 201, 240);
      this.time.delayedCall(340, () => {
        this.transitionTo(SCENE_KEYS.ENDING);
      });
    });
  }

  handleMissionFail() {
    this.status = 'failed';
    this.clearTimers();
    AudioManager.playMeme('fail', { volume: 0.92 });
    this.playerAnim.play('fail');
    this.mamaAnim.play('fail');
    this.emitMissionState();
  }

  restartMission() {
    this.clearTimers();
    this.status = 'playing';
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_5_CONFIG.durationSeconds;
    this.milestone = 0;

    this.tapButton.setAlpha(1);
    this.apaCar.x = this.carStartX;
    this.apaCar.setAngle(0);
    this.playerAnim.play('idle');
    this.mamaAnim.play('idle');
    this.drawMeter();

    this.emitMissionState();
    this.showDialogue(MISSION_5_CONFIG.dialogues.start, this.mama, '#ffe066', 1500);
    this.startTimer();
  }

  showDialogue(text, speaker, bgHex = '#ffe066', durationMs = 1200) {
    if (!this.speechBubble || !speaker) return;
    const { width } = this.getViewSize();
    this.speechBubble.removeAll(true);

    const label = this.add
      .text(0, 0, text, {
        fontFamily: "'Baloo Da 2', 'Hind Siliguri', system-ui, sans-serif",
        fontSize: width < 480 ? '14px' : '18px',
        fontStyle: 'bold',
        color: '#1b1b1b',
      })
      .setOrigin(0.5);

    const bw = label.width + 22;
    const bh = label.height + 10;
    const bg = this.add.graphics();
    bg.fillStyle(Phaser.Display.Color.HexStringToColor(bgHex).color, 1);
    bg.lineStyle(3.5, 0x1b1b1b, 1);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);

    this.speechBubble.add([bg, label]);
    this.speechBubble.setPosition(
      Phaser.Math.Clamp(speaker.x, bw / 2 + 12, width - bw / 2 - 12),
      Math.max(132, speaker.y - speaker.displayHeight * 0.94)
    );
    this.speechBubble.setScale(0.4).setAlpha(1).setVisible(true);
    this.tweens.add({ targets: this.speechBubble, scale: 1, duration: 150, ease: 'Back.easeOut' });

    if (this.speechTimer) this.speechTimer.remove(false);
    this.speechTimer = this.time.delayedCall(durationMs, () => {
      if (!this.speechBubble) return;
      this.tweens.add({
        targets: this.speechBubble,
        alpha: 0,
        duration: 180,
        onComplete: () => this.speechBubble && this.speechBubble.setVisible(false),
      });
    });
  }

  drawBackdrop(width, height) {
    const g = this.worldGraphics;
    g.clear();

    const horizonY = height * 0.5;
    const skyColors = [0x4cc9f0, 0x72d6f5, 0xa8e6f7, 0xdcf7e8];
    const bandH = horizonY / skyColors.length;
    skyColors.forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillRect(0, i * bandH, width, bandH + 2);
    });

    g.fillStyle(0x74c69d, 1);
    g.fillRect(0, horizonY - 12, width, height - horizonY + 12);
    g.fillStyle(0x52b788, 1);
    g.fillRect(0, horizonY + 24, width, height - horizonY);
    g.fillStyle(0x5c677d, 1);
    g.fillRect(0, height * 0.58, width, height * 0.42);
  }

  drawMeter() {
    const { x, y, w, h } = this.meterRect;
    const bg = this.meterBg;
    bg.clear();
    bg.fillStyle(0x1b1b1b, 0.35);
    bg.fillRoundedRect(x + 3, y + 6, w, h, 18);
    bg.fillStyle(0x2b2d42, 1);
    bg.lineStyle(5, 0x1b1b1b, 1);
    bg.fillRoundedRect(x, y, w, h, 18);
    bg.strokeRoundedRect(x, y, w, h, 18);

    const fill = this.meterFill;
    fill.clear();
    const ratio = Phaser.Math.Clamp(this.collected / MISSION_5_CONFIG.targetCount, 0, 1);
    if (ratio > 0) {
      const innerW = Math.max(20, (w - 12) * ratio);
      const col = ratio >= 0.75 ? 0x52b788 : ratio >= 0.4 ? 0xf4c430 : 0xff758f;
      fill.fillStyle(col, 1);
      fill.fillRoundedRect(x + 6, y + 6, innerW, h - 12, 12);
    }

    if (this.meterLabel) {
      this.meterLabel
        .setPosition(x + w / 2, y + h / 2)
        .setText(`${this.collected} / ${MISSION_5_CONFIG.targetCount}`)
        .setColor(ratio > 0.35 ? '#1b1b1b' : '#ffffff');
    }
  }

  layout(width, height) {
    this.drawBackdrop(width, height);

    // True 540x960 portrait finale composition
    this.booth.setPosition(width * 0.73, height * 0.5).setScale(0.6);

    // Apa's car starts near checkpoint and slides back leftward with every tap
    this.carStartX = width * 0.34;
    this.carBackX = width * 0.1;
    const progress = Phaser.Math.Clamp(this.collected / MISSION_5_CONFIG.targetCount, 0, 1);
    this.apaCar
      .setPosition(Phaser.Math.Linear(this.carStartX, this.carBackX, progress), height * 0.6)
      .setScale(0.62);

    const cScale = 0.5;
    this.playerAnim.setBaseTransform(width * 0.62, height * 0.62, cScale);
    this.mamaAnim.setBaseTransform(width * 0.87, height * 0.62, cScale);

    // Big central cartoon progress meter
    const mW = width - 48;
    const mH = 46;
    this.meterRect = {
      x: (width - mW) / 2,
      y: height * 0.66,
      w: mW,
      h: mH,
    };
    this.drawMeter();

    // Giant central glossy red tap button right in comfortable thumb zone!
    const btnScale = 1.15;
    this.tapButton.setData('baseScale', btnScale);
    this.tapButton.setScale(btnScale);
    this.tapButton.setPosition(width / 2, height * 0.83);
  }
}
