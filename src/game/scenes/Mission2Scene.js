import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { MISSION_2_CONFIG } from '../missions/mission2Config';
import { recordMissionComplete } from '../../utils/storage';
import { AudioManager, playCelebrate, playFail, playJump, playPop } from '../../utils/audio';

const LANE_XS = [160, 270, 380]; // 3 vertical lanes centered on 540px portrait road
const ROAD_LEFT = 105;
const ROAD_WIDTH = 330;
const PLAYER_Y = 790;

/**
 * Mission 2: মিশন ২: সীমান্তে দৌড়
 * True 2D top-down 3-lane vertical forward runner (540x960 portrait).
 * Player runs upward near bottom-center; road, scenery & obstacles scroll downward.
 * Controls: Swipe left/right, tap left/right side (or direct lane), ArrowLeft/ArrowRight/A/D.
 */
export class Mission2Scene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.MISSION_2);
    this.groundGraphics = null;
    this.laneDashesLeft = [];
    this.laneDashesRight = [];
    this.sceneryItems = [];
    this.checkpointFinish = null;
    this.player = null;
    this.playerShadow = null;
    this.speechBubble = null;
    this.speechTimer = null;
    this.obstacles = [];
    this.countdownEvent = null;
    this.scoreEvent = null;
    this.spawnTimer = null;
    this.elapsedTime = 0;
    this.frameTimer = 0;
    this.footstepTimer = 0;
    this.isFrameA = true;

    // 3-lane state
    this.laneIndex = 1; // 0: left, 1: center, 2: right
    this.targetX = LANE_XS[1];
    this.scrollSpeed = 250; // Gentle starting speed (px/s)

    // Swipe tracking
    this.pointerStartX = null;
    this.pointerStartY = null;
    this.keys = null;

    // Gameplay state
    this.status = 'playing'; // 'playing' | 'won' | 'failed'
    this.lives = MISSION_2_CONFIG.maxLives;
    this.timeLeft = MISSION_2_CONFIG.durationSeconds;
    this.score = 0;
    this.clearedCount = 0;
    this.invulnerableTimer = 0;
  }

  preload() {
    this.load.svg('player-back-a', 'assets/characters/player-back-a.svg', { width: 220, height: 260 });
    this.load.svg('player-back-b', 'assets/characters/player-back-b.svg', { width: 220, height: 260 });
    this.load.svg('checkpoint', 'assets/sprites/border-checkpoint.svg', { width: 320, height: 260 });
    this.load.svg('scenery-house', 'assets/sprites/scenery-house.svg', { width: 120, height: 110 });
    this.load.svg('scenery-tea', 'assets/sprites/scenery-tea-stall.svg', { width: 120, height: 110 });
    MISSION_2_CONFIG.obstacles.forEach((obs) => {
      this.load.svg(obs.key, obs.path, { width: obs.width, height: obs.height });
    });
  }

  create() {
    this.setupLifecycleCleanup();

    this.elapsedTime = 0;
    this.frameTimer = 0;
    this.footstepTimer = 0;
    this.isFrameA = true;
    this.laneIndex = 1;
    this.targetX = LANE_XS[1];
    this.scrollSpeed = 250;
    this.status = 'playing';
    this.lives = MISSION_2_CONFIG.maxLives;
    this.timeLeft = MISSION_2_CONFIG.durationSeconds;
    this.score = 0;
    this.clearedCount = 0;
    this.invulnerableTimer = 0;
    this.laneDashesLeft = [];
    this.laneDashesRight = [];
    this.sceneryItems = [];
    this.obstacles = [];

    const { width, height } = this.getViewSize();

    // Base static rural green fields, sandy shoulders & 3-lane vertical asphalt road
    this.groundGraphics = this.add.graphics().setDepth(0);
    this.drawRoadBase(width, height);

    // Subtle glowing lane guide arrows near bottom to teach 3-lane controls in <1s
    this.createLaneHintMarkers();

    // Scrolling dashed lane dividers (between lane 0|1 and lane 1|2)
    for (let i = 0; i < 14; i += 1) {
      const y = i * 82 - 40;
      const d1 = this.add.rectangle(215, y, 6, 40, 0xf4c430).setDepth(2);
      const d2 = this.add.rectangle(325, y, 6, 40, 0xf4c430).setDepth(2);
      this.laneDashesLeft.push(d1);
      this.laneDashesRight.push(d2);
    }

    // Scrolling roadside Bangladesh scenery (trees, houses, tea stalls!)
    this.createRoadsideScenery();

    // Checkpoint finish arch & booth (scrolls in from top when player wins!)
    this.checkpointFinish = this.createCheckpointFinish();

    // Player shadow & upward/rear-facing animated runner sprite
    this.playerShadow = this.add.ellipse(this.targetX, PLAYER_Y + 40, 56, 16, 0x1b1b1b, 0.28).setDepth(7);
    this.player = this.add.image(this.targetX, PLAYER_Y, 'player-back-a').setScale(0.46).setDepth(9);

    // Speech bubble
    this.speechBubble = this.add.container(0, 0).setDepth(20).setVisible(false);

    // Simple, ultra-responsive controls
    this.bindControls();

    // Overlay events
    const onRetry = () => this.restartMission();
    const onReturnMenu = () => this.transitionTo(SCENE_KEYS.MENU);
    const onStartMission3 = () => this.transitionTo(SCENE_KEYS.MISSION_3);
    EventBus.on(EVENTS.MISSION_RETRY, onRetry);
    EventBus.on(EVENTS.RETURN_TO_MENU, onReturnMenu);
    EventBus.on(EVENTS.START_MISSION_3, onStartMission3);

    this.registerCleanup(() => {
      EventBus.off(EVENTS.MISSION_RETRY, onRetry);
      EventBus.off(EVENTS.RETURN_TO_MENU, onReturnMenu);
      EventBus.off(EVENTS.START_MISSION_3, onStartMission3);
      this.clearTimers();
      this.clearObstacles();
    });

    this.cameras.main.fadeIn(260, 76, 201, 240);

    this.emitMissionState();
    this.showDialogue(MISSION_2_CONFIG.dialogues.start, '#ffe066', 1700);
    AudioManager.speak('দৌড়ান মামা, দৌড়ান!', { cooldownMs: 1200 });
    this.startTimers();
    this.scheduleNextWave(1050);

    EventBus.emit(EVENTS.GAME_READY, { scene: SCENE_KEYS.MISSION_2 });
  }

  drawRoadBase(width, height) {
    const g = this.groundGraphics;
    g.clear();

    // Lush green Bangladesh paddy fields on both sides
    g.fillStyle(0x52b788, 1);
    g.fillRect(0, 0, width, height);

    // Bright yellow mustard field strips peeking along outer edges
    g.fillStyle(0xf4c430, 0.35);
    g.fillRect(0, 0, 38, height);
    g.fillRect(width - 38, 0, 38, height);

    // Warm sandy dirt shoulders flanking the road
    g.fillStyle(0xd4a373, 1);
    g.fillRect(ROAD_LEFT - 14, 0, ROAD_WIDTH + 28, height);

    // Crisp outer road ink edge lines
    g.fillStyle(0x1b1b1b, 0.45);
    g.fillRect(ROAD_LEFT - 2, 0, 4, height);
    g.fillRect(ROAD_LEFT + ROAD_WIDTH - 2, 0, 4, height);

    // 3-lane vertical asphalt surface
    g.fillStyle(0x5c677d, 1);
    g.fillRect(ROAD_LEFT, 0, ROAD_WIDTH, height);

    // Subtle darker center lane track shading for clear depth
    g.fillStyle(0x4f5a70, 0.35);
    g.fillRect(ROAD_LEFT + 110, 0, 110, height);
  }

  createLaneHintMarkers() {
    const hintStyle = {
      fontFamily: 'system-ui, sans-serif',
      fontSize: '28px',
      fontStyle: 'bold',
      color: '#ffffff',
    };
    const leftHint = this.add.text(52, PLAYER_Y + 4, '◀', hintStyle).setOrigin(0.5).setAlpha(0.55).setDepth(5);
    const rightHint = this.add.text(488, PLAYER_Y + 4, '▶', hintStyle).setOrigin(0.5).setAlpha(0.55).setDepth(5);
    const pulse = this.tweens.add({
      targets: [leftHint, rightHint],
      alpha: { from: 0.25, to: 0.72 },
      duration: 900,
      yoyo: true,
      repeat: -1,
    });
    this.registerCleanup(() => pulse.stop());
  }

  createRoadsideScenery() {
    const leftSlots = [48, 46];
    const rightSlots = [492, 494];
    for (let i = 0; i < 6; i += 1) {
      const y = i * 190 - 40;
      this.sceneryItems.push(this.spawnSceneryPiece(leftSlots[i % 2], y, i));
      this.sceneryItems.push(this.spawnSceneryPiece(rightSlots[i % 2], y + 85, i + 3));
    }
  }

  spawnSceneryPiece(x, y, seed) {
    const mod = seed % 3;
    let node;
    if (mod === 0) {
      // Cute top-down mango tree
      const c = this.add.container(x, y).setDepth(4);
      const g = this.add.graphics();
      g.fillStyle(0x1b4332, 0.28);
      g.fillCircle(6, 10, 34);
      g.fillStyle(0x2d6a4f, 1);
      g.lineStyle(3.5, 0x1b1b1b, 1);
      g.fillCircle(0, 0, 32);
      g.strokeCircle(0, 0, 32);
      g.fillStyle(0x40916c, 1);
      g.fillCircle(-8, -8, 20);
      g.fillStyle(0xf4c430, 1);
      g.fillCircle(10, -6, 4.5);
      g.fillCircle(-4, 12, 4.5);
      c.add(g);
      node = c;
    } else if (mod === 1) {
      node = this.add.image(x, y, 'scenery-house').setScale(0.68).setDepth(4);
    } else {
      node = this.add.image(x, y, 'scenery-tea').setScale(0.68).setDepth(4);
    }
    return node;
  }

  createCheckpointFinish() {
    const c = this.add.container(270, -180).setDepth(6);
    // Painted finish stripe across all 3 lanes
    const stripe = this.add.graphics();
    for (let i = 0; i < 11; i += 1) {
      stripe.fillStyle(i % 2 === 0 ? 0xffffff : 0x1b1b1b, 1);
      stripe.fillRect(-165 + i * 30, 0, 30, 22);
    }
    const booth = this.add.image(155, -24, 'checkpoint').setScale(0.46);
    const bannerBg = this.add.rectangle(0, -40, 240, 38, 0x006a4e).setStrokeStyle(4, 0x1b1b1b);
    const bannerTxt = this.add
      .text(0, -40, 'CHECKPOST', {
        fontFamily: 'Arial Black, sans-serif',
        fontSize: '20px',
        color: '#ffe066',
      })
      .setOrigin(0.5);
    c.add([stripe, booth, bannerBg, bannerTxt]);
    return c;
  }

  bindControls() {
    // Pointer swipe left/right OR tap left/right side / direct lane
    const onDown = (pointer) => {
      if (this.status !== 'playing') return;
      this.pointerStartX = pointer.x;
      this.pointerStartY = pointer.y;
    };

    const onUp = (pointer) => {
      if (this.status !== 'playing') return;
      if (this.pointerStartX === null) return;

      const dx = pointer.x - this.pointerStartX;
      this.pointerStartX = null;
      this.pointerStartY = null;

      if (Math.abs(dx) >= 28) {
        // Swipe gesture
        this.shiftLane(dx > 0 ? 1 : -1);
      } else {
        // Direct tap: tap left/right side to steer smoothly
        if (pointer.x < 215) {
          this.setLane(this.laneIndex === 2 ? 1 : 0);
        } else if (pointer.x > 325) {
          this.setLane(this.laneIndex === 0 ? 1 : 2);
        } else {
          this.setLane(1);
        }
      }
    };

    this.input.on('pointerdown', onDown);
    this.input.on('pointerup', onUp);
    this.registerCleanup(() => {
      this.input.off('pointerdown', onDown);
      this.input.off('pointerup', onUp);
    });

    // Keyboard ArrowLeft / ArrowRight / A / D
    if (this.input.keyboard) {
      const kLeft = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      const kRight = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      const kA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      const kD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);

      const moveLeft = () => this.shiftLane(-1);
      const moveRight = () => this.shiftLane(1);

      kLeft.on('down', moveLeft);
      kA.on('down', moveLeft);
      kRight.on('down', moveRight);
      kD.on('down', moveRight);

      this.registerCleanup(() => {
        kLeft.off('down', moveLeft);
        kA.off('down', moveLeft);
        kRight.off('down', moveRight);
        kD.off('down', moveRight);
      });
    }
  }

  shiftLane(delta) {
    this.setLane(Phaser.Math.Clamp(this.laneIndex + delta, 0, 2));
  }

  setLane(nextIndex) {
    if (this.status !== 'playing') return;
    if (nextIndex === this.laneIndex) return;
    const dir = nextIndex > this.laneIndex ? 1 : -1;
    this.laneIndex = nextIndex;
    this.targetX = LANE_XS[this.laneIndex];
    AudioManager.playMeme('lane', { volume: 0.72, cooldownMs: 90 });

    // Smooth snappy lane-change tilt & squash
    this.tweens.killTweensOf(this.player);
    this.player.setAngle(dir * 12);
    this.tweens.add({
      targets: this.player,
      angle: 0,
      duration: 180,
      ease: 'Quad.easeOut',
    });
  }

  emitMissionState(extra = {}) {
    EventBus.emit(EVENTS.MISSION_STATE, {
      missionId: MISSION_2_CONFIG.id,
      name: MISSION_2_CONFIG.name,
      instruction: MISSION_2_CONFIG.instruction,
      status: this.status,
      score: this.score,
      lives: this.lives,
      maxLives: MISSION_2_CONFIG.maxLives,
      timeLeft: Math.max(0, this.timeLeft),
      durationSeconds: MISSION_2_CONFIG.durationSeconds,
      collected: MISSION_2_CONFIG.durationSeconds - Math.max(0, this.timeLeft),
      targetCount: MISSION_2_CONFIG.durationSeconds,
      clearedCount: this.clearedCount,
      ...extra,
    });
  }

  startTimers() {
    this.clearTimers();
    this.countdownEvent = this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        if (this.status !== 'playing') return;
        this.timeLeft -= 1;
        if (this.timeLeft <= 0) {
          this.timeLeft = 0;
          this.handleMissionWin();
        } else {
          // Very gentle ramp with zero sudden spikes
          this.scrollSpeed = Math.min(315, 250 + (MISSION_2_CONFIG.durationSeconds - this.timeLeft) * 3);
          this.emitMissionState();
        }
      },
    });

    this.scoreEvent = this.time.addEvent({
      delay: 500,
      loop: true,
      callback: () => {
        if (this.status !== 'playing') return;
        this.score += 10;
        this.emitMissionState();
      },
    });
  }

  clearTimers() {
    if (this.countdownEvent) {
      this.countdownEvent.remove(false);
      this.countdownEvent = null;
    }
    if (this.scoreEvent) {
      this.scoreEvent.remove(false);
      this.scoreEvent = null;
    }
    if (this.spawnTimer) {
      this.spawnTimer.remove(false);
      this.spawnTimer = null;
    }
    if (this.speechTimer) {
      this.speechTimer.remove(false);
      this.speechTimer = null;
    }
  }

  clearObstacles() {
    while (this.obstacles.length > 0) {
      const obs = this.obstacles.pop();
      if (obs?.sprite) obs.sprite.destroy();
    }
  }

  scheduleNextWave(delayMs) {
    if (this.spawnTimer) this.spawnTimer.remove(false);
    if (this.status !== 'playing') return;
    const nextDelay = delayMs ?? Phaser.Math.Between(1600, 2150);
    this.spawnTimer = this.time.delayedCall(nextDelay, () => {
      if (this.status !== 'playing') return;
      if (this.timeLeft > 2) {
        this.spawnWave();
        this.scheduleNextWave();
      }
    });
  }

  spawnWave() {
    // Always guarantee at least 1 completely open safe lane!
    const lanes = Phaser.Utils.Array.Shuffle([0, 1, 2]);
    const obstacleCount = this.timeLeft < 12 && Math.random() < 0.45 ? 2 : 1;

    for (let i = 0; i < obstacleCount; i += 1) {
      const lane = lanes[i];
      const def = Phaser.Utils.Array.GetRandom(MISSION_2_CONFIG.obstacles);
      const sprite = this.add.image(LANE_XS[lane], -80, def.key).setScale(def.scale).setDepth(6);
      this.obstacles.push({
        sprite,
        def,
        lane,
        hit: false,
        cleared: false,
      });
    }
  }

  handleCollision(obs) {
    if (this.invulnerableTimer > 0 || this.status !== 'playing') return;
    obs.hit = true;
    this.lives -= 1;
    this.invulnerableTimer = 1.35;

    playFail();
    if (obs.def.key === 'obs-banana') {
      AudioManager.playSfx('slip', { volume: 0.85 });
    } else if (obs.def.key === 'obs-rickshaw') {
      AudioManager.playSfx('rickshaw-bell', { volume: 0.75 });
    } else {
      AudioManager.playMeme('hit', { volume: 0.85 });
    }

    AudioManager.speak('ওরে বাবা!', { cooldownMs: 1400 });
    this.showDialogue(MISSION_2_CONFIG.dialogues.hit, '#ffccd5', 1400);
    this.cameras.main.shake(150, 0.008);

    // Funny spin-bump off the obstacle
    this.tweens.add({
      targets: obs.sprite,
      angle: 35,
      alpha: 0.35,
      scale: obs.def.scale * 0.8,
      duration: 280,
      ease: 'Quad.easeOut',
    });

    if (this.lives <= 0) {
      this.lives = 0;
      this.handleMissionFail();
    } else {
      this.emitMissionState();
    }
  }

  handleMissionWin() {
    this.status = 'won';
    this.clearTimers();
    // GDD 5.7: 60 + floor(remaining hearts * 40 / 3) => 3:100, 2:86, 1:73
    this.score = 60 + Math.floor((this.lives * 40) / 3);
    const saved = recordMissionComplete(MISSION_2_CONFIG.id, this.score);

    AudioManager.playMeme('win', { volume: 0.9 });
    AudioManager.speak('সাবাশ মামা!', { cooldownMs: 900 });
    this.showDialogue(MISSION_2_CONFIG.dialogues.success, '#ffe066', 2400);

    // Confetti shower
    const colors = [0xffe066, 0xe63946, 0x00a878, 0xffffff, 0x4cc9f0];
    for (let i = 0; i < 24; i += 1) {
      const piece = this.add.circle(
        Phaser.Math.Between(60, 480),
        Phaser.Math.Between(220, 460),
        Phaser.Math.Between(6, 10),
        colors[i % colors.length]
      );
      piece.setDepth(19);
      this.tweens.add({
        targets: piece,
        y: piece.y + Phaser.Math.Between(120, 320),
        x: piece.x + Phaser.Math.Between(-90, 90),
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(800, 1200),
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
    this.clearTimers();
    AudioManager.playMeme('fail', { volume: 0.92 });
    this.player.setAlpha(1).setAngle(-12);
    this.emitMissionState();
  }

  restartMission() {
    this.clearTimers();
    this.clearObstacles();
    this.tweens.killTweensOf(this.player);

    this.laneIndex = 1;
    this.targetX = LANE_XS[1];
    this.scrollSpeed = 250;
    this.status = 'playing';
    this.lives = MISSION_2_CONFIG.maxLives;
    this.timeLeft = MISSION_2_CONFIG.durationSeconds;
    this.score = 0;
    this.clearedCount = 0;
    this.invulnerableTimer = 0;

    this.player.setPosition(this.targetX, PLAYER_Y).setAngle(0).setAlpha(1);
    this.playerShadow.setPosition(this.targetX, PLAYER_Y + 40);
    if (this.checkpointFinish) this.checkpointFinish.y = -180;

    this.emitMissionState();
    this.showDialogue(MISSION_2_CONFIG.dialogues.start, '#ffe066', 1600);
    this.startTimers();
    this.scheduleNextWave(1050);
  }

  showDialogue(text, bgHex = '#ffe066', durationMs = 1300) {
    if (!this.speechBubble || !this.player) return;
    this.speechBubble.removeAll(true);

    const label = this.add
      .text(0, 0, text, {
        fontFamily: "'Baloo Da 2', 'Hind Siliguri', system-ui, sans-serif",
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#1b1b1b',
      })
      .setOrigin(0.5);

    const bw = label.width + 24;
    const bh = label.height + 12;
    const bg = this.add.graphics();
    bg.fillStyle(Phaser.Display.Color.HexStringToColor(bgHex).color, 1);
    bg.lineStyle(3.5, 0x1b1b1b, 1);
    bg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);
    bg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 12);

    this.speechBubble.add([bg, label]);
    this.speechBubble.setPosition(
      Phaser.Math.Clamp(this.player.x, bw / 2 + 12, 540 - bw / 2 - 12),
      PLAYER_Y - 96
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

  update(_time, delta) {
    const dt = Math.min(0.05, delta / 1000);
    this.elapsedTime += dt;

    // Slide checkpoint finish line down when won!
    if (this.status === 'won' && this.checkpointFinish) {
      this.checkpointFinish.y = Phaser.Math.Linear(this.checkpointFinish.y, 640, Math.min(1, dt * 2.8));
      return;
    }

    if (this.status !== 'playing') return;

    const dy = this.scrollSpeed * dt;

    // Seamless downward-scrolling dashed lane lines
    const wrapH = 14 * 82;
    this.laneDashesLeft.forEach((d) => {
      d.y += dy;
      if (d.y > 1020) d.y -= wrapH;
    });
    this.laneDashesRight.forEach((d) => {
      d.y += dy;
      if (d.y > 1020) d.y -= wrapH;
    });

    // Seamless downward-scrolling roadside trees, houses & tea stalls
    const sceneryWrap = 6 * 190;
    this.sceneryItems.forEach((item) => {
      item.y += dy;
      if (item.y > 1060) item.y -= sceneryWrap;
    });

    // Smooth horizontal lane glide + pumping rear-facing running animation!
    this.player.x = Phaser.Math.Linear(this.player.x, this.targetX, Math.min(1, dt * 16));
    this.playerShadow.x = this.player.x;

    this.frameTimer += dt;
    if (this.frameTimer > 0.14) {
      this.frameTimer = 0;
      this.isFrameA = !this.isFrameA;
      this.player.setTexture(this.isFrameA ? 'player-back-a' : 'player-back-b');
    }

    // Subtle vertical running bounce + soft footstep SFX
    const bob = Math.abs(Math.sin(this.elapsedTime * 11)) * 7;
    this.player.y = PLAYER_Y - bob;

    this.footstepTimer += dt;
    if (this.footstepTimer > 0.28) {
      this.footstepTimer = 0;
      AudioManager.playSfx('footstep', { volume: 0.22, cooldownMs: 220 });
    }

    // Invulnerability blink
    if (this.invulnerableTimer > 0) {
      this.invulnerableTimer = Math.max(0, this.invulnerableTimer - dt);
      this.player.setAlpha(Math.floor(this.elapsedTime * 18) % 2 === 0 ? 0.45 : 1);
    } else {
      this.player.setAlpha(1);
    }

    // Keep speech bubble following the runner
    if (this.speechBubble?.visible) {
      this.speechBubble.x = Phaser.Math.Clamp(this.player.x, 100, 440);
    }

    // Move obstacles downwards & check forgiving collision
    const pHalfW = 19;
    const pHalfH = 26;
    for (let i = this.obstacles.length - 1; i >= 0; i -= 1) {
      const obs = this.obstacles[i];
      obs.sprite.y += dy;

      if (!obs.hit && this.invulnerableTimer <= 0) {
        const overlapX = Math.abs(this.player.x - obs.sprite.x) < pHalfW + obs.def.hitW * 0.5;
        const overlapY = Math.abs(this.player.y - obs.sprite.y) < pHalfH + obs.def.hitH * 0.5;
        if (overlapX && overlapY) {
          this.handleCollision(obs);
        }
      }

      // Bonus for safely passing an obstacle!
      if (!obs.hit && !obs.cleared && obs.sprite.y > PLAYER_Y + 64) {
        obs.cleared = true;
        this.clearedCount += 1;
        this.score += MISSION_2_CONFIG.clearBonus;
        playPop();
        if (this.clearedCount % 3 === 0) {
          AudioManager.playSfx('rickshaw-bell', { volume: 0.35, cooldownMs: 650 });
          this.showDialogue(
            this.lives === 1 ? MISSION_2_CONFIG.dialogues.lowLife : MISSION_2_CONFIG.dialogues.start,
            '#ffe066',
            1000
          );
        }
        this.emitMissionState();
      }

      if (obs.sprite.y > 1080) {
        obs.sprite.destroy();
        this.obstacles.splice(i, 1);
      }
    }
  }
}
