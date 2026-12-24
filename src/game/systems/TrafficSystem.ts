import * as THREE from 'three';
import type { Difficulty, MissionDef, TrafficKind } from '../../types/game';
import { getDifficultyConfig, type DifficultyGameplayConfig } from '../config/difficultyConfig';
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
  private spawnTimer = 0;
  private idCounter = 0;
  private diffCfg: DifficultyGameplayConfig;

  constructor(
    private scene: THREE.Scene,
    private factory: VehicleFactory,
    private physics: PhysicsWorld,
    private mission: MissionDef,
    private difficulty: Difficulty,
    private rng: SeededRandom,
    private maxTraffic: number
  ) {
    this.diffCfg = getDifficultyConfig(this.difficulty);
    // Scale civilian traffic capacity smoothly by difficulty configuration
    this.maxTraffic = Math.max(6, Math.round(this.maxTraffic * this.diffCfg.trafficCapFactor));
  }

  getLaneCenter(lane: number): number {
    const laneCount = this.mission.lanes;
    const laneW = this.mission.roadWidth / laneCount;
    return -this.mission.roadWidth / 2 + laneW * (lane + 0.5);
  }

  initAhead(playerZ: number): void {
    const initialCount = Math.min(
      this.difficulty === 'hard' ? 4 : this.difficulty === 'extreme' ? 7 : 10,
      this.maxTraffic
    );
    for (let i = 0; i < initialCount; i++) {
      this.spawnOne(playerZ - 52 - i * Math.max(24, this.diffCfg.minTrafficZGap));
    }
  }

  private pickKind(): TrafficKind {
    if (this.mission.theme === 'rural_shortcut') {
      return this.rng.pick(['rickshaw', 'bicycle', 'cng', 'goat', 'truck', 'sedan']);
    }
    if (this.difficulty === 'nightmare') {
      return this.rng.pick(['bus', 'truck', 'bus', 'cng', 'rickshaw', 'sedan', 'truck']);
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

    // Collision-safe spacing AND guarantee at least 1 open lane across every Z band
    const occupiedLanesInBand = new Set<number>();
    for (const e of this.entities) {
      if (Math.abs(e.x - x) < 2.6 && Math.abs(e.z - zPos) < this.diffCfg.minTrafficZGap) return null;
      if (Math.abs(e.z - zPos) < 22) occupiedLanesInBand.add(e.lane);
    }
    occupiedLanesInBand.add(lane);
    if (occupiedLanesInBand.size >= lanes) {
      return null; // Never generate an unavoidable wall blocking every lane
    }

    // Authentic Bangladeshi left-side traffic:
    // Left lanes go forward (-Z); rightmost lane may be oncoming (+Z)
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
    const speed =
      (oncoming ? -1 : 1) * baseSpeedMap[kind] * this.diffCfg.trafficSpeedFactor * this.rng.range(0.84, 1.16);

    const visual = this.factory.createTrafficVehicle(kind);
    visual.group.position.set(x, 0, zPos);
    if (oncoming) visual.group.rotation.y = Math.PI;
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
    const effectiveDensity = Math.max(0.18, this.mission.trafficDensity * this.diffCfg.trafficDensity);
    const spawnInterval = Math.max(0.32, 0.92 / effectiveDensity);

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
    this.entities = [];
  }
}
