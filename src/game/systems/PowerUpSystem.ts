import * as THREE from 'three';
import type { MissionDef, PowerUpType } from '../../types/game';
import { POWERUPS, POWERUP_MAP } from '../../data/powerups';
import { SeededRandom } from '../engine/SeededRandom';

interface PickupItem {
  type: PowerUpType;
  x: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

export class PowerUpSystem {
  private items: PickupItem[] = [];
  private spawnTimer = 2.5;

  constructor(
    private scene: THREE.Scene,
    private mission: MissionDef,
    private rng: SeededRandom
  ) {}

  private spawn(zPos: number): void {
    const pool = this.mission.limitedNitro
      ? POWERUPS.filter((p) => p.type !== 'nitro' || this.rng.next() < 0.35)
      : POWERUPS;
    const def = this.rng.pick(pool);
    const x = this.rng.range(-this.mission.roadWidth * 0.35, this.mission.roadWidth * 0.35);

    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.75, 0),
      new THREE.MeshStandardMaterial({
        color: def.color,
        emissive: def.color,
        emissiveIntensity: 0.55,
        roughness: 0.2,
      })
    );
    core.position.y = 1.25;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 8, 24).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: def.color, transparent: true, opacity: 0.72 })
    );
    ring.position.y = 0.22;
    g.add(core, ring);
    g.position.set(x, 0, zPos);
    this.scene.add(g);

    this.items.push({ type: def.type, x, z: zPos, mesh: g, collected: false });
  }

  update(dt: number, playerX: number, playerZ: number, timeSec: number): PowerUpType[] {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.items.length < 6) {
      this.spawnTimer = this.rng.range(4.2, 7.0);
      this.spawn(playerZ - this.rng.range(75, 130));
    }

    const picked: PowerUpType[] = [];
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.mesh.children[0].rotation.y += dt * 2.6;
      it.mesh.children[0].position.y = 1.25 + Math.sin(timeSec * 4 + i) * 0.22;

      if (!it.collected && Math.abs(it.z - playerZ) < 2.6 && Math.abs(it.x - playerX) < 2.35) {
        it.collected = true;
        picked.push(it.type);
        this.scene.remove(it.mesh);
        this.items.splice(i, 1);
        continue;
      }

      if (it.z > playerZ + 20) {
        this.scene.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }
    return picked;
  }

  getItems(): Array<{ x: number; z: number; color: string }> {
    return this.items.map((it) => ({
      x: it.x,
      z: it.z,
      color: POWERUP_MAP[it.type].color,
    }));
  }

  dispose(): void {
    for (const it of this.items) this.scene.remove(it.mesh);
    this.items = [];
  }
}
