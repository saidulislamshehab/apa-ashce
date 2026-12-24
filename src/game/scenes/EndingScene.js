import Phaser from 'phaser';
import { BaseScene } from './BaseScene';
import { SCENE_KEYS } from '../sceneKeys';
import { EventBus, EVENTS } from '../EventBus';
import { CharacterAnimator } from '../entities/CharacterAnimator';
import { AudioManager, playHorn, playVictoryFanfare } from '../../utils/audio';

/**
 * Ending Cinematic:
 * Apa's cartoon VIP vehicle turns around with comedic puffs and drives away,
 * while the Main Player, Guard Mama, and Cha-Wala celebrate with confetti!
 * Smoothly transitions to the Victory screen.
 */
export class EndingScene extends BaseScene {
  constructor() {
    super(SCENE_KEYS.ENDING);
    this.worldGraphics = null;
    this.booth = null;
    this.apaCar = null;
    this.player = null;
    this.mama = null;
    this.villager = null;
    this.animators = [];
    this.timers = [];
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
    this.animators = [];
    this.timers = [];

    const { width, height } = this.getViewSize();
    const isMobile = width < 640;

    this.worldGraphics = this.add.graphics().setDepth(0);
    this.drawWorld(width, height);

    const roadY = height * 0.64;
    this.booth = this.add
      .image(width * 0.54, roadY + 28, 'checkpoint')
      .setOrigin(0.5, 0.94)
      .setScale(0.72)
      .setDepth(4);

    // Apa's cartoon vehicle starts near the checkpoint, turns around & zooms left!
    this.apaCar = this.add
      .image(width * 0.34, roadY + 132, 'apa-vehicle')
      .setOrigin(0.5, 0.92)
      .setScale(0.74)
      .setDepth(8);

    this.player = this.add
      .image(width * 0.46, roadY + 196, 'player')
      .setOrigin(0.5, 0.94)
      .setScale(0.72)
      .setDepth(9);

    this.mama = this.add
      .image(width * 0.78, roadY + 188, 'guard-mama')
      .setOrigin(0.5, 0.94)
      .setScale(0.68)
      .setDepth(9);

    this.villager = this.add
      .image(width * 0.16, roadY + 188, 'villager')
      .setOrigin(0.5, 0.94)
      .setScale(0.6)
      .setDepth(7);

    const pAnim = new CharacterAnimator(this, this.player);
    const mAnim = new CharacterAnimator(this, this.mama);
    const vAnim = new CharacterAnimator(this, this.villager);
    this.animators.push(pAnim, mAnim, vAnim);

    // Allow Victory Screen buttons & Skip button to transition cleanly out of EndingScene
    const onReturnMenu = () => this.transitionTo(SCENE_KEYS.MENU);
    const onSkipEnding = () => {
      this.timers.forEach((t) => t && t.remove(false));
      this.timers = [];
      EventBus.emit(EVENTS.ENDING_COMPLETE);
    };
    EventBus.on(EVENTS.RETURN_TO_MENU, onReturnMenu);
    EventBus.on(EVENTS.ENDING_SKIP, onSkipEnding);

    this.registerCleanup(() => {
      EventBus.off(EVENTS.RETURN_TO_MENU, onReturnMenu);
      EventBus.off(EVENTS.ENDING_SKIP, onSkipEnding);
      this.timers.forEach((t) => t && t.remove(false));
      this.timers = [];
      this.animators.forEach((a) => a.destroy());
      this.animators = [];
    });

    this.cameras.main.fadeIn(300, 76, 201, 240);

    // Beat 1: Honk + comedic U-turn!
    playHorn();
    pAnim.play('surprise');
    mAnim.play('surprise');
    vAnim.play('surprise');

    this.timers.push(
      this.time.delayedCall(650, () => {
        AudioManager.playMeme('depart', { volume: 0.88 });
        // Flip vehicle around!
        this.tweens.add({
          targets: this.apaCar,
          scaleX: 0.08,
          duration: 240,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.apaCar.flipX = true;
            this.tweens.add({
              targets: this.apaCar,
              scaleX: isMobile ? 0.56 : 0.84,
              duration: 220,
              ease: 'Back.easeOut',
              onComplete: () => {
                // Zoom off left with comedic puffs!
                this.tweens.add({
                  targets: this.apaCar,
                  x: -360,
                  angle: -4,
                  duration: 1350,
                  ease: 'Quad.easeIn',
                });
              },
            });
          },
        });
      })
    );

    // Beat 2: Victory fanfare + big celebration!
    this.timers.push(
      this.time.delayedCall(1550, () => {
        AudioManager.playMeme('victory', { volume: 0.92 });
        AudioManager.speak('মামা, কামব্যাক ক্যানসেল!', { pitch: 1.1, rate: 1.02 });
        pAnim.play('celebration', { showConfetti: true });
        mAnim.play('celebration', { showConfetti: true });
        vAnim.play('celebration', { showConfetti: true });
        this.spawnConfettiShower(width, height);
      })
    );

    // Beat 3: Show Victory Screen!
    this.timers.push(
      this.time.delayedCall(3400, () => {
        EventBus.emit(EVENTS.ENDING_COMPLETE);
      })
    );

    EventBus.emit(EVENTS.GAME_READY, { scene: SCENE_KEYS.ENDING });
  }

  spawnConfettiShower(width, height) {
    const colors = [0xffe066, 0xe63946, 0x00a878, 0xffffff, 0x4cc9f0];
    for (let i = 0; i < 30; i += 1) {
      const piece = this.add.circle(
        Phaser.Math.Between(30, Math.max(60, width - 30)),
        Phaser.Math.Between(-30, height * 0.25),
        Phaser.Math.Between(6, 11),
        colors[i % colors.length]
      );
      piece.setDepth(20);
      this.tweens.add({
        targets: piece,
        y: height + 40,
        x: piece.x + Phaser.Math.Between(-80, 80),
        alpha: 0.2,
        duration: Phaser.Math.Between(1300, 2200),
        ease: 'Quad.easeIn',
        onComplete: () => piece.destroy(),
      });
    }
  }

  drawWorld(width, height) {
    const g = this.worldGraphics;
    g.clear();
    const horizonY = height * 0.54;
    const roadTopY = height * 0.72;

    const skyColors = [0x4cc9f0, 0x72d6f5, 0xa8e6f7, 0xdcf7e8, 0xfff3c4];
    const bandH = horizonY / skyColors.length;
    skyColors.forEach((col, i) => {
      g.fillStyle(col, 1);
      g.fillRect(0, i * bandH, width, bandH + 2);
    });

    g.fillStyle(0x74c69d, 1);
    g.fillRect(0, horizonY - 10, width, roadTopY - horizonY + 18);
    g.fillStyle(0xf4c430, 0.85);
    g.fillRect(0, horizonY + (roadTopY - horizonY) * 0.42, width, (roadTopY - horizonY) * 0.24);
    g.fillStyle(0x2d6a4f, 1);
    g.fillRect(0, roadTopY - 12, width, height - roadTopY + 16);
    g.fillStyle(0x5c677d, 1);
    g.fillRect(0, roadTopY + 24, width, (height - roadTopY) * 0.64);
  }
}
