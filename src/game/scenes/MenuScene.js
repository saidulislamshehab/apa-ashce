import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { AudioManager, playBoing, playWhistle } from '../../utils/audio';

const APA_QUIPS = [
  'যাইতে দাও মামা!',
  'আপা আসছে!',
  'ভিআইপি আইছে!',
  'স্যুটকেস অনেক ভারী!',
];

const MAMA_QUIPS = [
  'মামা, খেলা শুরু!',
  'থাম! পাসপোর্ট কই?',
  'নো এন্ট্রি আপা!',
  'সাবাশ বাঙালি!',
];

/**
 * Animated Bangladesh rural border checkpoint menu scene.
 * Purely visual & interactive arcade atmosphere — no gameplay missions yet.
 */
export class MenuScene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.MENU);
    this.worldGraphics = null;
    this.sunGroup = null;
    this.clouds = [];
    this.birds = [];
    this.trees = [];
    this.bunting = null;
    this.booth = null;
    this.barrierPivot = null;
    this.apa = null;
    this.mama = null;
    this.rickshaw = null;
    this.speechBubble = null;
    this.speechTimer = null;
    this.elapsedTime = 0;
    this.barrierClosed = false;
    this.apaQuipIndex = 0;
    this.mamaQuipIndex = 0;
    this.rickshawDir = 1;
    this.rickshawSpeed = 48;
    this.horizonY = 0;
    this.roadTopY = 0;
    this.roadBottomY = 0;
  }

  preload() {
    this.load.svg('apa', 'assets/characters/apa-character.svg', { width: 280, height: 280 });
    this.load.svg('guard-mama', 'assets/characters/guard-mama.svg', { width: 260, height: 320 });
    this.load.svg('checkpoint', 'assets/sprites/border-checkpoint.svg', { width: 320, height: 260 });
    this.load.svg('rickshaw', 'assets/sprites/rickshaw-prop.svg', { width: 180, height: 120 });
  }

  create() {
    this.setupLifecycleCleanup();

    this.elapsedTime = 0;
    this.clouds = [];
    this.birds = [];
    this.trees = [];

    const { width, height } = this.getViewSize();

    // Dynamic layered background graphics
    this.worldGraphics = this.add.graphics().setDepth(0);

    // Sun & rotating cartoon rays
    this.createSun();

    // Puffy drifting clouds
    for (let i = 0; i < 5; i += 1) {
      this.clouds.push(this.createCloud(i));
    }

    // Distant flapping birds
    for (let i = 0; i < 4; i += 1) {
      this.birds.push(this.createBird(i));
    }

    // Swaying cartoon trees container list
    for (let i = 0; i < 6; i += 1) {
      this.trees.push(this.createTree(i));
    }

    // Cute background cruising rickshaw
    this.rickshaw = this.add.image(width * 0.25, height * 0.68, 'rickshaw').setDepth(4);
    this.rickshaw.setOrigin(0.5, 0.9);

    // Festive bunting across the checkpoint
    this.bunting = this.add.graphics().setDepth(5);

    // Checkpoint booth
    this.booth = this.add.image(width * 0.72, height * 0.68, 'checkpoint').setDepth(6);
    this.booth.setOrigin(0.5, 0.94);

    // Animated red/white striped boom barrier
    this.barrierPivot = this.createBarrier();

    // Expressive cartoon characters
    this.apa = this.add.image(width * 0.22, height * 0.86, 'apa').setDepth(9);
    this.apa.setOrigin(0.5, 0.92);
    this.apa.setInteractive({ useHandCursor: true });

    this.mama = this.add.image(width * 0.78, height * 0.86, 'guard-mama').setDepth(9);
    this.mama.setOrigin(0.5, 0.92);
    this.mama.setInteractive({ useHandCursor: true });

    // Subtle character idle bounce tweens
    const apaIdle = this.tweens.add({
      targets: this.apa,
      scaleY: { from: 1, to: 0.96 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const mamaIdle = this.tweens.add({
      targets: this.mama,
      scaleY: { from: 1, to: 0.97 },
      duration: 1150,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.registerCleanup(() => {
      apaIdle.stop();
      mamaIdle.stop();
    });

    // Character tap humor interactions
    this.apa.on('pointerdown', () => this.triggerApaReaction());
    this.mama.on('pointerdown', () => this.triggerMamaReaction());

    // Listen to React menu Play button to launch the opening cinematic
    const onPlayClicked = () => {
      this.transitionTo(SCENE_KEYS.INTRO);
    };
    EventBus.on(EVENTS.PLAY_CLICKED, onPlayClicked);
    this.registerCleanup(() => EventBus.off(EVENTS.PLAY_CLICKED, onPlayClicked));

    // Speech bubble container (reused for character quips)
    this.speechBubble = this.add.container(0, 0).setDepth(20).setVisible(false);

    // Responsive layout
    this.layout(width, height);
    this.enableResizeHandler((gameSize) => {
      this.layout(gameSize.width, gameSize.height);
    });

    // Clean up speech timer on exit
    this.registerCleanup(() => {
      if (this.speechTimer) {
        this.speechTimer.remove(false);
        this.speechTimer = null;
      }
    });

    EventBus.emit(EVENTS.GAME_READY, {
      scene: SCENE_KEYS.MENU,
      width: Math.round(width),
      height: Math.round(height),
    });
  }

  createSun() {
    const group = this.add.container(0, 0).setDepth(1);
    const rays = this.add.graphics();
    rays.fillStyle(0xffe066, 0.25);
    const rayCount = 12;
    for (let i = 0; i < rayCount; i += 1) {
      const a1 = (i * Math.PI * 2) / rayCount;
      const a2 = a1 + Math.PI / rayCount * 0.55;
      rays.beginPath();
      rays.moveTo(0, 0);
      rays.lineTo(Math.cos(a1) * 115, Math.sin(a1) * 115);
      rays.lineTo(Math.cos(a2) * 115, Math.sin(a2) * 115);
      rays.closePath();
      rays.fillPath();
    }

    const core = this.add.circle(0, 0, 42, 0xffd166);
    core.setStrokeStyle(4, 0xf4a261, 0.9);
    const highlight = this.add.circle(-12, -12, 12, 0xfff3b0, 0.7);

    group.add([rays, core, highlight]);

    const raySpin = this.tweens.add({
      targets: rays,
      angle: 360,
      duration: 28000,
      repeat: -1,
    });
    this.registerCleanup(() => raySpin.stop());

    this.sunGroup = group;
  }

  createCloud(index) {
    const g = this.add.graphics().setDepth(2);
    const scale = 0.72 + (index % 3) * 0.22;
    g.fillStyle(0xffffff, 0.93);
    g.fillCircle(-34, 6, 20);
    g.fillCircle(-8, -8, 28);
    g.fillCircle(24, -2, 24);
    g.fillCircle(44, 10, 16);
    g.fillRoundedRect(-44, 6, 98, 20, 10);
    g.setScale(scale);

    return {
      node: g,
      speed: 12 + (index % 4) * 5,
      yFactor: 0.1 + (index % 3) * 0.085,
      xNorm: (index * 0.24) % 1.2 - 0.1,
    };
  }

  createBird(index) {
    const g = this.add.graphics().setDepth(2);
    return {
      node: g,
      xNorm: (index * 0.28 + 0.15) % 1.2,
      yFactor: 0.14 + (index % 2) * 0.09,
      speed: 26 + index * 6,
      phase: index * 1.4,
    };
  }

  createTree(index) {
    const container = this.add.container(0, 0).setDepth(3);
    const isPalm = index % 2 === 0;

    if (isPalm) {
      const trunk = this.add.graphics();
      trunk.lineStyle(12, 0x1b1b1b, 1);
      trunk.lineBetween(0, 0, -6, -98);
      trunk.lineStyle(7, 0x8d5524, 1);
      trunk.lineBetween(0, 0, -6, -98);

      const canopy = this.add.container(-6, -98);
      const leaves = this.add.graphics();
      const leafAngles = [-2.5, -1.8, -1.0, -0.35, 0.35, 1.0];
      leafAngles.forEach((angle, i) => {
        leaves.fillStyle(i % 2 === 0 ? 0x2d6a4f : 0x40916c, 1);
        leaves.lineStyle(3, 0x1b1b1b, 1);
        leaves.beginPath();
        leaves.moveTo(0, 0);
        const ex = Math.cos(angle) * 48;
        const ey = Math.sin(angle) * 28 + 18;
        leaves.lineTo(ex * 0.55, ey - 16);
        leaves.lineTo(ex, ey);
        leaves.lineTo(ex * 0.55, ey - 4);
        leaves.closePath();
        leaves.fillPath();
        leaves.strokePath();
      });
      // Tiny coconuts
      leaves.fillStyle(0x6f4518, 1);
      leaves.fillCircle(-5, 6, 6);
      leaves.fillCircle(5, 7, 6);
      canopy.add(leaves);

      container.add([trunk, canopy]);
      return { node: container, canopy, index, xNorm: [0.06, 0.24, 0.42, 0.58, 0.84, 0.94][index], isPalm: true };
    }

    // Lush round cartoon mango tree
    const trunk = this.add.graphics();
    trunk.fillStyle(0x7f4f24, 1);
    trunk.lineStyle(3.5, 0x1b1b1b, 1);
    trunk.fillRoundedRect(-10, -56, 20, 58, 5);
    trunk.strokeRoundedRect(-10, -56, 20, 58, 5);

    const canopy = this.add.container(0, -70);
    const bush = this.add.graphics();
    bush.fillStyle(0x2d6a4f, 1);
    bush.lineStyle(3.5, 0x1b1b1b, 1);
    bush.fillCircle(0, -10, 34);
    bush.strokeCircle(0, -10, 34);
    bush.fillStyle(0x40916c, 1);
    bush.fillCircle(-24, 6, 22);
    bush.fillCircle(24, 8, 22);
    bush.fillStyle(0x52b788, 1);
    bush.fillCircle(-8, -18, 18);
    // Tiny yellow mangoes
    bush.fillStyle(0xf4c430, 1);
    bush.fillCircle(-12, -2, 4.5);
    bush.fillCircle(14, -8, 4.5);
    bush.fillCircle(6, 10, 4.5);
    canopy.add(bush);

    container.add([trunk, canopy]);
    return { node: container, canopy, index, xNorm: [0.06, 0.24, 0.42, 0.58, 0.84, 0.94][index], isPalm: false };
  }

  createBarrier() {
    const pivot = this.add.container(0, 0).setDepth(7);

    // Barrier pole with red/white cartoon stripes
    const pole = this.add.graphics();
    const poleLen = 220;
    pole.fillStyle(0xffffff, 1);
    pole.lineStyle(4, 0x1b1b1b, 1);
    pole.fillRoundedRect(-poleLen, -8, poleLen + 14, 16, 6);
    for (let x = -poleLen + 14; x < -8; x += 36) {
      pole.fillStyle(0xe63946, 1);
      pole.fillRect(x, -7, 18, 14);
    }
    pole.strokeRoundedRect(-poleLen, -8, poleLen + 14, 16, 6);

    // Pivot hinge cap
    const basePost = this.add.graphics();
    basePost.fillStyle(0xf4c430, 1);
    basePost.lineStyle(3.5, 0x1b1b1b, 1);
    basePost.fillCircle(0, 0, 14);
    basePost.strokeCircle(0, 0, 14);
    basePost.fillStyle(0x1b1b1b, 1);
    basePost.fillCircle(0, 0, 5);

    pivot.add([pole, basePost]);
    pivot.setAngle(14);
    return pivot;
  }

  triggerApaReaction(silent = false) {
    if (!this.apa) return;
    if (!silent) {
      AudioManager.playSfx('stomp');
      AudioManager.playMeme('dramatic', { volume: 0.65, cooldownMs: 900 });
    }

    const baseScale = this.apa.getData('baseScale') || 1;
    const baseY = this.apa.getData('baseY') || this.apa.y;
    this.tweens.killTweensOf(this.apa);
    this.apa.setScale(baseScale).setAngle(0).setY(baseY);

    // Comedic grumpy foot stomp + rapid head/body shake!
    this.tweens.add({
      targets: this.apa,
      y: baseY - 18,
      scaleX: baseScale * 1.12,
      scaleY: baseScale * 0.86,
      angle: { from: -7, to: 7 },
      duration: 95,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.apa) return;
        this.apa.setY(baseY).setAngle(0);
        // Little grumpy dust puff at feet after stomp
        for (let i = 0; i < 3; i += 1) {
          const puff = this.add.circle(
            this.apa.x + Phaser.Math.Between(-34, 34),
            baseY - 6,
            Phaser.Math.Between(6, 10),
            0xffffff,
            0.78
          );
          puff.setDepth(8);
          this.tweens.add({
            targets: puff,
            x: puff.x + Phaser.Math.Between(-24, 24),
            y: puff.y - 16,
            scale: 0.2,
            alpha: 0,
            duration: 340,
            onComplete: () => puff.destroy(),
          });
        }
        this.tweens.add({
          targets: this.apa,
          scaleY: { from: baseScale, to: baseScale * 0.95 },
          duration: 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });

    const quip = APA_QUIPS[this.apaQuipIndex % APA_QUIPS.length];
    this.apaQuipIndex += 1;
    if (!silent) AudioManager.speak(quip, { pitch: 0.9, rate: 0.95 });
    this.showSpeechBubble(this.apa.x + 12, this.apa.y - this.apa.displayHeight * 1.02, quip, '#f4c430');
  }

  triggerMamaReaction(silent = false) {
    if (!this.mama) return;
    if (!silent) playWhistle();

    this.barrierClosed = !this.barrierClosed;
    const baseScale = this.mama.getData('baseScale') || 1;

    this.tweens.add({
      targets: this.barrierPivot,
      angle: this.barrierClosed ? 0 : 28,
      duration: 280,
      ease: 'Bounce.easeOut',
    });

    this.tweens.killTweensOf(this.mama);
    this.mama.setScale(baseScale);
    this.tweens.add({
      targets: this.mama,
      scaleX: baseScale * 1.09,
      scaleY: baseScale * 0.9,
      duration: 100,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.mama,
          scaleY: { from: baseScale, to: baseScale * 0.97 },
          duration: 1150,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      },
    });

    const quip = MAMA_QUIPS[this.mamaQuipIndex % MAMA_QUIPS.length];
    this.mamaQuipIndex += 1;
    if (!silent) {
      AudioManager.playSfx('rickshaw-bell', { volume: 0.45, cooldownMs: 800 });
      AudioManager.speak(quip, { pitch: 1.08, rate: 1.05 });
    }
    this.showSpeechBubble(this.mama.x - 16, this.mama.y - this.mama.displayHeight * 0.98, quip, '#ffffff');
  }

  showSpeechBubble(x, y, text, bgColor = '#ffffff') {
    if (!this.speechBubble) return;
    const { width } = this.getViewSize();

    this.speechBubble.removeAll(true);

    const label = this.add
      .text(0, 0, text, {
        fontFamily: "'Baloo Da 2', 'Hind Siliguri', 'Noto Sans Bengali', system-ui, sans-serif",
        fontSize: width < 480 ? '15px' : '18px',
        fontStyle: 'bold',
        color: '#1b1b1b',
        align: 'center',
      })
      .setOrigin(0.5);

    const padX = 14;
    const padY = 8;
    const bw = label.width + padX * 2;
    const bh = label.height + padY * 2;

    const bubble = this.add.graphics();
    const fillHex = Phaser.Display.Color.HexStringToColor(bgColor).color;
    bubble.fillStyle(fillHex, 1);
    bubble.lineStyle(3.5, 0x1b1b1b, 1);
    bubble.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
    bubble.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
    // Tail triangle
    bubble.fillTriangle(-8, bh / 2 - 2, 8, bh / 2 - 2, 0, bh / 2 + 12);
    bubble.lineBetween(-8, bh / 2, 0, bh / 2 + 12);
    bubble.lineBetween(8, bh / 2, 0, bh / 2 + 12);

    this.speechBubble.add([bubble, label]);

    const clampedX = Phaser.Math.Clamp(x, bw / 2 + 12, width - bw / 2 - 12);
    const clampedY = Math.max(bh / 2 + 64, y);
    this.speechBubble.setPosition(clampedX, clampedY);
    this.speechBubble.setScale(0.4);
    this.speechBubble.setAlpha(1);
    this.speechBubble.setVisible(true);

    this.tweens.add({
      targets: this.speechBubble,
      scale: 1,
      duration: 180,
      ease: 'Back.easeOut',
    });

    if (this.speechTimer) {
      this.speechTimer.remove(false);
    }
    this.speechTimer = this.time.delayedCall(2200, () => {
      if (!this.speechBubble) return;
      this.tweens.add({
        targets: this.speechBubble,
        alpha: 0,
        scale: 0.7,
        duration: 220,
        onComplete: () => this.speechBubble && this.speechBubble.setVisible(false),
      });
    });
  }

  drawWorld(width, height) {
    const g = this.worldGraphics;
    g.clear();

    // True 9:16 portrait composition:
    // Upper sky (0 - 440): bright room for logo + title + tagline
    // Mid landscape (440 - 610): hills, paddy & mustard fields, swaying trees, checkpoint
    // Lower road & grass (610 - 960): rich stage for characters & thumb-reach buttons
    const horizonY = height * 0.48;
    const roadTopY = height * 0.62;
    const roadBottomY = height * 0.84;
    this.horizonY = horizonY;
    this.roadTopY = roadTopY;
    this.roadBottomY = roadBottomY;

    // 1. Vibrant Bangladesh morning sky gradient bands
    const skyColors = [0x4cc9f0, 0x72d6f5, 0xa8e6f7, 0xdcf7e8, 0xfff3c4];
    const bandH = horizonY / skyColors.length;
    skyColors.forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillRect(0, i * bandH, width, bandH + 2);
    });

    // 2. Distant soft green rural hills
    g.fillStyle(0x74c69d, 1);
    g.beginPath();
    g.moveTo(0, horizonY + 20);
    g.lineTo(0, horizonY - 26);
    for (let x = 0; x <= width + 60; x += 60) {
      const wave = Math.sin((x / width) * Math.PI * 2.4) * 24;
      g.lineTo(x, horizonY - 24 + wave);
    }
    g.lineTo(width, horizonY + 20);
    g.closePath();
    g.fillPath();

    // 3. Lush green paddy fields
    g.fillStyle(0x52b788, 1);
    g.fillRect(0, horizonY - 6, width, roadTopY - horizonY + 18);

    // 4. Cheerful yellow mustard field strip (shorisha khet!)
    g.fillStyle(0xf4c430, 0.88);
    g.fillRect(0, horizonY + (roadTopY - horizonY) * 0.4, width, (roadTopY - horizonY) * 0.28);
    g.fillStyle(0xffe066, 0.92);
    for (let i = 0; i < 20; i += 1) {
      const dx = (i * 59) % width;
      const dy = horizonY + (roadTopY - horizonY) * (0.43 + ((i * 17) % 20) / 100);
      g.fillCircle(dx, dy, 3);
    }

    // 5. Midground grass strip + asphalt border road
    g.fillStyle(0x2d6a4f, 1);
    g.fillRect(0, roadTopY - 12, width, height - roadTopY + 16);

    g.fillStyle(0xd4a373, 1);
    g.fillRect(0, roadTopY + 6, width, roadBottomY - roadTopY + 8);

    g.fillStyle(0x5c677d, 1);
    g.fillRect(0, roadTopY + 20, width, roadBottomY - roadTopY - 18);

    // Yellow dashed center divider
    g.fillStyle(0xf4c430, 0.92);
    const dashY = roadTopY + 20 + (roadBottomY - roadTopY - 18) * 0.52;
    for (let x = 8; x < width; x += 62) {
      g.fillRoundedRect(x, dashY - 4, 34, 8, 4);
    }

    // Wooden fence along top road shoulder
    const fenceY = roadTopY + 4;
    g.fillStyle(0x8d5524, 1);
    g.lineStyle(2, 0x1b1b1b, 0.7);
    g.fillRect(0, fenceY - 22, width, 5);
    g.fillRect(0, fenceY - 10, width, 5);
    for (let x = 16; x < width; x += 58) {
      g.fillRoundedRect(x, fenceY - 30, 8, 32, 2);
      g.strokeRoundedRect(x, fenceY - 30, 8, 32, 2);
    }

    // Rich dark-green foreground lawn under the Play buttons
    g.fillStyle(0x1b4332, 1);
    g.fillRect(0, roadBottomY, width, height - roadBottomY + 4);
    g.fillStyle(0x2d6a4f, 1);
    g.fillRect(0, roadBottomY, width, 16);
  }

  drawBunting(width, height) {
    const g = this.bunting;
    g.clear();

    const startX = width * 0.14;
    const endX = width * 0.86;
    const startY = height * 0.37;
    const endY = height * 0.37;
    const count = 8;
    const colors = [0x006a4e, 0xe63946, 0xf4c430];

    g.lineStyle(3, 0x1b1b1b, 0.85);
    g.beginPath();
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      const x = Phaser.Math.Linear(startX, endX, t);
      const sag = Math.sin(t * Math.PI) * 28;
      const y = Phaser.Math.Linear(startY, endY, t) + sag;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();

    for (let i = 0; i < count; i += 1) {
      const t1 = i / count;
      const t2 = (i + 1) / count;
      const x1 = Phaser.Math.Linear(startX, endX, t1);
      const y1 = Phaser.Math.Linear(startY, endY, t1) + Math.sin(t1 * Math.PI) * 28;
      const x2 = Phaser.Math.Linear(startX, endX, t2);
      const y2 = Phaser.Math.Linear(startY, endY, t2) + Math.sin(t2 * Math.PI) * 28;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2 + 20;

      g.fillStyle(colors[i % colors.length], 1);
      g.lineStyle(2, 0x1b1b1b, 0.9);
      g.fillTriangle(x1, y1, x2, y2, mx, my);
      g.strokeTriangle(x1, y1, x2, y2, mx, my);
    }
  }

  layout(width, height) {
    this.drawWorld(width, height);
    this.drawBunting(width, height);

    if (this.sunGroup) {
      this.sunGroup.setPosition(width * 0.82, height * 0.28);
      this.sunGroup.setScale(0.76);
    }

    // Swaying trees framing the mid rural landscape
    this.trees.forEach((tree) => {
      tree.node.setPosition(width * tree.xNorm, this.horizonY + 18);
      tree.node.setScale(0.76);
    });

    // Rickshaw cruising across the road edge
    if (this.rickshaw) {
      this.rickshaw.setScale(0.46);
      this.rickshaw.y = this.roadTopY + 18;
    }

    // Centered CHECKPOST booth & proportional boom barrier
    if (this.booth) {
      const boothScale = 0.68;
      this.booth.setScale(boothScale);
      const bx = width * 0.5;
      const by = this.roadTopY + 26;
      this.booth.setPosition(bx, by);

      if (this.barrierPivot) {
        this.barrierPivot.setScale(0.56);
        this.barrierPivot.setPosition(bx - this.booth.displayWidth * 0.34, by - 36 * boothScale);
      }
    }

    // Apa (left) & Guard Mama (right) cleanly framed in the middle showcase window!
    // Feet rest solidly at y=690, leaving generous room for the Play buttons below (y=720-900).
    const charScale = 0.72;
    if (this.apa) {
      const apaScale = 0.68;
      this.apa.setData('baseScale', apaScale);
      this.apa.setData('baseY', height * 0.725);
      this.apa.setScale(apaScale);
      this.apa.setPosition(width * 0.24, height * 0.725);
    }

    if (this.mama) {
      this.mama.setData('baseScale', charScale);
      this.mama.setScale(charScale);
      this.mama.setPosition(width * 0.78, height * 0.73);
    }
  }

  update(_time, delta) {
    const dt = delta / 1000;
    this.elapsedTime += dt;
    const { width, height } = this.getViewSize();

    // Drift clouds gently across sky
    this.clouds.forEach((cloud) => {
      cloud.xNorm += (cloud.speed * dt) / Math.max(width, 400);
      if (cloud.xNorm > 1.18) {
        cloud.xNorm = -0.18;
      }
      cloud.node.setPosition(cloud.xNorm * width, cloud.yFactor * height);
    });

    // Flapping distant birds
    this.birds.forEach((bird) => {
      bird.xNorm += (bird.speed * dt) / Math.max(width, 400);
      if (bird.xNorm > 1.12) {
        bird.xNorm = -0.12;
      }
      const bx = bird.xNorm * width;
      const by = bird.yFactor * height + Math.sin(this.elapsedTime * 2 + bird.phase) * 8;
      const wing = Math.sin(this.elapsedTime * 9 + bird.phase) * 6;
      bird.node.clear();
      bird.node.lineStyle(2.5, 0x1b4332, 0.78);
      bird.node.beginPath();
      bird.node.moveTo(bx - 10, by + wing);
      bird.node.lineTo(bx, by);
      bird.node.lineTo(bx + 10, by + wing);
      bird.node.strokePath();
    });

    // Gentle breeze swaying trees
    this.trees.forEach((tree) => {
      tree.canopy.setRotation(Math.sin(this.elapsedTime * 1.4 + tree.index) * 0.04);
    });

    // Cruise the colorful rickshaw along the mid-ground road
    if (this.rickshaw) {
      this.rickshaw.x += this.rickshawSpeed * this.rickshawDir * dt;
      this.rickshaw.flipX = this.rickshawDir < 0;
      if (this.rickshaw.x > width + 100) {
        this.rickshawDir = -1;
      } else if (this.rickshaw.x < -100) {
        this.rickshawDir = 1;
      }
    }
  }
}
