import { constrained, touchDevice } from '../engine/GraphicsConfig';
import * as THREE from 'three';
import type { MissionDef, ObstacleKind } from '../../types/game';
import { AssetLoader } from '../engine/AssetLoader';
import { EnvironmentFactory } from '../entities/EnvironmentFactory';
import { SeededRandom } from '../engine/SeededRandom';

export interface RoadHazard {
  id: string;
  kind: ObstacleKind;
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  mesh: THREE.Object3D;
  triggered: boolean;
  safeBranch?: 'left' | 'right';
}

interface RoadChunk {
  group: THREE.Group;
  props: THREE.Group;
  z: number;
  hazards: RoadHazard[];
}

export class RoadSystem {
  readonly chunkLength = 60;
  private chunks: RoadChunk[] = [];
  private envFactory: EnvironmentFactory;
  private nextChunkZ = 0;
  private chunkIndex = 0;
  private checkpointIntervalZ = 340;
  private nextCheckpointZ = -340;

  constructor(
    private scene: THREE.Scene,
    private assets: AssetLoader,
    private mission: MissionDef,
    private rng: SeededRandom,
    private propDensity: number,
    private obstacleChance = 1.0
  ) {
    this.envFactory = new EnvironmentFactory(assets);
    this.checkpointIntervalZ = Math.max(240, 1200 / Math.max(2, Math.min(6, mission.checkpoints)));
    this.nextCheckpointZ = -this.checkpointIntervalZ;
  }

  init(): void {
    this.nextChunkZ = 30;
    for (let i = 0; i < 6; i++) {
      this.spawnChunk();
    }
  }

