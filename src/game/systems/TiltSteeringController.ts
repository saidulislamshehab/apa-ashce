import type { TiltSensitivity } from '../../types/game';

export type TiltPermissionState = 'unknown' | 'granted' | 'denied' | 'unsupported' | 'error';

export interface TiltSensitivityParams {
  maxAngleDeg: number;
  deadzoneDeg: number;
  smoothingAlpha: number;
  labelEn: string;
  labelBn: string;
}

export const TILT_SENSITIVITY_CONFIG: Record<TiltSensitivity, TiltSensitivityParams> = {
  low: {
    maxAngleDeg: 34,
    deadzoneDeg: 5.5,
    smoothingAlpha: 0.14,
    labelEn: 'Low',
    labelBn: 'কম',
  },
  medium: {
    maxAngleDeg: 24,
    deadzoneDeg: 4.0,
    smoothingAlpha: 0.22,
    labelEn: 'Medium',
    labelBn: 'মাঝারি',
  },
  high: {
    maxAngleDeg: 16,
    deadzoneDeg: 2.8,
    smoothingAlpha: 0.34,
    labelEn: 'High',
    labelBn: 'বেশি',
  },
};

export interface TiltSteeringStatus {
  supported: boolean;
  requiresPermission: boolean;
  enabled: boolean;
  permission: TiltPermissionState;
  connected: boolean;
  calibrated: boolean;
  sensitivity: TiltSensitivity;
  currentInput: number;
}

type OrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

/**
 * Reusable Gyroscope-Based Tilt Steering Controller.
 * - Handles iOS 13+ DeviceOrientationEvent.requestPermission() safely
 * - Supports both portrait (gamma) & landscape (beta with angle sign)
 * - Auto-recalibrates cleanly on orientation change (zero steering jumps)
 * - Configurable deadzone, clamp, and low-pass smoothing
 * - Avoids duplicate event listeners and cleans up cleanly
 */
export class TiltSteeringController {
  private enabled = false;
  private listening = false;
  private sensitivity: TiltSensitivity = 'medium';
  private permission: TiltPermissionState = 'unknown';
  private connected = false;
  private calibrated = false;
  private neutralAngle = 0;
  private lastRawAngle = 0;
  private smoothedSteer = 0;
  private needsRecalibrateOnNextSample = false;
  private paused = false;

  private boundOrientation = (e: DeviceOrientationEvent) => this.handleDeviceOrientation(e);
  private boundOrientationChange = () => this.handleOrientationChange();

  isSupported(): boolean {
    return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
  }

  requiresPermission(): boolean {
    if (!this.isSupported()) return false;
    const dev = window.DeviceOrientationEvent as OrientationEventWithPermission | undefined;
    return typeof dev?.requestPermission === 'function';
  }

  initializeTiltSteering(sensitivity: TiltSensitivity = 'medium'): void {
    this.sensitivity = sensitivity;
    if (!this.isSupported()) {
      this.permission = 'unsupported';
    } else if (!this.requiresPermission() && this.permission === 'unknown') {
      this.permission = 'granted';
    }
  }

  async requestSensorPermission(): Promise<TiltPermissionState> {
    if (!this.isSupported()) {
      this.permission = 'unsupported';
      return 'unsupported';
    }
    const dev = window.DeviceOrientationEvent as OrientationEventWithPermission | undefined;
    if (typeof dev?.requestPermission === 'function') {
      try {
        const result = await dev.requestPermission();
        this.permission = result === 'granted' ? 'granted' : 'denied';
      } catch {
        this.permission = 'error';
      }
      return this.permission;
    }
    this.permission = 'granted';
    return 'granted';
  }

  private getScreenAngle(): number {
    if (typeof window === 'undefined') return 0;
    const so = window.screen?.orientation?.angle;
    if (typeof so === 'number') return so;
    const legacy = (window as Window & { orientation?: number }).orientation;
    return typeof legacy === 'number' ? legacy : 0;
  }

