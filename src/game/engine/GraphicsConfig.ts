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
