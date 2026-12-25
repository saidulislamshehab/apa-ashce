import * as THREE from 'three';
import type { MissionDef } from '../../types/game';
import { SeededRandom } from '../engine/SeededRandom';

interface CoinNode {
  mesh: THREE.Mesh;
  active: boolean;
  x: number;
  z: number;
  phase: number;
}

/**
 * Object-pooled collectible gold coins placed along road lanes.
 * Picking up a coin adds +5 to pending mission reward (only committed on victory!).
 */
export class CoinSystem {
  private pool: CoinNode[] = [];
  private spawnTimer = 1.6;
  private geo: THREE.CylinderGeometry;
  private mat: THREE.MeshStandardMaterial;

  constructor(
    private scene: THREE.Scene,
    private mission: MissionDef,
    private rng: SeededRandom,
    poolSize = 24
  ) {
    this.geo = new THREE.CylinderGeometry(0.62, 0.62, 0.14, 16);
    this.geo.rotateX(Math.PI / 2);
    this.mat = new THREE.MeshStandardMaterial({
      color: 0xffc82c,
      emissive: 0x7a4800,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.22,
    });

    for (let i = 0; i < poolSize; i++) {
      const mesh = new THREE.Mesh(this.geo, this.mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.pool.push({ mesh, active: false, x: 0, z: 0, phase: i * 0.45 });
    }
  }

  private acquire(): CoinNode | null {
    for (const node of this.pool) {
      if (!node.active) return node;
    }
    return null;
  }

  private spawnLine(baseZ: number): void {
    const lane = this.rng.int(0, Math.max(0, this.mission.lanes - 1));
    const laneW = this.mission.roadWidth / this.mission.lanes;
    const x = -this.mission.roadWidth / 2 + laneW * (lane + 0.5);
    const count = this.rng.int(3, 5);
    for (let i = 0; i < count; i++) {
      const node = this.acquire();
      if (!node) break;
      node.active = true;
      node.x = x;
      node.z = baseZ - i * 4.4;
      node.mesh.position.set(node.x, 1.05, node.z);
      node.mesh.visible = true;
    }
  }

  update(dt: number, playerX: number, playerZ: number, elapsedSec: number): Array<{ x: number; z: number }> {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = this.rng.range(4.2, 6.8);
      this.spawnLine(playerZ - 115);
    }

    const collected: Array<{ x: number; z: number }> = [];
    for (const node of this.pool) {
      if (!node.active) continue;
      // Recycle coins behind camera
      if (node.z > playerZ + 18) {
        node.active = false;
        node.mesh.visible = false;
        continue;
      }

      // Spin & gently bob
      node.mesh.rotation.y += dt * 3.6;
      node.mesh.position.y = 1.05 + Math.sin(elapsedSec * 3.5 + node.phase) * 0.2;

      // Pickup collision
      const dx = Math.abs(node.x - playerX);
      const dz = Math.abs(node.z - playerZ);
      if (dx < 2.25 && dz < 2.85) {
        node.active = false;
        node.mesh.visible = false;
        collected.push({ x: node.x, z: node.z });
      }
    }
    return collected;
  }

  clear(): void {
    for (const node of this.pool) {
      node.active = false;
      node.mesh.visible = false;
    }
  }

  dispose(): void {
    for (const node of this.pool) {
      this.scene.remove(node.mesh);
    }
    this.pool = [];
    this.geo.dispose();
    this.mat.dispose();
  }
}