  private extractRawHorizontalTilt(event: DeviceOrientationEvent): number | null {
    const isLandscape = window.innerWidth > window.innerHeight;
    if (isLandscape) {
      if (typeof event.beta !== 'number' || Number.isNaN(event.beta)) return null;
      const angle = this.getScreenAngle();
      // Landscape-left (90 deg): tilting left/right corresponds to +beta
      // Landscape-right (270 or -90 deg): sign flips
      const sign = angle === 270 || angle === -90 ? -1 : 1;
      return sign * event.beta;
    }
    if (typeof event.gamma !== 'number' || Number.isNaN(event.gamma)) return null;
    return event.gamma;
  }

  handleDeviceOrientation(event: DeviceOrientationEvent): void {
    const raw = this.extractRawHorizontalTilt(event);
    if (raw === null) return;

    this.connected = true;
    this.lastRawAngle = raw;

    if (!this.enabled || this.paused) {
      this.smoothedSteer = 0;
      return;
    }

    if (this.needsRecalibrateOnNextSample) {
      this.neutralAngle = raw;
      this.smoothedSteer = 0;
      this.calibrated = true;
      this.needsRecalibrateOnNextSample = false;
      return;
    }

    const cfg = TILT_SENSITIVITY_CONFIG[this.sensitivity];
    const delta = raw - this.neutralAngle;
    const absDelta = Math.abs(delta);

    let target = 0;
    if (absDelta > cfg.deadzoneDeg) {
      const normalized = (absDelta - cfg.deadzoneDeg) / (cfg.maxAngleDeg - cfg.deadzoneDeg);
      target = Math.sign(delta) * Math.min(1, Math.max(0, normalized));
    }

    // Exponential low-pass filter for silky smooth steering without jitter
    this.smoothedSteer += (target - this.smoothedSteer) * cfg.smoothingAlpha;
    if (Math.abs(this.smoothedSteer) < 0.004 && target === 0) {
      this.smoothedSteer = 0;
    }
  }

  private handleOrientationChange(): void {
    // Prevent sudden steering jump when user rotates portrait <-> landscape
    this.smoothedSteer = 0;
    this.needsRecalibrateOnNextSample = true;
  }

  calibrateSteering(): boolean {
    if (!this.connected) {
      this.neutralAngle = 0;
      this.smoothedSteer = 0;
      this.needsRecalibrateOnNextSample = true;
      return false;
    }
    this.neutralAngle = this.lastRawAngle;
    this.smoothedSteer = 0;
    this.calibrated = true;
    this.needsRecalibrateOnNextSample = false;
    return true;
  }

  setSteeringSensitivity(level: TiltSensitivity): void {
    this.sensitivity = level;
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.smoothedSteer = 0;
  }

  enableTiltSteering(): void {
    if (!this.isSupported()) {
      this.permission = 'unsupported';
      this.enabled = false;
      return;
    }
    this.enabled = true;
    this.smoothedSteer = 0;
    this.needsRecalibrateOnNextSample = !this.calibrated;
    if (!this.listening) {
      window.addEventListener('deviceorientation', this.boundOrientation, true);
      window.addEventListener('orientationchange', this.boundOrientationChange);
      window.addEventListener('resize', this.boundOrientationChange);
      this.listening = true;
    }
  }

  disableTiltSteering(): void {
    this.enabled = false;
    this.smoothedSteer = 0;
    if (this.listening) {
      window.removeEventListener('deviceorientation', this.boundOrientation, true);
      window.removeEventListener('orientationchange', this.boundOrientationChange);
      window.removeEventListener('resize', this.boundOrientationChange);
      this.listening = false;
    }
  }

  getSteeringInput(): number {
    if (!this.enabled || this.paused) return 0;
    return Math.max(-1, Math.min(1, this.smoothedSteer));
  }

  isConnected(): boolean {
    return this.connected;
  }

  getStatus(): TiltSteeringStatus {
    return {
      supported: this.isSupported(),
      requiresPermission: this.requiresPermission(),
      enabled: this.enabled,
      permission: this.permission,
      connected: this.connected,
      calibrated: this.calibrated,
      sensitivity: this.sensitivity,
      currentInput: this.getSteeringInput(),
    };
  }

  cleanupTiltSteering(): void {
    this.disableTiltSteering();
    this.connected = false;
  }
}

/** Shared singleton for Settings UI permission/status queries */
export const sharedTiltController = new TiltSteeringController();
