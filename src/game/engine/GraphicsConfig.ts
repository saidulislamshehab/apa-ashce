import type { GraphicsQuality } from '../../types/game';

export interface GraphicsPreset {
  pixelRatioCap: number;
  shadows: boolean;
  shadowMapSize: number;
  antialias: boolean;
  maxTraffic: number;
  maxParticles: number;
  rainCount: number;
  envPropDensity: number;
  drawDistance: number;
  fogScale: number;
}

export const GRAPHICS_PRESETS: Record<GraphicsQuality, GraphicsPreset> = {
  low: {
    pixelRatioCap: 1.0,
    shadows: false,
    shadowMapSize: 512,
    antialias: false,
    maxTraffic: 16,
    maxParticles: 90,
    rainCount: 160,
    envPropDensity: 0.55,
    drawDistance: 175,
    fogScale: 1.25,
  },
  medium: {
    pixelRatioCap: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    antialias: true,
    maxTraffic: 26,
    maxParticles: 180,
    rainCount: 340,
    envPropDensity: 0.85,
    drawDistance: 230,
    fogScale: 1.0,
  },
  high: {
    pixelRatioCap: 2.0,
    shadows: true,
    shadowMapSize: 2048,
    antialias: true,
    maxTraffic: 36,
    maxParticles: 300,
    rainCount: 550,
    envPropDensity: 1.15,
    drawDistance: 290,
    fogScale: 0.9,
  },
};

export const touchDevice = navigator.maxTouchPoints > 0 || matchMedia('(any-pointer: coarse)').matches;
const memory = (navigator as Navigator & {deviceMemory?:number}).deviceMemory;
export const constrained = (navigator.hardwareConcurrency || 8) <= 4 || (memory ?? 8) <= 3;

// Only change visual budgets. Road generation and traffic share the mission RNG.
export function visualPreset(quality: GraphicsQuality) {
  const base = GRAPHICS_PRESETS[quality];
  if (!touchDevice && !constrained) return base;
  const limit = constrained ? GRAPHICS_PRESETS.low : GRAPHICS_PRESETS.medium;
  return {
    ...base,
    antialias: touchDevice && base.antialias,
    pixelRatioCap: touchDevice && quality !== 'low' ? (quality === 'high' ? 2.5 : 2) : base.pixelRatioCap,
    fogScale: base.fogScale * (touchDevice ? 0.78 : 1),
    shadows: base.shadows && !constrained && quality === 'high',
    shadowMapSize: Math.min(base.shadowMapSize, limit.shadowMapSize),
    maxParticles: Math.min(base.maxParticles, limit.maxParticles),
    rainCount: Math.min(base.rainCount, limit.rainCount),
  };
}

export class RenderBudget {
  private scale = 1;
  private elapsed = 0;
  private samples = 0;
  private fastWindows = 0;
  frameTarget = constrained ? 30 : 60;
  private recoveryWindows = 0;
  constructor(private cap: number, private resolution: number) {}

  ratio(w:number,h:number) {
    const pixels = touchDevice ? (constrained ? 1600000 : 3500000) : constrained ? 640000 : 4200000;
    const ceiling = Math.min(Math.min(devicePixelRatio || 1, this.cap) * this.resolution, Math.sqrt(pixels / (w * h)));
    const minimum = touchDevice ? Math.min(ceiling, 0.75 * this.resolution) : 0;
    return Math.max(minimum, ceiling * this.scale);
  }

  // Require sustained headroom before stepping up. Ignore background-tab gaps.
  sample(seconds:number) {
    if(seconds <= 0 || seconds > (touchDevice ? 2 : .5) || document.hidden) return false;
    this.elapsed += seconds;
    this.samples++;
    if(this.elapsed < 1.5) return false;
    const fps = this.samples/this.elapsed;
    this.elapsed = this.samples = 0;
    const old = this.scale;
    const target = touchDevice ? this.frameTarget : 60;
    if(fps < target * .8) {
      this.scale = Math.max(touchDevice ? .3 : .55, old - .15);
      this.fastWindows = 0;
    } else if(fps >= target * .96 && ++this.fastWindows >= 3) {
      this.scale = Math.min(1, old + .08);
      this.fastWindows = 0;
    } else if(fps < target * .96) this.fastWindows = 0;
    if (touchDevice) {
      if (this.scale <= .55 && fps < 46) this.frameTarget = 30;
      this.recoveryWindows = this.frameTarget === 30 && fps >= 29 && this.scale >= .95 ? this.recoveryWindows + 1 : 0;
      if (this.recoveryWindows >= 12) {
        this.frameTarget = 60;
        this.recoveryWindows = 0;
      }
    }
    return old !== this.scale;
  }
}
