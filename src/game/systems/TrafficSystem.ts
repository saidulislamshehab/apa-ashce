import * as THREE from 'three';
import type { Difficulty, MissionDef, TrafficKind } from '../../types/game';
import { VehicleFactory, type VehicleVisual } from '../entities/VehicleFactory';
import { SeededRandom } from '../engine/SeededRandom';
import { PhysicsWorld } from '../engine/PhysicsWorld';

export interface TrafficEntity {
  id: string;
  kind: TrafficKind;
  x: number;
  z: number;
  vx: number;
  speed: number; // positive = moving -Z (same direction), negative = oncoming
  lane: number;
  oncoming: boolean;
  visual: VehicleVisual;
  nearMissed: boolean;
  stoppedEvent: boolean;
  active: boolean;
  hitCooldown: number;
}

export class TrafficSystem {
  private entities: TrafficEntity[] = [];
  // Retain at most one idle visual per kind. Each spawn still gets a new
  // simulation entity, collider, random lane, speed and score state.
  private spare = new Map<TrafficKind, VehicleVisual>();
  private spawnTimer = 0;
  private idCounter = 0;

  constructor(
    private scene: THREE.Scene,
    private factory: VehicleFactory,
    private physics: PhysicsWorld,
    private mission: MissionDef,
    private difficulty: Difficulty,
    private rng: SeededRandom,
    private maxTraffic: number
  ) {
    // Enforce difficulty-based simultaneous obstacle vehicle caps:
    // সহজ (hard) = 1, মোটামুটি (extreme) = 2, কঠিন (nightmare) = 3
    const capByDifficulty: Record<Difficulty, number> = {
      hard: 1,
      extreme: 2,
      nightmare: 3,
    };
    this.maxTraffic = Math.min(this.maxTraffic, capByDifficulty[this.difficulty] ?? 1);
  }

  getLaneCenter(lane: number): number {
    const laneCount = this.mission.lanes;
    const laneW = this.mission.roadWidth / laneCount;
    return -this.mission.roadWidth / 2 + laneW * (lane + 0.5);
  }

  initAhead(playerZ: number): void {
    for (let i = 0; i < Math.min(8, this.maxTraffic); i++) {
      this.spawnOne(playerZ - 55 - i * 38);
    }
  }

  private pickKind(): TrafficKind {
    if (this.mission.theme === 'rural_shortcut') {
      return this.rng.pick(['rickshaw', 'bicycle', 'cng', 'goat', 'truck', 'sedan']);
    }
    if (this.mission.theme === 'dhaka_jam' || this.mission.theme === 'mirpur_jam') {
      return this.rng.pick(['bus', 'cng', 'rickshaw', 'bus', 'cng', 'sedan', 'truck']);
    }
    return this.rng.pick(['sedan', 'bus', 'truck', 'cng', 'rickshaw', 'sedan']);
  }

