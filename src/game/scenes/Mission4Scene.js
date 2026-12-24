import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { CharacterAnimator } from '../entities/CharacterAnimator';
import { MISSION_4_CONFIG } from '../missions/mission4Config';
import { recordMissionComplete } from '../../utils/storage';
import { AudioManager, playCelebrate, playFail, playPop, playWhistle, playWrong } from '../../utils/audio';

/**
 * Mission 4: মিশন ৪: গেটের গণ্ডগোল
 * Humorous malfunctioning checkpoint gate arcade challenge.
 * Tap the illuminated colour/symbol button 8 times within 15 seconds.
 */
export class Mission4Scene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.MISSION_4);
    this.worldGraphics = null;
    this.booth = null;
    this.barrierPivot = null;
    this.gearNode = null;
    this.panelGraphics = null;
    this.meterFill = null;
    this.meterSegments = [];
    this.buttonNodes = [];
    this.activeArrow = null;
    this.player = null;
    this.mama = null;
    this.playerAnim = null;
    this.mamaAnim = null;
    this.speechBubble = null;
    this.speechTimer = null;
    this.countdownEvent = null;
    this.elapsedTime = 0;

    // Gameplay state
    this.status = 'playing'; // 'playing' | 'won' | 'failed'
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_4_CONFIG.durationSeconds;
    this.activeIndex = 0;
    this.meterBounds = { x: 0, y: 0, w: 0, h: 0 };
    this.saidAlmost = false;
    this.barrierTween = null;
  }

  preload() {
    this.load.svg('player', 'assets/characters/player-character.svg', { width: 260, height: 320 });
    this.load.svg('guard-mama', 'assets/characters/guard-mama.svg', { width: 260, height: 320 });
    this.load.svg('checkpoint', 'assets/sprites/border-checkpoint.svg', { width: 320, height: 260 });
  }

  create() {
    this.setupLifecycleCleanup();

    this.status = 'playing';
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_4_CONFIG.durationSeconds;
    this.saidAlmost = false;
    this.elapsedTime = 0;
    this.buttonNodes = [];
    this.meterSegments = [];

    const { width, height } = this.getViewSize();

    this.worldGraphics = this.add.graphics().setDepth(0);
    this.booth = this.add.image(0, 0, 'checkpoint').setOrigin(0.5, 0.94).setDepth(3);
    this.barrierPivot = this.createBarrier();
    this.gearNode = this.createComicGear();

    // Expressive characters framing the gate
    this.player = this.add.image(0, 0, 'player').setOrigin(0.5, 0.94).setDepth(6);
    this.mama = this.add.image(0, 0, 'guard-mama').setOrigin(0.5, 0.94).setDepth(6);
    this.playerAnim = new CharacterAnimator(this, this.player);
    this.mamaAnim = new CharacterAnimator(this, this.mama);
    this.playerAnim.play('idle');
    this.mamaAnim.play('confusion', { showBadge: false });

    // Arcade control panel & progress meter
    this.panelGraphics = this.add.graphics().setDepth(8);
    this.meterFill = this.add.graphics().setDepth(9);
    this.activeArrow = this.createPointerArrow();

    // Speech bubble
    this.speechBubble = this.add.container(0, 0).setDepth(22).setVisible(false);

    // Create the 3 large colourful arcade buttons
    this.createArcadeButtons();

    this.layout(width, height);
    this.enableResizeHandler((gameSize) => this.layout(gameSize.width, gameSize.height));

    // Malfunctioning barrier wobble
    this.startBarrierMalfunction();

    // Overlay events
    const onRetry = () => this.restartMission();
    const onReturnMenu = () => this.transitionTo(SCENE_KEYS.MENU);
    const onStartMission5 = () => this.transitionTo(SCENE_KEYS.MISSION_5);
    EventBus.on(EVENTS.MISSION_RETRY, onRetry);
    EventBus.on(EVENTS.RETURN_TO_MENU, onReturnMenu);
    EventBus.on(EVENTS.START_MISSION_5, onStartMission5);

    this.registerCleanup(() => {
      EventBus.off(EVENTS.MISSION_RETRY, onRetry);
      EventBus.off(EVENTS.RETURN_TO_MENU, onReturnMenu);
      EventBus.off(EVENTS.START_MISSION_5, onStartMission5);
      this.clearTimers();
      if (this.barrierTween) {
        this.barrierTween.stop();
        this.barrierTween = null;
      }
      if (this.playerAnim) {
        this.playerAnim.destroy();
        this.playerAnim = null;
      }
      if (this.mamaAnim) {
        this.mamaAnim.destroy();
        this.mamaAnim = null;
      }
    });

    this.cameras.main.fadeIn(260, 76, 201, 240);

    this.emitMissionState();
    this.showDialogue(MISSION_4_CONFIG.dialogues.start, this.mama, '#ffe066', 1700);
    this.startTimer();
    this.pickNextActiveButton(true);

    EventBus.emit(EVENTS.GAME_READY, { scene: SCENE_KEYS.MISSION_4 });
  }

  createBarrier() {
    const pivot = this.add.container(0, 0).setDepth(4);
    const pole = this.add.graphics();
    const poleLen = 210;
    pole.fillStyle(0xffffff, 1);
    pole.lineStyle(4, 0x1b1b1b, 1);
    pole.fillRoundedRect(-poleLen, -8, poleLen + 14, 16, 6);
    for (let x = -poleLen + 14; x < -8; x += 36) {
      pole.fillStyle(0xe63946, 1);
      pole.fillRect(x, -7, 18, 14);
    }
    pole.strokeRoundedRect(-poleLen, -8, poleLen + 14, 16, 6);
    const cap = this.add.graphics();
    cap.fillStyle(0xf4c430, 1);
    cap.lineStyle(3.5, 0x1b1b1b, 1);
    cap.fillCircle(0, 0, 14);
    cap.strokeCircle(0, 0, 14);
    pivot.add([pole, cap]);
    return pivot;
  }

  createComicGear() {
    const gear = this.add.container(0, 0).setDepth(5);
    const g = this.add.graphics();
    g.fillStyle(0xf4c430, 1);
    g.lineStyle(3, 0x1b1b1b, 1);
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI * 2) / 8;
      g.fillCircle(Math.cos(a) * 16, Math.sin(a) * 16, 6);
    }
    g.fillCircle(0, 0, 15);
    g.strokeCircle(0, 0, 15);
    g.fillStyle(0x2b2d42, 1);
    g.fillCircle(0, 0, 6);
    gear.add(g);
    return gear;
  }

  createPointerArrow() {
    const c = this.add.container(0, 0).setDepth(16);
    const g = this.add.graphics();
    g.fillStyle(0xffe066, 1);
    g.lineStyle(3.5, 0x1b1b1b, 1);
    g.fillTriangle(-16, -12, 16, -12, 0, 14);
    g.strokeTriangle(-16, -12, 16, -12, 0, 14);
    c.add(g);

    const bob = this.tweens.add({
      targets: g,
      y: { from: -10, to: 2 },
      duration: 380,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.registerCleanup(() => bob.stop());
    return c;
  }

  createArcadeButtons() {
    this.buttonNodes = MISSION_4_CONFIG.buttons.map((def, idx) => {
      const container = this.add.container(0, 0).setDepth(12);
      const glow = this.add.circle(0, 0, 64, 0xffe066, 0).setDepth(11);
      const shadow = this.add.circle(0, 9, 48, 0x1b1b1b, 0.85);
      const face = this.add.circle(0, 0, 46, Phaser.Display.Color.HexStringToColor(def.color).color);
      face.setStrokeStyle(5, 0x1b1b1b);

      const shine = this.add.ellipse(-14, -18, 22, 11, 0xffffff, 0.45).setRotation(-0.45);
      const symbol = this.add
        .text(0, 2, def.symbol, {
          fontFamily: 'system-ui, "Segoe UI Symbol", sans-serif',
          fontSize: '36px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#1b1b1b',
          strokeThickness: 5,
        })
        .setOrigin(0.5);

      const hit = this.add.circle(0, 0, 58, 0xffffff, 0.001);
      hit.setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => this.handleButtonTap(idx));

      container.add([glow, shadow, face, shine, symbol, hit]);
      return { def, idx, container, glow, face, hit };
    });
  }

  startBarrierMalfunction() {
    if (this.barrierTween) this.barrierTween.stop();
    this.barrierTween = this.tweens.add({
      targets: this.barrierPivot,
      angle: { from: 4, to: 34 },
      duration: 620,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  emitMissionState(extra = {}) {
    EventBus.emit(EVENTS.MISSION_STATE, {
      missionId: MISSION_4_CONFIG.id,
      name: MISSION_4_CONFIG.name,
      instruction: MISSION_4_CONFIG.instruction,
      status: this.status,
      score: this.score,
      collected: this.collected,
      targetCount: MISSION_4_CONFIG.targetCount,
      timeLeft: Math.max(0, this.timeLeft),
      durationSeconds: MISSION_4_CONFIG.durationSeconds,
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
    if (this.speechTimer) {
      this.speechTimer.remove(false);
      this.speechTimer = null;
    }
  }

  pickNextActiveButton(initial = false) {
    let next = Phaser.Math.Between(0, this.buttonNodes.length - 1);
    if (!initial && next === this.activeIndex) {
      next = (next + 1 + Phaser.Math.Between(0, 1)) % this.buttonNodes.length;
    }
    this.activeIndex = next;
    this.refreshButtonLights();
  }

  refreshButtonLights() {
    this.buttonNodes.forEach((btn, idx) => {
      const isLit = this.status === 'playing' && idx === this.activeIndex;
      const baseColor = Phaser.Display.Color.HexStringToColor(btn.def.color).color;
      const litColor = Phaser.Display.Color.HexStringToColor(btn.def.lit).color;

      btn.face.setFillStyle(isLit ? litColor : baseColor, 1);
      btn.container.setAlpha(this.status === 'playing' && !isLit ? 0.62 : 1);
      btn.glow.setAlpha(isLit ? 0.55 : 0);

      this.tweens.killTweensOf(btn.glow);
      if (isLit) {
        btn.glow.setScale(0.95);
        this.tweens.add({
          targets: btn.glow,
          scale: 1.24,
          alpha: { from: 0.68, to: 0.22 },
          duration: 460,
          yoyo: true,
          repeat: -1,
        });
        if (this.activeArrow) {
          this.activeArrow.setVisible(true);
          this.activeArrow.setPosition(btn.container.x, btn.container.y - btn.container.scale * 70);
        }
      }
    });

    if (this.status !== 'playing' && this.activeArrow) {
      this.activeArrow.setVisible(false);
    }
  }

  handleButtonTap(index) {
    if (this.status !== 'playing') return;
    const btn = this.buttonNodes[index];
    if (!btn) return;

    // Tactile 3D button press squash
    const baseScale = btn.container.getData('baseScale') || 1;
    this.tweens.add({
      targets: btn.container,
      scale: baseScale * 0.88,
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
    });

    if (index === this.activeIndex) {
      // CORRECT TAP!
      playPop();
      this.collected += 1;
      this.score = Math.floor((this.collected * MISSION_4_CONFIG.maxScore) / MISSION_4_CONFIG.targetCount);
      this.drawProgressMeter();
      this.spawnTapBurst(btn.container.x, btn.container.y, btn.def.lit);

      if (this.collected === 6 && !this.saidAlmost && this.collected < MISSION_4_CONFIG.targetCount) {
        this.saidAlmost = true;
        playWhistle();
        this.showDialogue(MISSION_4_CONFIG.dialogues.almost, this.player, '#ffe066', 1400);
      } else if (this.collected < MISSION_4_CONFIG.targetCount) {
        this.showDialogue(MISSION_4_CONFIG.dialogues.correct, this.player, '#d8f3dc', 700);
      }

      if (this.collected >= MISSION_4_CONFIG.targetCount) {
        this.handleMissionWin();
        return;
      }

      this.playerAnim.play('jump', {
        height: 44,
        duration: 260,
        onComplete: () => {
          if (this.status === 'playing' && this.playerAnim) this.playerAnim.play('idle');
        },
      });

      this.emitMissionState();
      this.pickNextActiveButton(false);
    } else {
      // WRONG TAP — humorous malfunction wobble!
      playWrong();
      AudioManager.playSfx('mechanical-clunk', { volume: 0.72, cooldownMs: 180 });
      this.showDialogue(MISSION_4_CONFIG.dialogues.wrong, this.mama, '#ffccd5', 1100);
      this.mamaAnim.play('confusion', { showBadge: true });
      this.spawnGateSpark();
      this.cameras.main.shake(120, 0.005);
    }
  }

  spawnTapBurst(x, y, hex) {
    const col = Phaser.Display.Color.HexStringToColor(hex).color;
    const ring = this.add.circle(x, y, 28);
    ring.setStrokeStyle(5, col, 1).setDepth(18);
    this.tweens.add({
      targets: ring,
      scale: 2.1,
      alpha: 0,
      duration: 340,
      onComplete: () => ring.destroy(),
    });

    const plus = this.add
      .text(x, y - 14, '+1', {
        fontFamily: "'Baloo Da 2', system-ui, sans-serif",
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#1b1b1b',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({
      targets: plus,
      y: y - 72,
      alpha: 0,
      scale: 1.2,
      duration: 520,
      onComplete: () => plus.destroy(),
    });
  }

  spawnGateSpark() {
    if (!this.gearNode) return;
    for (let i = 0; i < 5; i += 1) {
      const puff = this.add.circle(
        this.gearNode.x + Phaser.Math.Between(-8, 8),
        this.gearNode.y + Phaser.Math.Between(-8, 8),
        6,
        i % 2 === 0 ? 0xffe066 : 0xffffff,
        0.9
      );
      puff.setDepth(15);
      this.tweens.add({
        targets: puff,
        x: puff.x + Phaser.Math.Between(-42, 42),
        y: puff.y + Phaser.Math.Between(-42, -10),
        scale: 0.2,
        alpha: 0,
        duration: 420,
        onComplete: () => puff.destroy(),
      });
    }
  }

  drawProgressMeter() {
    const g = this.meterFill;
    g.clear();
    const { x, y, w, h } = this.meterBounds;
    if (w <= 0) return;

    const total = MISSION_4_CONFIG.targetCount;
    const gap = 5;
    const segW = (w - gap * (total - 1)) / total;
    for (let i = 0; i < total; i += 1) {
      const sx = x + i * (segW + gap);
      const filled = i < this.collected;
      g.fillStyle(filled ? 0x52b788 : 0x343a40, 1);
      g.lineStyle(2.5, 0x1b1b1b, 1);
      g.fillRoundedRect(sx, y, segW, h, 5);
      g.strokeRoundedRect(sx, y, segW, h, 5);
    }
  }

  handleMissionWin() {
    this.status = 'won';
    this.clearTimers();
    this.refreshButtonLights();

    // GDD 7.5: Commit exactly 100 points on mission success
    this.score = MISSION_4_CONFIG.maxScore;
    const saved = recordMissionComplete(MISSION_4_CONFIG.id, this.score);
    this.showDialogue(MISSION_4_CONFIG.dialogues.success, this.mama, '#d8f3dc', 1600);

    // Stop barrier wobble and lock cleanly shut!
    if (this.barrierTween) {
      this.barrierTween.stop();
      this.barrierTween = null;
    }
    this.tweens.add({
      targets: this.barrierPivot,
      angle: 0,
      duration: 280,
      ease: 'Bounce.easeOut',
    });

    AudioManager.playMeme('win', { volume: 0.9 });
    AudioManager.speak('সাবাশ মামা!', { cooldownMs: 900 });
    this.playerAnim.play('celebration', { showConfetti: true });
    this.mamaAnim.play('celebration', { showConfetti: true });

    this.emitMissionState({ timeBonus: 0, highScore: saved.highScore });
  }

  handleMissionFail() {
    this.status = 'failed';
    this.clearTimers();
    this.refreshButtonLights();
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
    this.timeLeft = MISSION_4_CONFIG.durationSeconds;
    this.saidAlmost = false;

    this.drawProgressMeter();
    this.startBarrierMalfunction();
    this.playerAnim.play('idle');
    this.mamaAnim.play('confusion', { showBadge: false });

    this.emitMissionState();
    this.showDialogue(MISSION_4_CONFIG.dialogues.start, this.mama, '#ffe066', 1500);
    this.startTimer();
    this.pickNextActiveButton(true);
  }

  showDialogue(text, speaker, bgHex = '#ffe066', durationMs = 1300) {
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

    const horizonY = height * 0.54;
    const skyColors = [0x4cc9f0, 0x72d6f5, 0xa8e6f7, 0xdcf7e8];
    const bandH = horizonY / skyColors.length;
    skyColors.forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillRect(0, i * bandH, width, bandH + 2);
    });

    g.fillStyle(0x74c69d, 1);
    g.fillRect(0, horizonY - 12, width, height - horizonY + 12);
    g.fillStyle(0x52b788, 1);
    g.fillRect(0, horizonY + 22, width, height - horizonY);
    g.fillStyle(0x5c677d, 1);
    g.fillRect(0, height * 0.58, width, height * 0.42);
  }

  layout(width, height) {
    this.drawBackdrop(width, height);

    // True 540x960 portrait staging: checkpoint & characters in the lively center
    const bScale = 0.68;
    const bx = width * 0.54;
    const by = height * 0.55;
    this.booth.setPosition(bx, by).setScale(bScale);
    this.barrierPivot
      .setPosition(bx - this.booth.displayWidth * 0.34, by - 36 * bScale)
      .setScale(0.64);
    this.gearNode.setPosition(this.barrierPivot.x, this.barrierPivot.y).setScale(0.95);

    const charScale = 0.62;
    this.playerAnim.setBaseTransform(width * 0.16, height * 0.61, charScale);
    this.mamaAnim.setBaseTransform(width * 0.84, height * 0.61, charScale);

    // Tall chunky arcade control panel comfortably inside the lower thumb zone
    const panelW = width - 36;
    const panelH = 264;
    const panelX = (width - panelW) / 2;
    const panelY = height - panelH - 36;

    const p = this.panelGraphics;
    p.clear();
    p.fillStyle(0x1b1b1b, 0.35);
    p.fillRoundedRect(panelX + 4, panelY + 8, panelW, panelH, 26);
    p.fillStyle(0x2b2d42, 1);
    p.lineStyle(5, 0x1b1b1b, 1);
    p.fillRoundedRect(panelX, panelY, panelW, panelH, 26);
    p.strokeRoundedRect(panelX, panelY, panelW, panelH, 26);

    this.meterBounds = {
      x: panelX + 24,
      y: panelY + 28,
      w: panelW - 48,
      h: 26,
    };
    this.drawProgressMeter();

    const btnScale = 1.02;
    const btnY = panelY + panelH * 0.66;
    const spacing = panelW / 3;

    this.buttonNodes.forEach((btn, idx) => {
      btn.container.setData('baseScale', btnScale);
      btn.container.setScale(btnScale);
      btn.container.setPosition(panelX + spacing * (idx + 0.5), btnY);
    });

    this.refreshButtonLights();
  }

  update(_time, delta) {
    const dt = delta / 1000;
    this.elapsedTime += dt;

    if (this.gearNode) {
      const spinSpeed = this.status === 'playing' ? 140 : this.status === 'won' ? 20 : 60;
      this.gearNode.angle += spinSpeed * dt;
    }
  }
}
