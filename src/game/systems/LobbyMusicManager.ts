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
  private pauseTimer: number | null = null;

  private clearPauseTimer(): void {
    if (this.pauseTimer !== null) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
  }

  private bindVisibility(): void {
    if (this.visibilityBound) return;
    this.visibilityBound = true;
    const pauseMusic = () => {
      if (this.howl?.playing()) {
        this.howl.pause();
      }
    };
    const resumeMusic = () => {
      if (!this.howl || document.hidden) return;
      if (this.shouldPlay && this.targetVolume > 0.005 && !this.howl.playing()) {
        this.howl.volume(this.targetVolume);
        this.howl.play();
        this.bindUnlock();
      }
    };
    const onVisibility = () => {
      if (document.hidden) pauseMusic();
      else resumeMusic();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', pauseMusic);
    window.addEventListener('focus', resumeMusic);
    window.addEventListener('pagehide', pauseMusic);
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
      this.clearPauseTimer();
      if (howl.playing()) {
        if (settings.muted) {
          howl.volume(0);
          howl.pause();
        } else {
          const cur = howl.volume();
          howl.fade(cur, 0, 400);
          this.pauseTimer = window.setTimeout(() => {
            this.pauseTimer = null;
            if (!this.shouldPlay || this.targetVolume <= 0.005 || document.hidden) {
              howl.pause();
            }
          }, 420);
        }
      }
      return;
    }

    // Cancel any pending fade-out pause timer immediately on unmute/resume
    this.clearPauseTimer();
    howl.off('fade');

    if (!howl.playing()) {
      howl.volume(this.targetVolume);
      howl.play();
      this.bindUnlock();
    } else {
      howl.volume(this.targetVolume);
    }
  }
}

export const lobbyMusic = new LobbyMusicManager();