  spawnOne(zPos: number, forcedKind?: TrafficKind, forcedLane?: number): TrafficEntity | null {
    if (this.entities.length >= this.maxTraffic) return null;

    const kind = forcedKind ?? this.pickKind();
    const lanes = this.mission.lanes;
    const lane = forcedLane ?? this.rng.int(0, lanes - 1);
    const x = this.getLaneCenter(lane);

    // Avoid overlapping or unavoidable traffic formations: keep generous spacing
    for (const e of this.entities) {
      if (Math.abs(e.z - zPos) < 28) return null;
      if (Math.abs(e.x - x) < 2.6 && Math.abs(e.z - zPos) < 36) return null;
    }

    // Authentic Bangladeshi left-side traffic:
    // Left lanes (0..floor(lanes/2)-1) go forward (-Z); rightmost lane may be oncoming (+Z)
    const oncoming = lane === lanes - 1 && kind !== 'goat' && this.mission.theme !== 'flyover' && this.rng.next() < 0.6;
    const baseSpeedMap: Record<TrafficKind, number> = {
      bus: 12,
      truck: 9.5,
      cng: 15,
      rickshaw: 6.5,
      sedan: 17,
      bicycle: 5.5,
      goat: 0.8,
      wedding_van: 7.5,
    };
    const speed = (oncoming ? -1 : 1) * baseSpeedMap[kind] * this.rng.range(0.82, 1.18);

    const visual = this.spare.get(kind) ?? this.factory.createTrafficVehicle(kind);
    this.spare.delete(kind);
    visual.group.rotation.y = oncoming ? Math.PI : 0;
    for (const wheel of visual.wheels) wheel.rotation.x = 0;
    visual.group.position.set(x, 0, zPos);
    this.scene.add(visual.group);

    const entity: TrafficEntity = {
      id: `tf_${++this.idCounter}`,
      kind,
      x,
      z: zPos,
      vx: kind === 'goat' ? this.rng.range(-1.6, 1.6) : 0,
      speed,
      lane,
      oncoming,
      visual,
      nearMissed: false,
      stoppedEvent: false,
      active: true,
      hitCooldown: 0,
    };
    this.entities.push(entity);
    this.physics.upsertBox(entity.id, x, visual.halfH, zPos, visual.halfW, visual.halfH, visual.halfL);
    return entity;
  }

  update(dt: number, playerX: number, playerZ: number, playerSpeed: number): { nearMisses: number } {
    const diffMult = this.difficulty === 'nightmare' ? 1.35 : this.difficulty === 'extreme' ? 1.18 : 1.0;
    const spawnInterval = Math.max(0.28, 1.05 / (this.mission.trafficDensity * diffMult));

    this.spawnTimer += dt;
    if (this.spawnTimer >= spawnInterval) {
      this.spawnTimer = 0;
      this.spawnOne(playerZ - this.rng.range(110, 165));
    }

    let nearMisses = 0;
    const halfRoad = this.mission.roadWidth / 2 - 1.3;

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.hitCooldown = Math.max(0, e.hitCooldown - dt);

      if (e.stoppedEvent) {
        e.speed = THREE.MathUtils.lerp(e.speed, 0, dt * 3);
      }

      e.z -= e.speed * dt;
      if (e.kind === 'goat') {
        e.x += e.vx * dt;
        if (Math.abs(e.x) > halfRoad) e.vx *= -1;
      } else {
        e.x += e.vx * dt;
        e.vx *= Math.max(0, 1 - dt * 3);
      }
      e.x = THREE.MathUtils.clamp(e.x, -halfRoad, halfRoad);

      e.visual.group.position.set(e.x, 0, e.z);
      for (const w of e.visual.wheels) {
        w.rotation.x -= e.speed * dt * 0.9;
      }

      this.physics.upsertBox(
        e.id,
        e.x,
        e.visual.halfH,
        e.z,
        e.visual.halfW,
        e.visual.halfH,
        e.visual.halfL
      );

      // Near-miss reward check when speeding closely past civilian traffic
      if (!e.nearMissed && playerSpeed > 22 && Math.abs(e.z - playerZ) < e.visual.halfL + 1.8) {
        const dx = Math.abs(e.x - playerX);
        const touch = e.visual.halfW + 1.05;
        if (dx > touch && dx < touch + 1.9) {
          e.nearMissed = true;
          nearMisses++;
        }
      }

      // Despawn behind camera or far ahead
      if (e.z > playerZ + 38 || e.z < playerZ - 260) {
        this.scene.remove(e.visual.group);
        if (!this.spare.has(e.kind)) this.spare.set(e.kind, e.visual);
        this.physics.remove(e.id);
        this.entities.splice(i, 1);
      }
    }

    return { nearMisses };
  }

  getEntities(): TrafficEntity[] {
    return this.entities;
  }

  dispose(): void {
    for (const e of this.entities) {
      this.scene.remove(e.visual.group);
      this.physics.remove(e.id);
    }
    this.spare.clear();
    this.entities = [];
  }
}
