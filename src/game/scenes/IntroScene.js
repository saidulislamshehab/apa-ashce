import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { CharacterAnimator } from '../entities/CharacterAnimator';
import { AudioManager, playCelebrate, playHorn, playNewsAlert, playPop, playWhistle } from '../../utils/audio';

/**
 * Opening cinematic scene (~6.5 seconds, skippable anytime).
 * Introduces the storyline: Apa approaching the fictional border checkpoint
 * in a cartoon VIP vehicle, breaking news alert, humorous NPC reactions,
 * and the main player jumping in ready for the upcoming mission.
 */
export class IntroScene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.INTRO);
    this.worldGraphics = null;
    this.clouds = [];
    this.trees = [];
    this.booth = null;
    this.barrierPivot = null;
    this.apaCar = null;
    this.player = null;
    this.guardNpc = null;
    this.villagerNpc = null;
    this.animators = [];
    this.timers = [];
    this.phase = 'rural';
    this.elapsedTime = 0;
    this.horizonY = 0;
    this.roadTopY = 0;
    this.skipped = false;
  }

  preload() {
    this.load.svg('apa-vehicle', 'assets/sprites/apa-vehicle.svg', { width: 320, height: 210 });
    this.load.svg('player', 'assets/characters/player-character.svg', { width: 260, height: 320 });
    this.load.svg('guard-mama', 'assets/characters/guard-mama.svg', { width: 260, height: 320 });
    this.load.svg('villager', 'assets/characters/npc-villager.svg', { width: 240, height: 300 });
    this.load.svg('checkpoint', 'assets/sprites/border-checkpoint.svg', { width: 320, height: 260 });
  }

  create() {
    this.setupLifecycleCleanup();

    this.elapsedTime = 0;
    this.phase = 'rural';
    this.skipped = false;
    this.clouds = [];
    this.trees = [];
    this.animators = [];
    this.timers = [];

    const { width, height } = this.getViewSize();

    this.worldGraphics = this.add.graphics().setDepth(0);
    this.createSun(width, height);

    for (let i = 0; i < 4; i += 1) {
      this.clouds.push(this.createCloud(i));
    }

    for (let i = 0; i < 5; i += 1) {
      this.trees.push(this.createTree(i));
    }

    // Checkpoint booth & boom barrier
    this.booth = this.add.image(0, 0, 'checkpoint').setOrigin(0.5, 0.94).setDepth(5);
    this.barrierPivot = this.createBarrier();

    // Background NPCs
    this.villagerNpc = this.add.image(0, 0, 'villager').setOrigin(0.5, 0.94).setDepth(7);
    this.guardNpc = this.add.image(0, 0, 'guard-mama').setOrigin(0.5, 0.94).setDepth(7);

    // Apa in her comical cartoon VIP vehicle
    this.apaCar = this.add.image(0, 0, 'apa-vehicle').setOrigin(0.5, 0.92).setDepth(10);

    // Friendly Bangladeshi Main Player
    this.player = this.add.image(0, 0, 'player').setOrigin(0.5, 0.94).setDepth(11);

    // Reusable character animators
    this.villagerAnim = new CharacterAnimator(this, this.villagerNpc);
    this.guardAnim = new CharacterAnimator(this, this.guardNpc);
    this.playerAnim = new CharacterAnimator(this, this.player);
    this.animators.push(this.villagerAnim, this.guardAnim, this.playerAnim);

    this.layout(width, height, true);

    // Listen for skip, replay, return menu & start mission events
    const onSkip = () => this.skipToReady();
    const onReplay = () => this.transitionTo(SCENE_KEYS.INTRO);
    const onReturnMenu = () => this.transitionTo(SCENE_KEYS.MENU);
    const onStartMission = () => this.transitionTo(SCENE_KEYS.MISSION_1);

    EventBus.on(EVENTS.INTRO_SKIP, onSkip);
    EventBus.on(EVENTS.INTRO_REPLAY, onReplay);
    EventBus.on(EVENTS.RETURN_TO_MENU, onReturnMenu);
    EventBus.on(EVENTS.START_MISSION_1, onStartMission);

    this.registerCleanup(() => {
      EventBus.off(EVENTS.INTRO_SKIP, onSkip);
      EventBus.off(EVENTS.INTRO_REPLAY, onReplay);
      EventBus.off(EVENTS.RETURN_TO_MENU, onReturnMenu);
      EventBus.off(EVENTS.START_MISSION_1, onStartMission);
      this.clearTimers();
      this.animators.forEach((anim) => anim.destroy());
      this.animators = [];
    });

    this.enableResizeHandler((gameSize) => {
      this.layout(gameSize.width, gameSize.height, false);
    });

    // Smooth camera fade-in
    this.cameras.main.fadeIn(320, 76, 201, 240);

    // Kick off the 6.5s comedic cinematic sequence
    this.runCinematic();

    EventBus.emit(EVENTS.GAME_READY, { scene: SCENE_KEYS.INTRO });
  }

  schedule(delayMs, callback) {
    const timer = this.time.delayedCall(delayMs, callback);
    this.timers.push(timer);
    return timer;
  }

  clearTimers() {
    while (this.timers.length > 0) {
      const t = this.timers.pop();
      if (t) t.remove(false);
    }
  }

  runCinematic() {
    const { width } = this.getViewSize();
    const isMobile = width < 640;

    // Beat 1 (0.0s): Calm rural checkpoint — NPCs casually idling & walking
    EventBus.emit(EVENTS.INTRO_PHASE, { phase: 'rural' });
    this.villagerAnim.play('walk');
    this.guardAnim.play('idle');

    // Place Apa's car off-screen left & Main Player off-screen right
    this.apaCar.x = -220;
    this.player.x = width + 220;

    // Beat 2 (1.1s): Apa's comical VIP vehicle approaches with horn & dust puffs!
    this.schedule(1100, () => {
      if (this.skipped) return;
      this.phase = 'approach';
      EventBus.emit(EVENTS.INTRO_PHASE, { phase: 'approach' });
      AudioManager.playSfx('engine-putt', { volume: 0.75 });
      AudioManager.playMeme('dramatic', { volume: 0.85 });
      playHorn();

      const carTargetX = width * 0.28;
      this.tweens.add({
        targets: this.apaCar,
        x: carTargetX,
        duration: 1800,
        ease: 'Back.easeOut',
      });

      // Comical trailing exhaust puffs as the VIP car zooms in
      for (let i = 0; i < 6; i += 1) {
        this.schedule(i * 220, () => {
          if (this.skipped || !this.apaCar) return;
          const puff = this.add.circle(
            this.apaCar.x - this.apaCar.displayWidth * 0.42,
            this.apaCar.y - 16,
            Phaser.Math.Between(7, 12),
            0xffffff,
            0.78
          );
          puff.setDepth(9);
          this.tweens.add({
            targets: puff,
            x: puff.x - 42,
            y: puff.y - 18,
            scale: 1.5,
            alpha: 0,
            duration: 480,
            onComplete: () => puff.destroy(),
          });
        });
      }

      // Comical bouncy suspension wobble while driving
      this.carBounceTween = this.tweens.add({
        targets: this.apaCar,
        angle: { from: -2.2, to: 2.2 },
        scaleY: { from: this.apaCar.scaleY, to: this.apaCar.scaleY * 0.95 },
        duration: 140,
        yoyo: true,
        repeat: 12,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          if (this.apaCar) this.apaCar.setAngle(0);
        },
      });
    });

    // Beat 3 (2.4s): Breaking News alert + NPCs react with Surprise (!)
    this.schedule(2400, () => {
      if (this.skipped) return;
      this.phase = 'news';
      EventBus.emit(EVENTS.INTRO_PHASE, { phase: 'news' });
      AudioManager.playMeme('news', { volume: 0.85 });
      AudioManager.speak('ব্রেকিং নিউজ! আপা আসছে!', { pitch: 1.05, rate: 1.05 });

      this.guardAnim.play('surprise');
      this.time.delayedCall(180, () => {
        if (!this.skipped && this.villagerAnim) {
          playPop();
          this.villagerAnim.play('surprise');
        }
      });
    });

    // Beat 4 (3.9s): Villager looks confused (?) while barrier slams down!
    this.schedule(3900, () => {
      if (this.skipped) return;
      playWhistle();
      this.villagerAnim.play('confusion');

      this.tweens.add({
        targets: this.barrierPivot,
        angle: 0,
        duration: 300,
        ease: 'Bounce.easeOut',
      });
    });

    // Beat 5 (4.7s): Main Player runs in, leaps heroically, and celebrates!
    this.schedule(4700, () => {
      if (this.skipped) return;
      this.phase = 'hero';
      const playerTargetX = isMobile ? width * 0.72 : width * 0.67;

      this.playerAnim.play('run');
      this.tweens.add({
        targets: this.player,
        x: playerTargetX,
        duration: 680,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (this.skipped) return;
          this.playerAnim.play('jump', {
            height: 76,
            duration: 440,
            onComplete: () => {
              if (this.skipped) return;
              playCelebrate();
              this.playerAnim.play('celebration');
            },
          });
        },
      });
    });

    // Beat 6 (6.3s): Show mission prompt & "মিশন শুরু করুন" button!
    this.schedule(6300, () => {
      if (this.skipped) return;
      this.phase = 'ready';
      EventBus.emit(EVENTS.INTRO_PHASE, { phase: 'ready' });
    });
  }

  skipToReady() {
    if (this.skipped) return;
    this.skipped = true;
    this.clearTimers();

    const { width } = this.getViewSize();
    const isMobile = width < 640;

    if (this.carBounceTween) this.carBounceTween.stop();
    this.tweens.killTweensOf(this.apaCar);
    this.tweens.killTweensOf(this.player);

    this.apaCar.x = isMobile ? width * 0.28 : width * 0.27;
    this.apaCar.setAngle(0);
    this.player.x = isMobile ? width * 0.72 : width * 0.67;
    this.barrierPivot.setAngle(0);

    this.villagerAnim.play('confusion', { showBadge: false });
    this.guardAnim.play('idle');
    this.playerAnim.play('celebration', { showConfetti: true });

    this.phase = 'ready';
    EventBus.emit(EVENTS.INTRO_PHASE, { phase: 'ready' });
  }

  createSun(width, height) {
    const group = this.add.container(width * 0.84, height * 0.16).setDepth(1);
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
    g.setScale(0.75 + (index % 2) * 0.2);
    return { node: g, speed: 14 + index * 4, xNorm: (index * 0.29) % 1.15 - 0.1, yFactor: 0.11 + (index % 3) * 0.08 };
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
    return { node: container, canopy, xNorm: [0.08, 0.26, 0.45, 0.78, 0.93][index], index };
  }

  createBarrier() {
    const pivot = this.add.container(0, 0).setDepth(8);
    const pole = this.add.graphics();
    const poleLen = 200;
    pole.fillStyle(0xffffff, 1);
    pole.lineStyle(4, 0x1b1b1b, 1);
    pole.fillRoundedRect(-poleLen, -8, poleLen + 12, 16, 6);
    for (let x = -poleLen + 14; x < -8; x += 34) {
      pole.fillStyle(0xe63946, 1);
      pole.fillRect(x, -7, 17, 14);
    }
    pole.strokeRoundedRect(-poleLen, -8, poleLen + 12, 16, 6);

    const cap = this.add.graphics();
    cap.fillStyle(0xf4c430, 1);
    cap.lineStyle(3.5, 0x1b1b1b, 1);
    cap.fillCircle(0, 0, 13);
    cap.strokeCircle(0, 0, 13);

    pivot.add([pole, cap]);
    pivot.setAngle(26);
    return pivot;
  }

  drawWorld(width, height) {
    const g = this.worldGraphics;
    g.clear();

    const horizonY = height * 0.54;
    const roadTopY = height * 0.7;
    this.horizonY = horizonY;
    this.roadTopY = roadTopY;

    // Sky gradient bands
    const skyColors = [0x4cc9f0, 0x72d6f5, 0xa8e6f7, 0xdcf7e8, 0xfff3c4];
    const bandH = horizonY / skyColors.length;
    skyColors.forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillRect(0, i * bandH, width, bandH + 2);
    });

    // Rolling green hills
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
    g.fillRect(0, horizonY + (roadTopY - horizonY) * 0.44, width, (roadTopY - horizonY) * 0.22);

    // Foreground road
    g.fillStyle(0x2d6a4f, 1);
    g.fillRect(0, roadTopY - 12, width, height - roadTopY + 16);
    g.fillStyle(0xd4a373, 1);
    g.fillRect(0, roadTopY + 8, width, height - roadTopY);
    g.fillStyle(0x5c677d, 1);
    g.fillRect(0, roadTopY + 24, width, (height - roadTopY) * 0.64);

    // Center dashed stripe
    g.fillStyle(0xf4c430, 0.92);
    const dashY = roadTopY + 24 + (height - roadTopY) * 0.32;
    for (let x = -20; x < width + 40; x += 64) {
      g.fillRoundedRect(x, dashY - 4, 34, 8, 4);
    }
  }

  layout(width, height, initial = false) {
    this.drawWorld(width, height);

    if (this.sunGroup) {
      this.sunGroup.setPosition(width * 0.82, height * 0.22);
      this.sunGroup.setScale(0.76);
    }

    this.trees.forEach((tree) => {
      tree.node.setPosition(width * tree.xNorm, this.horizonY + 16);
      tree.node.setScale(0.74);
    });

    const boothScale = 0.68;
    const bx = width * 0.56;
    const by = this.roadTopY + 18;
    this.booth.setPosition(bx, by).setScale(boothScale);

    this.barrierPivot.setPosition(bx - this.booth.displayWidth * 0.34, by - 36 * boothScale);
    this.barrierPivot.setScale(0.58);

    const npcScale = 0.58;
    this.villagerAnim.setBaseTransform(width * 0.91, this.roadTopY + 46, npcScale);
    this.guardAnim.setBaseTransform(width * 0.34, this.roadTopY + 46, npcScale);

    const carScale = 0.72;
    this.apaCar.setScale(carScale);
    this.apaCar.y = this.roadTopY + 148;
    if (!initial && (this.phase === 'news' || this.phase === 'hero' || this.phase === 'ready')) {
      this.apaCar.x = width * 0.28;
    }

    const playerScale = 0.74;
    this.playerAnim.setBaseTransform(
      initial ? width + 220 : width * 0.72,
      this.roadTopY + 158,
      playerScale
    );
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
      tree.canopy.setRotation(Math.sin(this.elapsedTime * 1.6 + tree.index) * 0.035);
    });
  }
}
