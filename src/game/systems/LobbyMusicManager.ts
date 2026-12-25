import { Howl } from 'howler';
import { AUDIO_MANIFEST } from '../../data/audioManifest';
import type { SettingsState } from '../../types/game';

/**
 * Persistent background lobby music manager.
 * Plays at a dim, comfortable volume from the intro and across every menu
 * (main menu, mission select, garage, leaderboard, achievements, settings,
 * how-to-play) and fades out smoothly once active gameplay begins.
 */
class LobbyMusicManager {
  private howl: Howl | null = null;
  private shouldPlay = false;
  private targetVolume = 0.16;
  private unlockBound = false;
  private visibilityBound = false;

  private bindVisibility(): void {
    if (this.visibilityBound) return;
    this.visibilityBound = true;
    const onVisibility = () => {
      if (!this.howl) return;
      if (document.hidden) {
        if (this.howl.playing()) {
          this.howl.pause();
        }
      } else if (this.shouldPlay && this.targetVolume > 0.005 && !this.howl.playing()) {
        this.howl.volume(0);
        const id = this.howl.play();
        this.howl.fade(0, this.targetVolume, 400, id);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', () => {
      if (this.howl?.playing()) this.howl.pause();
    });
  }

  private ensureHowl(): Howl | null {
    this.bindVisibility();
    if (this.howl) return this.howl;
    const entry = AUDIO_MANIFEST.music_lobby;
    if (!entry?.enabled) return null;
    this.howl = new Howl({
      src: [entry.url],
      loop: true,
      volume: 0,
      preload: true,
      html5: true,
    });
    return this.howl;
  }

  private bindUnlock(): void {
    if (this.unlockBound) return;
    this.unlockBound = true;
    const onGesture = () => {
      if (this.shouldPlay && this.howl && !this.howl.playing() && this.targetVolume > 0.005) {
        this.howl.play();
        this.howl.fade(0, this.targetVolume, 600);
      }
      window.removeEventListener('pointerdown', onGesture);
      window.removeEventListener('keydown', onGesture);
      this.unlockBound = false;
    };
    window.addEventListener('pointerdown', onGesture, { once: true });
    window.addEventListener('keydown', onGesture, { once: true });
  }

  sync(active: boolean, settings: SettingsState): void {
    this.shouldPlay = active;
    const baseVol = AUDIO_MANIFEST.music_lobby?.volume ?? 0.22;
    const master = settings.masterVolume ?? 1;
    this.targetVolume = settings.muted ? 0 : Math.max(0, Math.min(1, baseVol * settings.musicVolume * master));

    const howl = this.ensureHowl();
    if (!howl) return;

    if (!active || this.targetVolume <= 0.005 || document.hidden) {
      if (howl.playing()) {
        const cur = howl.volume();
        howl.fade(cur, 0, 500);
        window.setTimeout(() => {
          if (!this.shouldPlay || this.targetVolume <= 0.005) {
            howl.pause();
          }
        }, 520);
      }
      return;
    }

    if (!howl.playing()) {
      howl.volume(0);
      const id = howl.play();
      howl.fade(0, this.targetVolume, 700, id);
      this.bindUnlock();
    } else {
      howl.volume(this.targetVolume);
    }
  }
}

export const lobbyMusic = new LobbyMusicManager();
