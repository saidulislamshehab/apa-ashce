import Phaser from 'phaser';

/**
 * Reusable lightweight cartoon animation controller for Phaser targets.
 * Uses pure transform tweens & tiny graphic pop-icons (zero sprite-sheet overhead),
 * keeping frame rates smooth even on low-end mobile devices.
 *
 * Supported states:
 * - idle
 * - walk
 * - run
 * - jump
 * - surprise
 * - confusion
 * - celebration
 * - fail
 */
export class CharacterAnimator {
  constructor(scene, target, baseScale = 1) {
    this.scene = scene;
    this.target = target;
    this.baseScale = baseScale;
    this.baseY = target ? target.y : 0;
    this.currentState = null;
    this._activeTween = null;
    this._badgeNodes = [];
  }

  setBaseTransform(x, y, scale) {
    if (!this.target) return;
    if (typeof x === 'number') this.target.x = x;
    if (typeof y === 'number') {
      this.target.y = y;
      this.baseY = y;
    }
    if (typeof scale === 'number') {
      this.baseScale = scale;
      this.target.setScale(scale);
    }
  }

  stopAll() {
    if (this._activeTween) {
      this._activeTween.stop();
      this._activeTween = null;
    }
    if (this.scene && this.target) {
      this.scene.tweens.killTweensOf(this.target);
      this.target.setScale(this.baseScale);
      this.target.setAngle(0);
    }
    this._clearBadges();
  }

  _clearBadges() {
    while (this._badgeNodes.length > 0) {
      const node = this._badgeNodes.pop();
      if (node && node.scene) {
        node.destroy();
      }
    }
  }

  _spawnReactionBadge(symbol, colorHex, bgHex = '#fffdf0', offsetX = 0) {
    if (!this.scene || !this.target) return;
    this._clearBadges();

    const yPos = this.target.y - this.target.displayHeight * 0.96 - 16;
    const xPos = this.target.x + offsetX;

    const badge = this.scene.add.container(xPos, yPos).setDepth(25);
    const circle = this.scene.add.circle(0, 0, 22, Phaser.Display.Color.HexStringToColor(bgHex).color);
    circle.setStrokeStyle(3.5, 0x1b1b1b);

    const text = this.scene.add
      .text(0, 1, symbol, {
        fontFamily: "'Baloo Da 2', system-ui, sans-serif",
        fontSize: '26px',
        fontStyle: 'bold',
        color: colorHex,
      })
      .setOrigin(0.5);

    badge.add([circle, text]);
    badge.setScale(0.2);
    this._badgeNodes.push(badge);

    this.scene.tweens.add({
      targets: badge,
      scale: 1,
      y: yPos - 18,
      duration: 240,
      ease: 'Back.easeOut',
    });

    this.scene.tweens.add({
      targets: badge,
      alpha: 0,
      duration: 300,
      delay: 1100,
      onComplete: () => {
        if (badge.scene) badge.destroy();
      },
    });
  }

  play(state, options = {}) {
    if (!this.scene || !this.target) return;
    this.stopAll();
    this.currentState = state;

    switch (state) {
      case 'idle':
        this.idle();
        break;
      case 'walk':
        this.walk();
        break;
      case 'run':
        this.run();
        break;
      case 'jump':
        this.jump(options);
        break;
      case 'surprise':
        this.surprise(options);
        break;
      case 'confusion':
        this.confusion(options);
        break;
      case 'celebration':
        this.celebration(options);
        break;
      case 'fail':
        this.fail(options);
        break;
      case 'stomp':
        this.stomp();
        break;
      case 'angryShake':
        this.angryShake();
        break;
      default:
        this.idle();
        break;
    }
  }

  blink() {
    if (!this.scene || !this.target) return;
    // Expressive subtle cartoon micro-squash "blink" beat
    const prevScaleY = this.target.scaleY;
    this.scene.tweens.add({
      targets: this.target,
      scaleY: prevScaleY * 0.94,
      duration: 75,
      yoyo: true,
      ease: 'Sine.easeInOut',
    });
  }

