export interface ControlInput {
  throttle: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  steerAnalog: number; // -1..1 (used by tilt/touch)
  drift: boolean;
  nitro: boolean;
  horn: boolean;
}

export class InputManager {
  private paused = false;
  setPaused(value: boolean) {
    this.paused = value;
    this.boundBlur();
  }
  private boundBlur = () => {
    this.tiltSteer = 0;
    this.keys.clear();
    for (const key of Object.keys(this.touch) as (keyof typeof this.touch)[]) this.touch[key] = false;
  }
  private keys = new Set<string>();
  private touch = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    drift: false,
    nitro: false,
  };
  private tiltEnabled = false;
  private tiltSteer = 0;
  private onPauseToggle?: () => void;
  private onHorn?: () => void;

  private boundKeyDown = (e: KeyboardEvent) => {
    if (this.paused && e.code !== 'Escape') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'Escape' && !e.repeat) {
      this.onPauseToggle?.();
      return;
    }
    if (e.code === 'KeyH' && !e.repeat) {
      this.onHorn?.();
    }
    this.keys.add(e.code);
  };

  private boundKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private boundOrientation = (e: DeviceOrientationEvent) => {
    if (this.paused || !this.tiltEnabled) {
      this.tiltSteer = 0;
      return;
    }
    const angle = screen.orientation?.angle ?? (window as Window & {orientation?:number}).orientation;
    const sign = angle === 270 || angle === -90 ? -1 : 1;
    const raw = window.innerWidth > window.innerHeight ? sign * (e.beta ?? 0) : (e.gamma ?? 0);
    const deadzone = 4;
    const clamped = Math.max(-28, Math.min(28, raw));
    if (Math.abs(clamped) < deadzone) this.tiltSteer = 0;
    else this.tiltSteer = Math.sign(clamped) * ((Math.abs(clamped) - deadzone) / (28 - deadzone));
  };

  attach(onPauseToggle?: () => void, onHorn?: () => void): void {
    this.onPauseToggle = onPauseToggle;
    this.onHorn = onHorn;
    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    window.addEventListener('deviceorientation', this.boundOrientation);
  }

  detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    window.removeEventListener('deviceorientation', this.boundOrientation);
    this.boundBlur();
  }

  setTiltEnabled(enabled: boolean): void {
    this.tiltEnabled = enabled;
    if (!enabled) this.tiltSteer = 0;
  }

  setTouch(partial: Partial<typeof this.touch>): void {
    if (!this.paused) Object.assign(this.touch, partial);
  }

  read(): ControlInput {
    const k = this.keys;
    const left = k.has('KeyA') || k.has('ArrowLeft') || this.touch.left;
    const right = k.has('KeyD') || k.has('ArrowRight') || this.touch.right;
    const throttle = k.has('KeyW') || k.has('ArrowUp') || this.touch.throttle;
    const brake = k.has('KeyS') || k.has('ArrowDown') || this.touch.brake;
    const drift = k.has('Space') || this.touch.drift;
    const nitro = k.has('ShiftLeft') || k.has('ShiftRight') || this.touch.nitro;
    let steerAnalog = 0;
    if (left) steerAnalog -= 1;
    if (right) steerAnalog += 1;
    if (steerAnalog === 0 && this.tiltEnabled) steerAnalog = this.tiltSteer;
    return {
      throttle,
      brake,
      left,
      right,
      steerAnalog,
      drift,
      nitro,
      horn: k.has('KeyH'),
    };
  }

  isTiltActive(): boolean {
    return this.tiltEnabled && Math.abs(this.tiltSteer) > 0.05;
  }
}