  private spawnChunk(): void {
    const z = this.nextChunkZ;
    this.nextChunkZ -= this.chunkLength;
    this.chunkIndex++;

    const group = new THREE.Group();
    group.position.z = z;
    const w = this.mission.roadWidth;

    const roadTex = this.assets.getRoadTexture(this.mission.theme === 'rural_shortcut');
    roadTex.repeat.set(1, 3);
    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, this.chunkLength),
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: this.mission.rainIntensity > 0.25 ? 0.32 : 0.85,
        metalness: this.mission.rainIntensity > 0.25 ? 0.3 : 0.05,
      })
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.receiveShadow = true;
    group.add(roadMesh);

    const props = this.envFactory.createChunkProps(
      this.mission.theme,
      w,
      this.chunkLength,
      this.propDensity
    );
    group.add(props);

    const hazards: RoadHazard[] = [];

    // Skip hazards on starting chunks
    if (this.chunkIndex >= 3) {
      this.populateHazards(group, z, hazards);
    }

    // Checkpoints gantry
    if (z <= this.nextCheckpointZ) {
      this.nextCheckpointZ -= this.checkpointIntervalZ;
      const gantry = this.envFactory.createOverheadGantry(w, 'চেকপয়েন্ট — গতি বাড়ান!', 0x16a34a);
      group.add(gantry);
    }

    // Flyover split indicator gantry
    if (this.mission.hasFlyoverSplits && this.chunkIndex % 4 === 0) {
      const safeSide: 'left' | 'right' = this.rng.next() < 0.5 ? 'left' : 'right';
      const label = safeSide === 'left' ? '← সঠিক ফ্লাইওভার র‍্যাম্প' : 'সঠিক ফ্লাইওভার র‍্যাম্প →';
      const gantry = this.envFactory.createOverheadGantry(w, label, 0xe11d48);
      group.add(gantry);

      // Block the fake branch with bright orange cones / barrier (leaves wide safe side)
      const blockX = safeSide === 'left' ? w * 0.26 : -w * 0.26;
      const barrier = this.createBarrierMesh(w * 0.36);
      barrier.position.set(blockX, 0, -14);
      group.add(barrier);
      hazards.push({
        id: `flybar_${this.chunkIndex}`,
        kind: 'barrier',
        x: blockX,
        z: z - 14,
        halfW: w * 0.18,
        halfL: 0.75,
        mesh: barrier,
        triggered: false,
        safeBranch: safeSide,
      });
    }

    // Hidden tea-stall shortcut pocket on shoulder
    if (this.mission.hasShortcuts && this.chunkIndex % 5 === 1) {
      const side = -1; // Left authentic BD shoulder
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.18, 12),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.45 })
      );
      const sx = side * (w / 2 - 1.3);
      marker.position.set(sx, 0.06, -4);
      group.add(marker);
      hazards.push({
        id: `shortcut_${this.chunkIndex}`,
        kind: 'tea_stall_shortcut',
        x: sx,
        z: z - 4,
        halfW: 1.4,
        halfL: 6.0,
        mesh: marker,
        triggered: false,
      });
    }

    // Ferry gate landmark
    if (this.mission.hasFerryGate && this.chunkIndex % 7 === 0) {
      const gantry = this.envFactory.createOverheadGantry(w, 'ফেরিঘাট গেট — থামান!', 0x0284c7);
      group.add(gantry);
    }

    // Railway crossing bar
    if (this.mission.hasRailwayCrossing && this.chunkIndex % 6 === 2) {
      const railMat = new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.7, roughness: 0.4 });
      const rail1 = new THREE.Mesh(new THREE.BoxGeometry(w + 8, 0.08, 0.35), railMat);
      rail1.position.set(0, 0.04, -2);
      const rail2 = rail1.clone();
      rail2.position.z = 1.6;
      group.add(rail1, rail2);
      const halfBar = this.createBarrierMesh(w * 0.32);
      const bx = this.rng.next() < 0.5 ? -w * 0.3 : w * 0.3;
      halfBar.position.set(bx, 0, -0.2);
      group.add(halfBar);
      hazards.push({
        id: `rail_${this.chunkIndex}`,
        kind: 'railway_gate',
        x: bx,
        z: z - 0.2,
        halfW: w * 0.16,
        halfL: 0.65,
        mesh: halfBar,
        triggered: false,
      });
    }

    this.scene.add(group);
    this.chunks.push({ group, props, z, hazards });
  }

  private populateHazards(group: THREE.Group, chunkZ: number, out: RoadHazard[]): void {
    const w = this.mission.roadWidth;

    // Speed breaker (authentic yellow-black Dhaka stripes!)
    if (this.rng.next() < Math.min(0.9, 0.52 * this.obstacleChance)) {
      const bz = this.rng.range(-18, 18);
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.88, 0.28, 1.35),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 })
      );
      bar.position.set(0, 0.12, bz);
      group.add(bar);
      out.push({
        id: `sb_${this.chunkIndex}_${Math.round(bz)}`,
        kind: 'speed_breaker',
        x: 0,
        z: chunkZ + bz,
        halfW: w * 0.44,
        halfL: 0.72,
        mesh: bar,
        triggered: false,
      });
    }

    // Pothole
    if (this.rng.next() < Math.min(0.85, 0.48 * this.obstacleChance)) {
      const px = this.rng.range(-w * 0.34, w * 0.34);
      const pz = this.rng.range(-20, 20);
      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.2, 0.08, 12),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95 })
      );
      pot.position.set(px, 0.02, pz);
      group.add(pot);
      out.push({
        id: `pot_${this.chunkIndex}`,
        kind: 'pothole',
        x: px,
        z: chunkZ + pz,
        halfW: 1.3,
        halfL: 1.3,
        mesh: pot,
        triggered: false,
      });
    }

    // Mud patch (rural & rainy missions)
    if (this.mission.hasMud || (this.mission.rainIntensity > 0.35 && this.rng.next() < 0.45)) {
      const mx = this.rng.range(-w * 0.28, w * 0.28);
      const mz = this.rng.range(-16, 16);
      const mud = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.06, 9.5),
        new THREE.MeshStandardMaterial({ color: 0x5c3d2e, roughness: 0.4 })
      );
      mud.position.set(mx, 0.025, mz);
      group.add(mud);
      out.push({
        id: `mud_${this.chunkIndex}`,
        kind: 'mud_patch',
        x: mx,
        z: chunkZ + mz,
        halfW: 2.8,
        halfL: 4.75,
        mesh: mud,
        triggered: false,
      });
    }

    // Construction barrier (always leaves at least 60% width clear!)
    if (this.rng.next() < Math.min(0.65, 0.3 * this.obstacleChance)) {
      const cx = this.rng.range(-w * 0.3, w * 0.3);
      const cz = this.rng.range(-22, 22);
      const bar = this.createBarrierMesh(3.8);
      bar.position.set(cx, 0, cz);
      group.add(bar);
      out.push({
        id: `con_${this.chunkIndex}`,
        kind: 'construction',
        x: cx,
        z: chunkZ + cz,
        halfW: 1.9,
        halfL: 0.7,
        mesh: bar,
        triggered: false,
      });
    }
  }

  private createBarrierMesh(width: number): THREE.Group {
    const g = new THREE.Group();
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(width, 1.05, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 })
    );
    block.position.y = 0.55;
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.86, 0.25, 0.94),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    stripe.position.y = 0.68;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    beacon.position.set(0, 1.24, 0);
    g.add(block, stripe, beacon);
    return g;
  }

  update(playerZ: number): void {
    // Cull decorative groups only. Hazards remain visible and active.
    if (touchDevice || constrained) {
      for (const chunk of this.chunks) chunk.props.visible = playerZ - chunk.z < (constrained ? 145 : 205);
    }
    while (this.nextChunkZ > playerZ - this.chunkLength * 4.5) {
      this.spawnChunk();
    }
    while (this.chunks.length > 0 && this.chunks[0].z > playerZ + this.chunkLength * 1.4) {
      const old = this.chunks.shift()!;
      this.scene.remove(old.group);
      // The chunk owns its geometry. Sign and asphalt textures belong to AssetLoader.
      old.group.traverse(node => {
        if (node instanceof THREE.Mesh) node.geometry.dispose();
      });
    }
  }

  getActiveHazards(): RoadHazard[] {
    const all: RoadHazard[] = [];
    for (const c of this.chunks) {
      for (const h of c.hazards) all.push(h);
    }
    return all;
  }

  dispose(): void {
    for (const c of this.chunks) {
      this.scene.remove(c.group);
    }
    this.chunks = [];
  }
}
