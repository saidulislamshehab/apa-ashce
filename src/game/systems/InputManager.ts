import type { SteeringMode, TiltSensitivity } from '../../types/game';
import { sharedTiltController } from './TiltSteeringController';

export interface ControlInput {
  throttle: boolean;
  brake: boolean;
  left: boolean;
  right: boolean;
  steerAnalog: number; // -1..1 (keyboard, touch buttons, virtual joystick, or gyroscope)
  drift: boolean;
  nitro: boolean;
  horn: boolean;
}

export class InputManager {
  private paused = false;
  private keys = new Set<string>();
  private touch = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    drift: false,
    nitro: false,
  };
  private steeringMode: SteeringMode = 'joystick';
  private joystickSteer = 0;
  private onPauseToggle?: () => void;
  private onHorn?: () => void;
  private tilt = sharedTiltController;

  setPaused(value: boolean) {
    this.paused = value;
    this.tilt.setPaused(value);
    this.boundBlur();
  }

  private boundBlur = () => {
    this.joystickSteer = 0;
    this.keys.clear();
    for (const key of Object.keys(this.touch) as (keyof typeof this.touch)[]) {
      this.touch[key] = false;
    }
  };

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

  attach(onPauseToggle?: () => void, onHorn?: () => void): void {
    this.onPauseToggle = onPauseToggle;
    this.onHorn = onHorn;
    window.addEventListener('keydown', this.boundKeyDown, { passive: false });
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);
    if (this.steeringMode === 'tilt') {
      this.tilt.enableTiltSteering();
    } else {
      this.tilt.disableTiltSteering();
    }
  }

  detach(): void {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);
    this.tilt.disableTiltSteering();
    this.boundBlur();
  }

  setSteeringMode(mode: SteeringMode): void {
    this.steeringMode = mode;
    this.joystickSteer = 0;
    this.touch.left = false;
    this.touch.right = false;
    if (mode === 'tilt') {
      this.tilt.enableTiltSteering();
    } else {
      this.tilt.disableTiltSteering();
    }
  }

  setTiltSensitivity(level: TiltSensitivity): void {
    this.tilt.setSteeringSensitivity(level);
  }

  setTiltEnabled(enabled: boolean): void {
    this.setSteeringMode(enabled ? 'tilt' : 'joystick');
  }

  calibrateTilt(): boolean {
    return this.tilt.calibrateSteering();
  }

  setTouch(partial: Partial<typeof this.touch> & { joystickSteer?: number }): void {
    if (this.paused) return;
    if (typeof partial.joystickSteer === 'number') {
      this.joystickSteer = Math.max(-1, Math.min(1, partial.joystickSteer));
    }
    const { joystickSteer: _ignored, ...buttons } = partial;
    Object.assign(this.touch, buttons);
  }

  read(): ControlInput {
    const k = this.keys;
    const kbLeft = k.has('KeyA') || k.has('ArrowLeft');
    const kbRight = k.has('KeyD') || k.has('ArrowRight');
    const throttle = k.has('KeyW') || k.has('ArrowUp') || this.touch.throttle;
    const brake = k.has('KeyS') || k.has('ArrowDown') || this.touch.brake;
    const drift = k.has('Space') || this.touch.drift;
    const nitro = k.has('ShiftLeft') || k.has('ShiftRight') || this.touch.nitro;

    // Desktop keyboard always takes immediate priority when pressed.
    // On mobile, ONLY the selected steering mode affects steering (zero fighting).
    let steerAnalog = 0;
    let left = kbLeft;
    let right = kbRight;

    if (kbLeft || kbRight) {
      steerAnalog = (kbRight ? 1 : 0) - (kbLeft ? 1 : 0);
    } else if (this.steeringMode === 'tilt') {
      steerAnalog = this.tilt.getSteeringInput();
      left = steerAnalog < -0.15;
      right = steerAnalog > 0.15;
    } else if (Math.abs(this.joystickSteer) > 0.02 || this.steeringMode === 'joystick') {
      steerAnalog = this.joystickSteer;
      left = steerAnalog < -0.15;
      right = steerAnalog > 0.15;
    } else {
      left = this.touch.left;
      right = this.touch.right;
      steerAnalog = (right ? 1 : 0) - (left ? 1 : 0);
    }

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

  getSteeringMode(): SteeringMode {
    return this.steeringMode;
  }

  getTiltSteeringValue(): number {
    return this.tilt.getSteeringInput();
  }

  isTiltConnected(): boolean {
    return this.tilt.isConnected();
  }

  isTiltActive(): boolean {
    return this.steeringMode === 'tilt' && Math.abs(this.tilt.getSteeringInput()) > 0.05;
  }
}
