import * as THREE from 'three';
import type { GhostSample } from '../../types/game';

export class GhostSystem {
  private samples: GhostSample[] = [];
  private recordTimer = 0;
  private playback: GhostSample[] = [];
  private ghostMesh: THREE.Group | null = null;

  constructor(private scene: THREE.Scene) {}

  setPlayback(data: GhostSample[] | undefined): void {
    this.clearMesh();
    this.playback = data && data.length > 2 ? data : [];
    if (this.playback.length > 2) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.85, 4.1),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        })
      );
      body.position.y = 0.72;
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, 0.62, 2.1),
        new THREE.MeshBasicMaterial({
          color: 0xe0f2fe,
          transparent: true,
          opacity: 0.22,
          depthWrite: false,
        })
      );
      cab.position.set(0, 1.38, -0.1);
      group.add(body, cab);
      this.ghostMesh = group;
      this.scene.add(group);
    }
  }

  resetRecording(): void {
    this.samples = [];
    this.recordTimer = 0;
  }

  record(t: number, x: number, z: number, yaw: number, dt: number): void {
    this.recordTimer += dt;
    if (this.recordTimer < 0.14) return;
    this.recordTimer = 0;
    if (this.samples.length < 700) {
      this.samples.push({ t, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), yaw: Number(yaw.toFixed(3)) });
    }
  }

  updatePlayback(t: number): void {
    if (!this.ghostMesh || this.playback.length < 2) return;
    const p = this.playback;
    if (t >= p[p.length - 1].t) {
      this.ghostMesh.visible = false;
      return;
    }
    this.ghostMesh.visible = true;
    let idx = 0;
    while (idx < p.length - 2 && p[idx + 1].t < t) idx++;
    const a = p[idx];
    const b = p[idx + 1];
    const span = Math.max(0.001, b.t - a.t);
    const k = Math.max(0, Math.min(1, (t - a.t) / span));
    this.ghostMesh.position.set(a.x + (b.x - a.x) * k, 0, a.z + (b.z - a.z) * k);
    this.ghostMesh.rotation.y = a.yaw + (b.yaw - a.yaw) * k;
  }

  getRecording(): GhostSample[] {
    return this.samples;
  }

  clearMesh(): void {
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
      this.ghostMesh = null;
    }
  }

  dispose(): void {
    this.clearMesh();
  }
}
