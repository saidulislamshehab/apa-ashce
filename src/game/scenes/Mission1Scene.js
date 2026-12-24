import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { CharacterAnimator } from '../entities/CharacterAnimator';
import { MISSION_1_CONFIG } from '../missions/mission1Config';
import { recordMissionComplete } from '../../utils/storage';
import { AudioManager, playCelebrate, playFail, playPop } from '../../utils/audio';

/**
 * Mission 1: মিশন ১: আপা আসছে!
 * Simple, funny, super-accessible observation arcade game.
 * Collect 5 large binocular icons within 10 seconds by tapping or clicking them.
 */
export class Mission1Scene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.MISSION_1);
    this.worldGraphics = null;
    this.sunGroup = null;
    this.clouds = [];
    this.trees = [];
    this.booth = null;
    this.distantCar = null;
    this.player = null;
    this.playerAnim = null;
    this.activeTarget = null;
    this.targetPulseTween = null;
    this.speechBubble = null;
    this.speechTimer = null;
    this.countdownEvent = null;
    this.respawnTimer = null;
    this.targetExpiryTimer = null;
    this.elapsedTime = 0;

    // Gameplay state
    this.status = 'playing'; // 'playing' | 'won' | 'failed'
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_1_CONFIG.durationSeconds;
    this.lastSpawnPos = null;
    this.horizonY = 0;
    this.roadTopY = 0;
  }

  preload() {
    this.load.svg('binoculars', 'assets/sprites/binoculars-icon.svg', { width: 180, height: 140 });
    this.load.svg('player', 'assets/characters/player-character.svg', { width: 260, height: 320 });
    this.load.svg('checkpoint', 'assets/sprites/border-checkpoint.svg', { width: 320, height: 260 });
    this.load.svg('apa-vehicle', 'assets/sprites/apa-vehicle.svg', { width: 320, height: 210 });
  }

  create() {
    this.setupLifecycleCleanup();

    this.elapsedTime = 0;
    this.clouds = [];
    this.trees = [];
    this.status = 'playing';
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_1_CONFIG.durationSeconds;
    this.lastSpawnPos = null;

    const { width, height } = this.getViewSize();

    // Animated countryside backdrop
    this.worldGraphics = this.add.graphics().setDepth(0);
    this.createSun();
    for (let i = 0; i < 4; i += 1) this.clouds.push(this.createCloud(i));
    for (let i = 0; i < 5; i += 1) this.trees.push(this.createTree(i));

    // Tiny distant Apa vehicle peeking/cruising toward the checkpoint
    this.distantCar = this.add.image(-120, 0, 'apa-vehicle').setOrigin(0.5, 0.9).setDepth(4);

    // Checkpoint booth
    this.booth = this.add.image(0, 0, 'checkpoint').setOrigin(0.5, 0.94).setDepth(5);

    // Expressive Main Player
    this.player = this.add.image(0, 0, 'player').setOrigin(0.5, 0.94).setDepth(8);
    this.playerAnim = new CharacterAnimator(this, this.player);
    this.playerAnim.play('idle');

    // Speech bubble container for funny reactions
    this.speechBubble = this.add.container(0, 0).setDepth(20).setVisible(false);

    this.layout(width, height);
    this.enableResizeHandler((gameSize) => {
      this.layout(gameSize.width, gameSize.height);
    });

    // React overlay event hooks
    const onRetry = () => this.restartMission();
    const onReturnMenu = () => this.transitionTo(SCENE_KEYS.MENU);
    const onStartMission2 = () => this.transitionTo(SCENE_KEYS.MISSION_2);

    EventBus.on(EVENTS.MISSION_RETRY, onRetry);
    EventBus.on(EVENTS.RETURN_TO_MENU, onReturnMenu);
    EventBus.on(EVENTS.START_MISSION_2, onStartMission2);

    this.registerCleanup(() => {
      EventBus.off(EVENTS.MISSION_RETRY, onRetry);
      EventBus.off(EVENTS.RETURN_TO_MENU, onReturnMenu);
      EventBus.off(EVENTS.START_MISSION_2, onStartMission2);
      this.clearGameplayTimers();
      this.destroyActiveTarget();
      if (this.playerAnim) {
        this.playerAnim.destroy();
        this.playerAnim = null;
      }
      if (this.speechTimer) {
        this.speechTimer.remove(false);
        this.speechTimer = null;
      }
    });

    this.cameras.main.fadeIn(260, 76, 201, 240);

    // Start countdown & spawn first big friendly binocular icon
    this.emitMissionState();
    this.startTimer();
    this.spawnBinocular();

    EventBus.emit(EVENTS.GAME_READY, { scene: SCENE_KEYS.MISSION_1 });
  }

  emitMissionState(extra = {}) {
    EventBus.emit(EVENTS.MISSION_STATE, {
      missionId: MISSION_1_CONFIG.id,
      name: MISSION_1_CONFIG.name,
      instruction: MISSION_1_CONFIG.instruction,
      status: this.status,
      score: this.score,
      collected: this.collected,
      targetCount: MISSION_1_CONFIG.targetCount,
      timeLeft: Math.max(0, this.timeLeft),
      durationSeconds: MISSION_1_CONFIG.durationSeconds,
      ...extra,
    });
  }

  startTimer() {
    if (this.countdownEvent) {
      this.countdownEvent.remove(false);
    }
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

  clearGameplayTimers() {
    if (this.countdownEvent) {
      this.countdownEvent.remove(false);
      this.countdownEvent = null;
    }
    if (this.respawnTimer) {
      this.respawnTimer.remove(false);
      this.respawnTimer = null;
    }
    if (this.targetExpiryTimer) {
      this.targetExpiryTimer.remove(false);
      this.targetExpiryTimer = null;
    }
  }

  restartMission() {
    this.clearGameplayTimers();
    this.destroyActiveTarget();

    this.status = 'playing';
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_1_CONFIG.durationSeconds;
    this.lastSpawnPos = null;

    if (this.distantCar) this.distantCar.x = -120;
    if (this.speechBubble) this.speechBubble.setVisible(false);
    if (this.playerAnim) {
      const { width, height } = this.getViewSize();
      const isMobile = width < 640;
      const pScale = isMobile ? 0.54 : 0.78;
      this.playerAnim.setBaseTransform(
        isMobile ? width * 0.19 : width * 0.15,
        height * 0.94,
        pScale
      );
      this.playerAnim.play('idle');
    }

    this.emitMissionState();
    this.startTimer();
    this.spawnBinocular();
  }

  destroyActiveTarget() {
    if (this.targetExpiryTimer) {
      this.targetExpiryTimer.remove(false);
      this.targetExpiryTimer = null;
    }
    if (this.targetPulseTween) {
      this.targetPulseTween.stop();
      this.targetPulseTween = null;
    }
    if (this.activeTarget) {
      this.activeTarget.destroy();
      this.activeTarget = null;
    }
  }

  getSafeSpawnPosition() {
    // True 540x960 portrait spawn zone: clear of top HUD (y<210) and lower characters (y>660)
    const { width, height } = this.getViewSize();
    const minX = 96;
    const maxX = width - 96;
    const minY = 235;
    const maxY = Math.min(height - 300, 650);

    let x = Phaser.Math.Between(minX, maxX);
    let y = Phaser.Math.Between(minY, maxY);

    if (this.lastSpawnPos) {
      for (let i = 0; i < 6; i += 1) {
        const dist = Phaser.Math.Distance.Between(x, y, this.lastSpawnPos.x, this.lastSpawnPos.y);
        if (dist > 125) break;
        x = Phaser.Math.Between(minX, maxX);
        y = Phaser.Math.Between(minY, maxY);
      }
    }

    this.lastSpawnPos = { x, y };
    return { x, y };
  }

  spawnBinocular() {
    if (this.status !== 'playing') return;
    this.destroyActiveTarget();

    const { width } = this.getViewSize();
    const isMobile = width < 640;
    const { x, y } = this.getSafeSpawnPosition();

    const target = this.add.container(x, y).setDepth(14);
    const ring = this.add.circle(0, 0, isMobile ? 54 : 62, 0xffe066, 0.28);
    ring.setStrokeStyle(4, 0xf4c430, 0.9);

    const icon = this.add.image(0, 0, 'binoculars');
    const iconScale = isMobile ? 0.64 : 0.78;
    icon.setScale(iconScale);

    // Extra generous invisible touch hit area so tapping is effortless
    const hitCircle = this.add.circle(0, 0, isMobile ? 64 : 74, 0xffffff, 0.001);
    hitCircle.setInteractive({ useHandCursor: true });

    target.add([ring, icon, hitCircle]);
    target.setScale(0.15);

    this.tweens.add({
      targets: target,
      scale: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });

    this.targetPulseTween = this.tweens.add({
      targets: ring,
      scale: { from: 0.92, to: 1.18 },
      alpha: { from: 0.85, to: 0.25 },
      duration: 720,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Subtle playful wiggle on the binocular icon
    this.tweens.add({
      targets: icon,
      angle: { from: -6, to: 6 },
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    let tapped = false;
    hitCircle.once('pointerdown', () => {
      if (tapped || this.status !== 'playing') return;
      tapped = true;
      this.handleBinocularCollected(x, y);
    });

    // GDD 4.3: Uncollected target gently fades after ~1.6s with no penalty, then respawns
    this.targetExpiryTimer = this.time.delayedCall(MISSION_1_CONFIG.targetLifetimeMs, () => {
      if (tapped || this.status !== 'playing') return;
      tapped = true;
      this.tweens.add({
        targets: target,
        alpha: 0,
        scale: 0.5,
        duration: 180,
        onComplete: () => {
          if (this.status === 'playing') {
            this.destroyActiveTarget();
            this.respawnTimer = this.time.delayedCall(MISSION_1_CONFIG.respawnDelayMs, () => {
              if (this.status === 'playing') this.spawnBinocular();
            });
          }
        },
      });
    });

    this.activeTarget = target;
  }

  handleBinocularCollected(x, y) {
    playPop();
    this.destroyActiveTarget();

    // Update score & progress
    this.collected += 1;
    this.score += MISSION_1_CONFIG.pointsPerCollect;

    // Collection visual burst + floating +100 text
    this.spawnCollectEffect(x, y);

    // Trigger funny character reaction (GDD 4.5 Bangla dialogues)
    const quip =
      this.collected === 1
        ? MISSION_1_CONFIG.quips.first
        : this.collected >= 3 && this.collected < MISSION_1_CONFIG.targetCount
        ? MISSION_1_CONFIG.quips.mid
        : MISSION_1_CONFIG.quips.first;
    this.showSpeechBubble(
      this.player.x + 26,
      this.player.y - this.player.displayHeight * 0.98,
      quip
    );

    if (this.collected >= MISSION_1_CONFIG.targetCount) {
      this.handleMissionWin();
      return;
    }

    if (this.collected % 2 === 0) {
      this.playerAnim.play('surprise', { showBadge: false });
    } else {
      this.playerAnim.play('jump', {
        height: 62,
        duration: 360,
        onComplete: () => {
          if (this.status === 'playing' && this.playerAnim) {
            this.playerAnim.play('idle');
          }
        },
      });
    }

    this.emitMissionState();

    this.respawnTimer = this.time.delayedCall(MISSION_1_CONFIG.respawnDelayMs, () => {
      if (this.status === 'playing') {
        this.spawnBinocular();
      }
    });
  }

  spawnCollectEffect(x, y) {
    // Expanding yellow ring
    const burstRing = this.add.circle(x, y, 24);
    burstRing.setStrokeStyle(5, 0xffe066, 1).setDepth(16);
    this.tweens.add({
      targets: burstRing,
      scale: 2.3,
      alpha: 0,
      duration: 380,
      ease: 'Quad.easeOut',
      onComplete: () => burstRing.destroy(),
    });

    // Sparkle dots
    const colors = [0xffe066, 0xe63946, 0x00a878, 0xffffff];
    for (let i = 0; i < 8; i += 1) {
      const dot = this.add.circle(x, y, 6.5, colors[i % colors.length]).setDepth(17);
      const angle = (Math.PI * 2 * i) / 8;
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * 66,
        y: y + Math.sin(angle) * 66,
        scale: 0.15,
        alpha: 0,
        duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }

    // Floating "+100" pop label
    const plusText = this.add
      .text(x, y - 10, `+${MISSION_1_CONFIG.pointsPerCollect}`, {
        fontFamily: "'Baloo Da 2', system-ui, sans-serif",
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#1b1b1b',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(18);

    this.tweens.add({
      targets: plusText,
      y: y - 78,
      scale: 1.22,
      alpha: 0,
      duration: 640,
      ease: 'Quad.easeOut',
      onComplete: () => plusText.destroy(),
    });
  }

  handleMissionWin() {
    this.status = 'won';
    this.clearGameplayTimers();
    this.destroyActiveTarget();

    // GDD 4.5: Commit exactly 100 points on mission success
    this.score = MISSION_1_CONFIG.maxScore;

    const saved = recordMissionComplete(MISSION_1_CONFIG.id, this.score);
    AudioManager.playMeme('win', { volume: 0.9 });
    AudioManager.speak('সাবাশ মামা!', { cooldownMs: 900 });
    this.showSpeechBubble(
      this.player.x + 26,
      this.player.y - this.player.displayHeight * 0.98,
      MISSION_1_CONFIG.quips.success
    );

    if (this.playerAnim) {
      this.playerAnim.play('celebration', { showConfetti: true });
    }

    // Big cheerful center celebration confetti shower
    const { width, height } = this.getViewSize();
    const colors = [0xffe066, 0xe63946, 0x00a878, 0xffffff, 0x4cc9f0];
    for (let i = 0; i < 20; i += 1) {
      const piece = this.add.circle(
        width * 0.5 + Phaser.Math.Between(-90, 90),
        height * 0.45,
        Phaser.Math.Between(6, 10),
        colors[i % colors.length]
      );
      piece.setDepth(19);
      this.tweens.add({
        targets: piece,
        x: piece.x + Phaser.Math.Between(-180, 180),
        y: piece.y + Phaser.Math.Between(-140, 180),
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(700, 1100),
        ease: 'Quad.easeOut',
        onComplete: () => piece.destroy(),
      });
    }

    this.emitMissionState({
      timeBonus: 0,
      highScore: saved.highScore,
    });
  }

  handleMissionFail() {
    this.status = 'failed';
    this.clearGameplayTimers();
    this.destroyActiveTarget();
    AudioManager.playMeme('fail', { volume: 0.92 });

    if (this.playerAnim) {
      this.playerAnim.play('fail');
    }

    this.emitMissionState();
  }

  showSpeechBubble(x, y, text) {
    if (!this.speechBubble) return;
    const { width } = this.getViewSize();

    this.speechBubble.removeAll(true);
    const label = this.add
      .text(0, 0, text, {
        fontFamily: "'Baloo Da 2', 'Hind Siliguri', system-ui, sans-serif",
        fontSize: width < 480 ? '16px' : '20px',
        fontStyle: 'bold',
        color: '#1b1b1b',
      })
      .setOrigin(0.5);

    const bw = label.width + 24;
    const bh = label.height + 12;
    const bg = this.add.graphics();
    bg.fillStyle(0xffe066, 1);
    bg.lineStyle(3.5, 0x1b1b1b, 1);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);

    this.speechBubble.add([bg, label]);
    this.speechBubble.setPosition(
      Phaser.Math.Clamp(x, bw / 2 + 12, width - bw / 2 - 12),
      Math.max(120, y)
    );
    this.speechBubble.setScale(0.4).setAlpha(1).setVisible(true);

    this.tweens.add({
      targets: this.speechBubble,
      scale: 1,
      duration: 160,
      ease: 'Back.easeOut',
    });

    if (this.speechTimer) this.speechTimer.remove(false);
    this.speechTimer = this.time.delayedCall(900, () => {
      if (!this.speechBubble) return;
      this.tweens.add({
        targets: this.speechBubble,
        alpha: 0,
        duration: 180,
        onComplete: () => this.speechBubble && this.speechBubble.setVisible(false),
      });
    });
  }

  createSun() {
    const group = this.add.container(0, 0).setDepth(1);
    const core = this.add.circle(0, 0, 38, 0xffd166);
    core.setStrokeStyle(4, 0xf4a261, 0.9);
    group.add(core);
    this.sunGroup = group;
  }

  createCloud(index) {
    const g = this.add.graphics().setDepth(2);
    g.fillStyle(0xffffff, 0.92);
    g.fillCircle(-30, 6, 18);
    g.fillCircle(-6, -8, 25);
    g.fillCircle(24, -2, 22);
    g.fillRoundedRect(-40, 6, 86, 18, 9);
    g.setScale(0.76 + (index % 2) * 0.22);
    return { node: g, speed: 14 + index * 4, xNorm: (index * 0.3) % 1.15 - 0.1, yFactor: 0.16 + (index % 3) * 0.08 };
  }

  createTree(index) {
    const container = this.add.container(0, 0).setDepth(3);
    const trunk = this.add.graphics();
    trunk.fillStyle(0x7f4f24, 1);
    trunk.lineStyle(3, 0x1b1b1b, 1);
    trunk.fillRoundedRect(-8, -50, 16, 52, 4);
    trunk.strokeRoundedRect(-8, -50, 16, 52, 4);

    const canopy = this.add.graphics();
    canopy.fillStyle(index % 2 === 0 ? 0x2d6a4f : 0x40916c, 1);
    canopy.lineStyle(3, 0x1b1b1b, 1);
    canopy.fillCircle(0, -64, 30);
    canopy.strokeCircle(0, -64, 30);
    canopy.fillStyle(0x52b788, 1);
    canopy.fillCircle(-10, -72, 16);

    container.add([trunk, canopy]);
    return { node: container, canopy, xNorm: [0.06, 0.25, 0.44, 0.72, 0.93][index], index };
  }

  drawWorld(width, height) {
    const g = this.worldGraphics;
    g.clear();

    const horizonY = height * 0.56;
    const roadTopY = height * 0.73;
    this.horizonY = horizonY;
    this.roadTopY = roadTopY;

    const skyColors = [0x4cc9f0, 0x72d6f5, 0xa8e6f7, 0xdcf7e8, 0xfff3c4];
    const bandH = horizonY / skyColors.length;
    skyColors.forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillRect(0, i * bandH, width, bandH + 2);
    });

    // Hills
    g.fillStyle(0x74c69d, 1);
    g.beginPath();
    g.moveTo(0, horizonY + 18);
    for (let x = 0; x <= width + 80; x += 80) {
      g.lineTo(x, horizonY - 24 + Math.sin((x / width) * Math.PI * 3.1) * 22);
    }
    g.lineTo(width, horizonY + 18);
    g.closePath();
    g.fillPath();

    // Paddy & mustard fields
    g.fillStyle(0x52b788, 1);
    g.fillRect(0, horizonY - 4, width, roadTopY - horizonY + 16);
    g.fillStyle(0xf4c430, 0.85);
    g.fillRect(0, horizonY + (roadTopY - horizonY) * 0.42, width, (roadTopY - horizonY) * 0.24);

    // Road foreground
    g.fillStyle(0x2d6a4f, 1);
    g.fillRect(0, roadTopY - 12, width, height - roadTopY + 16);
    g.fillStyle(0xd4a373, 1);
    g.fillRect(0, roadTopY + 8, width, height - roadTopY);
    g.fillStyle(0x5c677d, 1);
    g.fillRect(0, roadTopY + 24, width, (height - roadTopY) * 0.64);

    g.fillStyle(0xf4c430, 0.92);
    const dashY = roadTopY + 24 + (height - roadTopY) * 0.32;
    for (let x = -20; x < width + 40; x += 64) {
      g.fillRoundedRect(x, dashY - 4, 34, 8, 4);
    }
  }

  layout(width, height) {
    this.drawWorld(width, height);

    if (this.sunGroup) {
      this.sunGroup.setPosition(width * 0.84, height * 0.22);
      this.sunGroup.setScale(0.76);
    }

    this.trees.forEach((tree) => {
      tree.node.setPosition(width * tree.xNorm, this.horizonY + 16);
      tree.node.setScale(0.72);
    });

    if (this.distantCar) {
      this.distantCar.setScale(0.36);
      this.distantCar.y = this.roadTopY + 12;
    }

    if (this.booth) {
      this.booth.setPosition(width * 0.76, this.roadTopY + 34).setScale(0.62);
    }

    if (this.playerAnim) {
      this.playerAnim.setBaseTransform(width * 0.22, height * 0.94, 0.72);
    }
  }

  update(_time, delta) {
    const dt = delta / 1000;
    this.elapsedTime += dt;
    const { width, height } = this.getViewSize();

    this.clouds.forEach((cloud) => {
      cloud.xNorm += (cloud.speed * dt) / Math.max(width, 400);
      if (cloud.xNorm > 1.18) cloud.xNorm = -0.18;
      cloud.node.setPosition(cloud.xNorm * width, cloud.yFactor * height);
    });

    this.trees.forEach((tree) => {
      tree.canopy.setRotation(Math.sin(this.elapsedTime * 1.5 + tree.index) * 0.035);
    });

    // Distant Apa car gently creeps closer to the checkpoint based on progress/time
    if (this.distantCar) {
      const targetProgress = 1 - Math.max(0, this.timeLeft) / MISSION_1_CONFIG.durationSeconds;
      const desiredX = Phaser.Math.Linear(-60, width * 0.62, Phaser.Math.Clamp(targetProgress, 0, 1));
      this.distantCar.x = Phaser.Math.Linear(this.distantCar.x, desiredX, Math.min(1, dt * 1.8));
      this.distantCar.setRotation(Math.sin(this.elapsedTime * 6) * 0.025);
    }
  }
}