  hit() {
    if (!this.scene || !this.target) return;
    this.target.setTint(0xffccd5);
    this.scene.time.delayedCall(180, () => {
      if (this.target) this.target.clearTint();
    });
    this._spawnReactionBadge('★', '#ffe066', '#e63946', 12);
    this.scene.tweens.add({
      targets: this.target,
      angle: { from: -12, to: 12 },
      duration: 75,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        if (this.target) this.target.setAngle(0);
      },
    });
  }

  stomp() {
    if (!this.scene || !this.target) return;
    this.stopAll();
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      y: this.baseY - 18,
      scaleX: this.baseScale * 1.12,
      scaleY: this.baseScale * 0.86,
      duration: 95,
      yoyo: true,
      repeat: 1,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (!this.target) return;
        this.target.y = this.baseY;
        this.target.setScale(this.baseScale);
      },
    });
  }

  angryShake() {
    if (!this.scene || !this.target) return;
    this.stopAll();
    this._spawnReactionBadge('!', '#ffe066', '#e63946', 0);
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      angle: { from: -9, to: 9 },
      duration: 85,
      yoyo: true,
      repeat: 4,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (this.target) this.target.setAngle(0);
      },
    });
  }

  idle() {
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      scaleY: { from: this.baseScale, to: this.baseScale * 0.96 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  walk() {
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      y: { from: this.baseY, to: this.baseY - 12 },
      angle: { from: -4, to: 4 },
      duration: 280,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  run() {
    this.target.setAngle(10);
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      y: { from: this.baseY, to: this.baseY - 22 },
      scaleX: { from: this.baseScale * 1.05, to: this.baseScale * 0.96 },
      scaleY: { from: this.baseScale * 0.95, to: this.baseScale * 1.05 },
      duration: 160,
      yoyo: true,
      repeat: -1,
      ease: 'Quad.easeOut',
    });
  }

  jump({ height = 84, duration = 480, onComplete } = {}) {
    // Quick anticipation squash -> arc -> landing squash
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      y: this.baseY - height,
      scaleY: this.baseScale * 1.12,
      scaleX: this.baseScale * 0.9,
      duration: duration * 0.5,
      ease: 'Quad.easeOut',
      yoyo: true,
      onComplete: () => {
        this.target.y = this.baseY;
        this.scene.tweens.add({
          targets: this.target,
          scaleY: this.baseScale * 0.84,
          scaleX: this.baseScale * 1.14,
          duration: 110,
          yoyo: true,
          ease: 'Quad.easeOut',
          onComplete: () => {
            this.target.setScale(this.baseScale);
            if (typeof onComplete === 'function') onComplete();
          },
        });
      },
    });
  }

  surprise({ showBadge = true } = {}) {
    if (showBadge) {
      this._spawnReactionBadge('!', '#e63946', '#ffe066', 0);
    }
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      y: this.baseY - 34,
      scaleY: this.baseScale * 1.16,
      scaleX: this.baseScale * 0.88,
      duration: 150,
      yoyo: true,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.target.y = this.baseY;
        this.target.setScale(this.baseScale);
      },
    });
  }

  confusion({ showBadge = true } = {}) {
    if (showBadge) {
      this._spawnReactionBadge('?', '#006a4e', '#fffdf0', 10);
    }
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      angle: { from: -9, to: 9 },
      duration: 240,
      yoyo: true,
      repeat: 3,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.target.setAngle(0);
      },
    });
  }

  celebration({ showConfetti = true } = {}) {
    if (showConfetti) {
      const colors = [0xf4c430, 0xe63946, 0x00a878, 0xffffff];
      for (let i = 0; i < 8; i += 1) {
        const star = this.scene.add.circle(
          this.target.x,
          this.target.y - this.target.displayHeight * 0.72,
          6,
          colors[i % colors.length]
        );
        star.setDepth(24);
        const angle = (Math.PI * 2 * i) / 8 - Math.PI / 2;
        this.scene.tweens.add({
          targets: star,
          x: star.x + Math.cos(angle) * (54 + Math.random() * 24),
          y: star.y + Math.sin(angle) * (46 + Math.random() * 24) - 24,
          alpha: 0,
          scale: 0.2,
          duration: 680,
          ease: 'Quad.easeOut',
          onComplete: () => star.destroy(),
        });
      }
    }

    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      y: { from: this.baseY, to: this.baseY - 38 },
      angle: { from: -7, to: 7 },
      duration: 220,
      yoyo: true,
      repeat: -1,
      ease: 'Quad.easeOut',
    });
  }

  fail() {
    this._spawnReactionBadge('💦', '#1d3557', '#caf0f8', 18);
    this._activeTween = this.scene.tweens.add({
      targets: this.target,
      scaleY: this.baseScale * 0.78,
      scaleX: this.baseScale * 1.18,
      angle: { from: -8, to: 8 },
      duration: 140,
      yoyo: true,
      repeat: 3,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.target.setAngle(-10);
        this.target.setScale(this.baseScale * 1.05, this.baseScale * 0.86);
      },
    });
  }

  destroy() {
    this.stopAll();
    this.scene = null;
    this.target = null;
  }
}
