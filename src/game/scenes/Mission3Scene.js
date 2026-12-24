import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { CharacterAnimator } from '../entities/CharacterAnimator';
import { MISSION_3_CONFIG } from '../missions/mission3Config';
import { recordMissionComplete } from '../../utils/storage';
import { AudioManager, playCelebrate, playFail, playPop, playWrong } from '../../utils/audio';

/**
 * Mission 3: মিশন ৩: কাগজ দেখান!
 * Humorous fictional document-matching game at the cartoon checkpoint desk.
 * Match 5 large target cards (color + simple symbol) within 15 seconds.
 */
export class Mission3Scene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.MISSION_3);
    this.worldGraphics = null;
    this.deskGraphics = null;
    this.apa = null;
    this.mama = null;
    this.apaAnim = null;
    this.mamaAnim = null;
    this.speechBubble = null;
    this.speechTimer = null;

    // Card containers
    this.targetCardNode = null;
    this.choiceCardNodes = [];
    this.currentTarget = null;
    this.inputLocked = false;

    // Timers & state
    this.countdownEvent = null;
    this.nextRoundTimer = null;
    this.status = 'playing'; // 'playing' | 'won' | 'failed'
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_3_CONFIG.durationSeconds;
  }

  preload() {
    this.load.svg('apa', 'assets/characters/apa-character.svg', { width: 280, height: 280 });
    this.load.svg('guard-mama', 'assets/characters/guard-mama.svg', { width: 260, height: 320 });
  }

  create() {
    this.setupLifecycleCleanup();

    this.status = 'playing';
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_3_CONFIG.durationSeconds;
    this.inputLocked = false;
    this.choiceCardNodes = [];

    const { width, height } = this.getViewSize();

    this.worldGraphics = this.add.graphics().setDepth(0);
    this.deskGraphics = this.add.graphics().setDepth(5);

    // Expressive cartoon characters behind the desk
    this.apa = this.add.image(0, 0, 'apa').setOrigin(0.5, 0.94).setDepth(3);
    this.mama = this.add.image(0, 0, 'guard-mama').setOrigin(0.5, 0.94).setDepth(3);

    this.apaAnim = new CharacterAnimator(this, this.apa);
    this.mamaAnim = new CharacterAnimator(this, this.mama);
    this.apaAnim.play('idle');
    this.mamaAnim.play('idle');

    // Comic speech bubble
    this.speechBubble = this.add.container(0, 0).setDepth(22).setVisible(false);

    this.layout(width, height);
    this.enableResizeHandler((gameSize) => this.layout(gameSize.width, gameSize.height));

    // Overlay events
    const onRetry = () => this.restartMission();
    const onReturnMenu = () => this.transitionTo(SCENE_KEYS.MENU);
    const onStartMission4 = () => this.transitionTo(SCENE_KEYS.MISSION_4);

    EventBus.on(EVENTS.MISSION_RETRY, onRetry);
    EventBus.on(EVENTS.RETURN_TO_MENU, onReturnMenu);
    EventBus.on(EVENTS.START_MISSION_4, onStartMission4);

    this.registerCleanup(() => {
      EventBus.off(EVENTS.MISSION_RETRY, onRetry);
      EventBus.off(EVENTS.RETURN_TO_MENU, onReturnMenu);
      EventBus.off(EVENTS.START_MISSION_4, onStartMission4);
      this.clearTimers();
      this.clearCards();
      if (this.apaAnim) {
        this.apaAnim.destroy();
        this.apaAnim = null;
      }
      if (this.mamaAnim) {
        this.mamaAnim.destroy();
        this.mamaAnim = null;
      }
    });

    this.cameras.main.fadeIn(260, 76, 201, 240);

    this.emitMissionState();
    this.showDialogue(MISSION_3_CONFIG.dialogues.start, this.mama, '#ffe066', 1600);
    this.startTimer();
    this.dealRound();

    EventBus.emit(EVENTS.GAME_READY, { scene: SCENE_KEYS.MISSION_3 });
  }

  emitMissionState(extra = {}) {
    EventBus.emit(EVENTS.MISSION_STATE, {
      missionId: MISSION_3_CONFIG.id,
      name: MISSION_3_CONFIG.name,
      instruction: MISSION_3_CONFIG.instruction,
      status: this.status,
      score: this.score,
      collected: this.collected,
      targetCount: MISSION_3_CONFIG.targetCount,
      timeLeft: Math.max(0, this.timeLeft),
      durationSeconds: MISSION_3_CONFIG.durationSeconds,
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
    if (this.nextRoundTimer) {
      this.nextRoundTimer.remove(false);
      this.nextRoundTimer = null;
    }
    if (this.speechTimer) {
      this.speechTimer.remove(false);
      this.speechTimer = null;
    }
  }

  clearCards() {
    if (this.targetCardNode) {
      this.targetCardNode.destroy();
      this.targetCardNode = null;
    }
    while (this.choiceCardNodes.length > 0) {
      const node = this.choiceCardNodes.pop();
      if (node) node.destroy();
    }
  }

  restartMission() {
    this.clearTimers();
    this.clearCards();

    this.status = 'playing';
    this.score = 0;
    this.collected = 0;
    this.timeLeft = MISSION_3_CONFIG.durationSeconds;
    this.inputLocked = false;

    if (this.apaAnim) this.apaAnim.play('idle');
    if (this.mamaAnim) this.mamaAnim.play('idle');

    this.emitMissionState();
    this.showDialogue(MISSION_3_CONFIG.dialogues.start, this.mama, '#ffe066', 1500);
    this.startTimer();
    this.dealRound();
  }

  pickRandomCard(excludeKey = null) {
    for (let i = 0; i < 16; i += 1) {
      const color = Phaser.Utils.Array.GetRandom(MISSION_3_CONFIG.palette);
      const symbol = Phaser.Utils.Array.GetRandom(MISSION_3_CONFIG.symbols);
      const key = `${color.id}:${symbol.id}`;
      if (key !== excludeKey) {
        return { key, color, symbol };
      }
    }
    const color = MISSION_3_CONFIG.palette[0];
    const symbol = MISSION_3_CONFIG.symbols[0];
    return { key: `${color.id}:${symbol.id}`, color, symbol };
  }

  dealRound() {
    if (this.status !== 'playing') return;
    this.clearCards();
    this.inputLocked = false;
    AudioManager.playSfx('paper-flip', { volume: 0.65, cooldownMs: 150 });

    const target = this.pickRandomCard();
    this.currentTarget = target;

    // Build 2 clearly distinct distractors + 1 exact match
    const distractors = [];
    const usedKeys = new Set([target.key]);
    while (distractors.length < 2) {
      const candidate = this.pickRandomCard(target.key);
      if (!usedKeys.has(candidate.key)) {
        usedKeys.add(candidate.key);
        distractors.push(candidate);
      }
    }

    const choices = Phaser.Utils.Array.Shuffle([target, ...distractors]);
    this.renderCards(target, choices);
  }

  buildCardNode(card, widthPx, heightPx, isTarget = false) {
    const container = this.add.container(0, 0).setDepth(isTarget ? 11 : 12);

    // Shadow offset
    const shadow = this.add.graphics();
    shadow.fillStyle(0x1b1b1b, 0.25);
    shadow.fillRoundedRect(-widthPx / 2 + 4, -heightPx / 2 + 7, widthPx, heightPx, 18);

    // Card body
    const faceColor = Phaser.Display.Color.HexStringToColor(card.color.bg).color;
    const accentColor = Phaser.Display.Color.HexStringToColor(card.color.hex).color;

    const body = this.add.graphics();
    body.fillStyle(faceColor, 1);
    body.lineStyle(isTarget ? 6 : 5, accentColor, 1);
    body.fillRoundedRect(-widthPx / 2, -heightPx / 2, widthPx, heightPx, 18);
    body.strokeRoundedRect(-widthPx / 2, -heightPx / 2, widthPx, heightPx, 18);

    // Outer comic black ink border
    const outline = this.add.graphics();
    outline.lineStyle(3.5, 0x1b1b1b, 1);
    outline.strokeRoundedRect(-widthPx / 2 - 2, -heightPx / 2 - 2, widthPx + 4, heightPx + 4, 20);

    // Top mini color tab (fictional cartoon stamp strip)
    const strip = this.add.graphics();
    strip.fillStyle(accentColor, 1);
    strip.fillRoundedRect(-widthPx / 2 + 12, -heightPx / 2 + 10, widthPx - 24, 12, 6);

    // Huge obvious symbol
    const glyphSize = isTarget ? Math.round(heightPx * 0.56) : Math.round(heightPx * 0.52);
    const glyph = this.add
      .text(0, 10, card.symbol.glyph, {
        fontFamily: 'system-ui, "Segoe UI Symbol", "Apple Symbols", sans-serif',
        fontSize: `${glyphSize}px`,
        fontStyle: 'bold',
        color: card.color.hex,
        stroke: '#1b1b1b',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    container.add([shadow, body, outline, strip, glyph]);
    container.setData('card', card);
    return container;
  }

  renderCards(target, choices) {
    const { width, height } = this.getViewSize();

    // True 540x960 portrait composition:
    // Target card sits cleanly between Apa (left) & Guard Mama (right)
    const tW = 162;
    const tH = 152;
    const targetY = 342;

    this.targetCardNode = this.buildCardNode(target, tW, tH, true);
    this.targetCardNode.setPosition(width / 2, targetY).setScale(0.35);

    const badge = this.add.container(0, -tH / 2 - 14);
    const badgeBg = this.add.graphics();
    badgeBg.fillStyle(0xffe066, 1);
    badgeBg.lineStyle(3, 0x1b1b1b, 1);
    badgeBg.fillRoundedRect(-44, -14, 88, 28, 14);
    badgeBg.strokeRoundedRect(-44, -14, 88, 28, 14);
    const badgeTxt = this.add
      .text(0, 0, 'টার্গেট', {
        fontFamily: "'Baloo Da 2', 'Hind Siliguri', system-ui, sans-serif",
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#1b1b1b',
      })
      .setOrigin(0.5);
    badge.add([badgeBg, badgeTxt]);
    this.targetCardNode.add(badge);

    this.tweens.add({
      targets: this.targetCardNode,
      scale: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });

    // Three large colorful choice cards centered inside the green/gold desk mat (thumb zone!)
    const deskTopY = height * 0.56;
    const matW = width - 32;
    const matH = 260;
    const matTopY = deskTopY + 34;

    const gap = 14;
    const cW = Math.floor((matW - 36 - gap * 2) / 3);
    const cH = 186;
    const totalW = cW * 3 + gap * 2;
    const startX = (width - totalW) / 2 + cW / 2;
    const choiceY = matTopY + matH / 2;

    choices.forEach((card, idx) => {
      const node = this.buildCardNode(card, cW, cH, false);
      const cx = startX + idx * (cW + gap);
      node.setPosition(cx, choiceY).setScale(0.25);

      const hit = this.add.rectangle(0, 0, cW + 10, cH + 10, 0xffffff, 0.001);
      hit.setInteractive({ useHandCursor: true });
      node.add(hit);

      hit.on('pointerover', () => {
        if (!this.inputLocked && this.status === 'playing') {
          this.tweens.add({ targets: node, scale: 1.06, duration: 90 });
        }
      });
      hit.on('pointerout', () => {
        if (!this.inputLocked && this.status === 'playing') {
          this.tweens.add({ targets: node, scale: 1, duration: 90 });
        }
      });
      hit.on('pointerdown', () => this.handleChoiceTap(card, node));

      this.tweens.add({
        targets: node,
        scale: 1,
        duration: 240,
        delay: idx * 55,
        ease: 'Back.easeOut',
      });

      this.choiceCardNodes.push(node);
    });
  }

  handleChoiceTap(card, node) {
    if (this.inputLocked || this.status !== 'playing') return;

    if (card.key === this.currentTarget?.key) {
      // CORRECT MATCH!
      this.inputLocked = true;
      playPop();
      this.collected += 1;
      this.score += MISSION_3_CONFIG.pointsPerMatch;

      this.spawnMatchBurst(node.x, node.y);
      this.showDialogue(MISSION_3_CONFIG.dialogues.correct, this.mama, '#d8f3dc', 950);

      // Happy reactions on both characters
      this.mamaAnim.play('jump', {
        height: 52,
        duration: 320,
        onComplete: () => {
          if (this.status === 'playing' && this.mamaAnim) this.mamaAnim.play('idle');
        },
      });
      this.apaAnim.play('stomp');

      if (this.collected >= MISSION_3_CONFIG.targetCount) {
        this.handleMissionWin();
        return;
      }

      this.emitMissionState();
      this.nextRoundTimer = this.time.delayedCall(420, () => {
        if (this.status === 'playing') this.dealRound();
      });
    } else {
      // INCORRECT MATCH — funny shake & confused reaction!
      playWrong();
      this.showDialogue(MISSION_3_CONFIG.dialogues.wrong, this.mama, '#ffccd5', 950);
      this.mamaAnim.play('confusion', { showBadge: true });
      this.apaAnim.play('angryShake');

      this.tweens.add({
        targets: node,
        x: node.x + 12,
        duration: 55,
        yoyo: true,
        repeat: 3,
        ease: 'Sine.easeInOut',
      });

      // Tiny humorous red X pop over wrong card
      const wrongMark = this.add
        .text(node.x, node.y, '✗', {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '56px',
          fontStyle: 'bold',
          color: '#e63946',
          stroke: '#1b1b1b',
          strokeThickness: 6,
        })
        .setOrigin(0.5)
        .setDepth(20);
      this.tweens.add({
        targets: wrongMark,
        y: node.y - 36,
        alpha: 0,
        scale: 1.25,
        duration: 460,
        onComplete: () => wrongMark.destroy(),
      });
    }
  }

  spawnMatchBurst(x, y) {
    const ring = this.add.circle(x, y, 26);
    ring.setStrokeStyle(5, 0x00a878, 1).setDepth(19);
    this.tweens.add({
      targets: ring,
      scale: 2.2,
      alpha: 0,
      duration: 360,
      onComplete: () => ring.destroy(),
    });

    const plus = this.add
      .text(x, y - 12, `+${MISSION_3_CONFIG.pointsPerMatch}`, {
        fontFamily: "'Baloo Da 2', system-ui, sans-serif",
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#ffe066',
        stroke: '#1b1b1b',
        strokeThickness: 6,
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({
      targets: plus,
      y: y - 78,
      alpha: 0,
      scale: 1.2,
      duration: 580,
      onComplete: () => plus.destroy(),
    });
  }

  handleMissionWin() {
    this.status = 'won';
    this.clearTimers();
    // GDD 6.5: Commit exactly 100 points on mission success
    this.score = MISSION_3_CONFIG.maxScore;

    const saved = recordMissionComplete(MISSION_3_CONFIG.id, this.score);
    AudioManager.playMeme('win', { volume: 0.9 });
    AudioManager.speak('সাবাশ মামা!', { cooldownMs: 900 });
    this.showDialogue(MISSION_3_CONFIG.dialogues.success, this.mama, '#d8f3dc', 1800);

    if (this.mamaAnim) this.mamaAnim.play('celebration', { showConfetti: true });
    if (this.apaAnim) this.apaAnim.play('fail');

    const { width, height } = this.getViewSize();
    const colors = [0xffe066, 0xe63946, 0x00a878, 0xffffff, 0x4cc9f0];
    for (let i = 0; i < 20; i += 1) {
      const piece = this.add.circle(
        width * 0.5 + Phaser.Math.Between(-100, 100),
        height * 0.42,
        Phaser.Math.Between(6, 10),
        colors[i % colors.length]
      );
      piece.setDepth(21);
      this.tweens.add({
        targets: piece,
        x: piece.x + Phaser.Math.Between(-180, 180),
        y: piece.y + Phaser.Math.Between(-140, 180),
        alpha: 0,
        scale: 0.2,
        duration: 850,
        onComplete: () => piece.destroy(),
      });
    }

    this.emitMissionState({ timeBonus: 0, highScore: saved.highScore });
  }

  handleMissionFail() {
    this.status = 'failed';
    this.inputLocked = true;
    this.clearTimers();
    AudioManager.playMeme('fail', { volume: 0.92 });
    if (this.mamaAnim) this.mamaAnim.play('fail');
    if (this.apaAnim) this.apaAnim.play('surprise', { showBadge: true });
    this.emitMissionState();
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

    const deskTopY = height * 0.56;

    // Bright rural checkpoint room / veranda backdrop
    const skyColors = [0x4cc9f0, 0x72d6f5, 0xa8e6f7, 0xdcf7e8];
    const bandH = deskTopY / skyColors.length;
    skyColors.forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillRect(0, i * bandH, width, bandH + 2);
    });

    // Soft green hills behind checkpoint window
    g.fillStyle(0x74c69d, 1);
    g.beginPath();
    g.moveTo(0, deskTopY);
    for (let x = 0; x <= width + 80; x += 70) {
      g.lineTo(x, deskTopY - 46 + Math.sin(x * 0.01) * 18);
    }
    g.lineTo(width, deskTopY);
    g.closePath();
    g.fillPath();

    // Cheerful checkpoint desk surface
    const d = this.deskGraphics;
    d.clear();
    d.fillStyle(0xbc6c25, 1);
    d.lineStyle(5, 0x1b1b1b, 1);
    d.fillRect(0, deskTopY, width, height - deskTopY);
    d.fillStyle(0xdda15e, 1);
    d.fillRect(0, deskTopY, width, 24);
    d.lineBetween(0, deskTopY, width, deskTopY);
    d.lineBetween(0, deskTopY + 24, width, deskTopY + 24);

    // Green desk mat pad under the 3 cards (tall portrait friendly)
    const matW = width - 32;
    const matH = 260;
    d.fillStyle(0x006a4e, 0.92);
    d.lineStyle(4, 0xf4c430, 1);
    d.fillRoundedRect((width - matW) / 2, deskTopY + 34, matW, matH, 20);
    d.strokeRoundedRect((width - matW) / 2, deskTopY + 34, matW, matH, 20);
  }

  layout(width, height) {
    this.drawBackdrop(width, height);

    const charScale = 0.62;
    const deskTopY = height * 0.56;
    if (this.apaAnim) {
      this.apaAnim.setBaseTransform(width * 0.19, deskTopY + 26, 0.56);
    }
    if (this.mamaAnim) {
      this.mamaAnim.setBaseTransform(width * 0.84, deskTopY + 18, charScale);
    }

    // Re-position active cards cleanly on resize without losing current round
    if (this.currentTarget && this.choiceCardNodes.length > 0 && this.status === 'playing') {
      const choices = this.choiceCardNodes.map((n) => n.getData('card'));
      this.clearCards();
      this.renderCards(this.currentTarget, choices);
    }
  }
}
