import { constrained, touchDevice } from './GraphicsConfig';
import * as THREE from 'three';

/**
 * Procedural CanvasTexture generators for Bengali signboards, asphalt roads,
 * brick/rickshaw art stripes, and optional GLTF/GLB asset hooks for custom models.
 */
export class AssetLoader {
  mobileAnisotropy = 2;
  private signCache = new Map<string, THREE.CanvasTexture>();
  private roadTexture: THREE.CanvasTexture | null = null;
  private ruralRoadTexture: THREE.CanvasTexture | null = null;

  getRoadTexture(rural = false): THREE.CanvasTexture {
    if (!rural && this.roadTexture) return this.roadTexture;
    if (rural && this.ruralRoadTexture) return this.ruralRoadTexture;

    const canvas = document.createElement('canvas');
    const size = constrained && !touchDevice ? 256 : 512;
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(size / 512,size / 512);

    if (rural) {
      ctx.fillStyle = '#5c5346';
      ctx.fillRect(0, 0, 512, 512);
      // Subtle gravel/mud grain
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(92,64,51,0.28)' : 'rgba(130,118,98,0.22)';
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
      }
      // Worn center edge stripes
      ctx.fillStyle = 'rgba(235,215,175,0.45)';
      ctx.fillRect(20, 0, 10, 512);
      ctx.fillRect(482, 0, 10, 512);
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      for (let y = 0; y < 512; y += 96) {
        ctx.fillRect(252, y, 8, 48);
      }
    } else {
      ctx.fillStyle = '#252930';
      ctx.fillRect(0, 0, 512, 512);
      // Asphalt grain
      for (let i = 0; i < 1800; i++) {
        const g = 28 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgba(${g},${g + 2},${g + 6},0.45)`;
        ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
      }
      // Left/right shoulder yellow lines (BD highway style)
      ctx.fillStyle = '#eab308';
      ctx.fillRect(18, 0, 8, 512);
      ctx.fillRect(486, 0, 8, 512);
      // Lane dashes (4 lanes)
      ctx.fillStyle = 'rgba(248,250,252,0.8)';
      for (const lx of [136, 376]) {
        for (let y = 0; y < 512; y += 110) {
          ctx.fillRect(lx, y, 6, 56);
        }
      }
      // Double center median divider line
      ctx.fillStyle = '#facc15';
      ctx.fillRect(250, 0, 4, 512);
      ctx.fillRect(258, 0, 4, 512);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = touchDevice ? this.mobileAnisotropy : constrained ? 1 : 4;
    if (rural) this.ruralRoadTexture = tex;
    else this.roadTexture = tex;
    return tex;
  }

  getSignTexture(text: string, bg = '#14532d', fg = '#fef08a', border = '#f43f5e'): THREE.CanvasTexture {
    const key = `${text}|${bg}|${fg}|${border}`;
    const existing = this.signCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = border;
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, 498, 146);

    ctx.fillStyle = fg;
    ctx.font = 'bold 42px "Hind Siliguri", "Baloo Da 2", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 82, 460);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (touchDevice) tex.anisotropy = this.mobileAnisotropy;
    this.signCache.set(key, tex);
    return tex;
  }

  getArtBandTexture(): THREE.CanvasTexture {
    const key = '__truck_art__';
    const existing = this.signCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    const colors = ['#e11d48', '#facc15', '#16a34a', '#0284c7', '#f97316'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(i * 32, 0, 32, 64);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(i * 32 + 16, 32, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    if (touchDevice) tex.anisotropy = this.mobileAnisotropy;
    this.signCache.set(key, tex);
    return tex;
  }

  dispose(): void {
    this.roadTexture?.dispose();
    this.ruralRoadTexture?.dispose();
    for (const tex of this.signCache.values()) tex.dispose();
    this.signCache.clear();
  }
}
