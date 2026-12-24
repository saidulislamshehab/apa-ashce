import * as THREE from 'three';
import type { Difficulty, MissionDef } from '../../types/game';
import { VehicleFactory, type VehicleVisual } from '../entities/VehicleFactory';
import { PhysicsWorld } from '../engine/PhysicsWorld';
import { SeededRandom } from '../engine/SeededRandom';
import type { TrafficEntity } from './TrafficSystem';

export interface GetawayUnit {
  id: string;
  isDecoy: boolean;
  x: number;
  z: number;
  vx: number;
  speed: number;
  targetLaneX: number;
  visual: VehicleVisual;
  nitroTimer: number;
  brakeTimer: number;
  decisionTimer: number;
  tauntTimer: number;
}

/**
 * Adaptive Getaway AI:
 * - Dodges approaching traffic smoothly
 * - Performs unpredictable sudden lane cuts & emergency brake traps
 * - Triggers nitro bursts when player gets too close
 * - Deploys humorous decoy SUVs ("ভুল গাড়ি ধরছেন ভাই!")
 * - Scales speed smoothly based on difficulty & player performance
 */
export class GetawayAI {
  private realUnit!: GetawayUnit;
  private decoys: GetawayUnit[] = [];
  private hp: number;
  private maxHp: number;
  private uturnTimer = 26;
  private uturnActiveSec = 0;

  constructor(
    private scene: THREE.Scene,
    private factory: VehicleFactory,
    private physics: PhysicsWorld,
    private mission: MissionDef,
    private difficulty: Difficulty,
    private rng: SeededRandom
  ) {
    this.maxHp = mission.targetHp;
    this.hp = mission.targetHp;
  }

  spawn(startZ: number, extraDecoys = 0): void {
    this.clear();
    const armored = this.mission.number >= 10 || this.mission.secret;
    const realVisual = this.factory.createGetawayVehicle(false, armored);
    const startX = -this.mission.roadWidth * 0.16;
    realVisual.group.position.set(startX, 0, startZ);
    this.scene.add(realVisual.group);

    this.realUnit = {
      id: 'target_real',
      isDecoy: false,
      x: startX,
      z: startZ,
      vx: 0,
      speed: this.mission.targetBaseSpeed,
      targetLaneX: startX,
      visual: realVisual,
      nitroTimer: 0,
      brakeTimer: 0,
      decisionTimer: 1.2,
      tauntTimer: 0,
    };
    this.physics.upsertBox(
      this.realUnit.id,
      this.realUnit.x,
      realVisual.halfH,
      this.realUnit.z,
      realVisual.halfW,
      realVisual.halfH,
      realVisual.halfL
    );

    const totalDecoys = this.mission.decoyCount + extraDecoys;
    for (let i = 0; i < totalDecoys; i++) {
      const decVisual = this.factory.createGetawayVehicle(true, false);
      const dx = this.rng.range(-this.mission.roadWidth * 0.34, this.mission.roadWidth * 0.34);
      const dz = startZ + this.rng.range(-22, 18);
      decVisual.group.position.set(dx, 0, dz);
      this.scene.add(decVisual.group);
      const unit: GetawayUnit = {
        id: `decoy_${i}`,
        isDecoy: true,
        x: dx,
        z: dz,
        vx: 0,
        speed: this.mission.targetBaseSpeed * this.rng.range(0.92, 1.04),
        targetLaneX: dx,
        visual: decVisual,
        nitroTimer: 0,
        brakeTimer: 0,
        decisionTimer: this.rng.range(0.7, 2.0),
        tauntTimer: 0,
      };
      this.decoys.push(unit);
      this.physics.upsertBox(unit.id, unit.x, decVisual.halfH, unit.z, decVisual.halfW, decVisual.halfH, decVisual.halfL);
    }
  }

  update(
    dt: number,
    playerZ: number,
    playerSpeed: number,
    traffic: TrafficEntity[],
    detectorActive: boolean,
    elapsedSec: number
  ): { isUTurn: boolean; distM: number } {
    const diffBoost = this.difficulty === 'nightmare' ? 1.18 : this.difficulty === 'extreme' ? 1.09 : 1.0;

    // U-Turn wave for missions with U-turn challenge
    if (this.mission.hasUTurnSegment) {
      this.uturnTimer -= dt;
      if (this.uturnTimer <= 0 && this.uturnActiveSec <= 0) {
        this.uturnActiveSec = 3.2;
        this.uturnTimer = 28;
      }
      if (this.uturnActiveSec > 0) this.uturnActiveSec -= dt;
    }

    const all = [this.realUnit, ...this.decoys];
    const halfRoad = this.mission.roadWidth / 2 - 2.0;

    for (const u of all) {
      u.decisionTimer -= dt;
      u.nitroTimer = Math.max(0, u.nitroTimer - dt);
      u.brakeTimer = Math.max(0, u.brakeTimer - dt);
      u.tauntTimer = Math.max(0, u.tauntTimer - dt);

      const distAhead = playerZ - u.z;

      // Traffic look-ahead dodge
      let blocked = false;
      for (const t of traffic) {
        const dz = u.z - t.z; // positive = traffic ahead of unit
        if (dz > 0 && dz < 28 && Math.abs(t.x - u.x) < t.visual.halfW + 1.8) {
          blocked = true;
          u.targetLaneX = t.x > 0 ? THREE.MathUtils.clamp(t.x - 5.2, -halfRoad, halfRoad) : THREE.MathUtils.clamp(t.x + 5.2, -halfRoad, halfRoad);
          break;
        }
      }

      if (!blocked && u.decisionTimer <= 0) {
        u.decisionTimer = this.difficulty === 'nightmare' ? this.rng.range(0.8, 1.8) : this.rng.range(1.2, 2.8);
        const lanes = this.mission.lanes;
        const laneW = this.mission.roadWidth / lanes;
        const pickLane = this.rng.int(0, lanes - 1);
        u.targetLaneX = THREE.MathUtils.clamp(-this.mission.roadWidth / 2 + laneW * (pickLane + 0.5), -halfRoad, halfRoad);

        // Tactical nitro or emergency brake trap on real target
        if (!u.isDecoy && distAhead < 22 && distAhead > -4 && this.rng.next() < 0.42 * diffBoost) {
          u.nitroTimer = 1.65;
        } else if (!u.isDecoy && distAhead < 12 && distAhead > 2 && this.rng.next() < 0.25) {
          u.brakeTimer = 0.85;
        }
      }

      // Adaptive rubber-banding so chase stays tense, fair, and exciting
      let desiredSpeed = this.mission.targetBaseSpeed * diffBoost;
      if (distAhead > 85) desiredSpeed *= 0.72; // waits slightly so player stays engaged
      else if (distAhead > 55) desiredSpeed *= 0.86;
      else if (distAhead < 10) desiredSpeed = Math.max(desiredSpeed, playerSpeed * 0.94 + 2);

      if (u.nitroTimer > 0) desiredSpeed += 12.5;
      if (u.brakeTimer > 0) desiredSpeed *= 0.58;
      if (u.isDecoy) desiredSpeed += Math.sin(elapsedSec * 1.4 + u.x) * 3.0;

      u.speed = THREE.MathUtils.lerp(u.speed, desiredSpeed, dt * 3.4);
      const dx = u.targetLaneX - u.x;
      u.vx = THREE.MathUtils.clamp(dx * 3.6, -12, 12);
      u.x = THREE.MathUtils.clamp(u.x + u.vx * dt, -halfRoad, halfRoad);
      u.z -= u.speed * dt;

      // Keep decoys near the chase zone
      if (u.isDecoy && playerZ - u.z > 105) {
        u.z = playerZ - this.rng.range(38, 60);
      }

      u.visual.group.position.set(u.x, 0, u.z);
      u.visual.group.rotation.y = THREE.MathUtils.lerp(
        u.visual.group.rotation.y,
        THREE.MathUtils.clamp(-u.vx * 0.032, -0.25, 0.25),
        dt * 7
      );

      for (const w of u.visual.wheels) w.rotation.x -= u.speed * dt * 0.9;

      // Beacon pulse & decoy detector visuals
      if (!u.isDecoy) {
        if (u.visual.beaconLight) {
          (u.visual.beaconLight.material as THREE.MeshBasicMaterial).color.setHex(
            Math.floor(elapsedSec * 6) % 2 === 0 ? 0xf43f5e : 0xfacc15
          );
        }
        if (u.visual.clueRing) {
          const mat = u.visual.clueRing.material as THREE.MeshBasicMaterial;
          mat.opacity = detectorActive ? 0.95 : 0.42 + Math.sin(elapsedSec * 5) * 0.14;
          u.visual.clueRing.scale.setScalar(detectorActive ? 1.18 + Math.sin(elapsedSec * 9) * 0.1 : 1.0);
        }
      } else {
        if (u.visual.tauntSign) {
          u.visual.tauntSign.visible = u.tauntTimer > 0 || detectorActive;
        }
        if (u.visual.clueRing) {
          (u.visual.clueRing.material as THREE.MeshBasicMaterial).opacity = detectorActive ? 0.65 : 0;
        }
      }

      this.physics.upsertBox(u.id, u.x, u.visual.halfH, u.z, u.visual.halfW, u.visual.halfH, u.visual.halfL);
    }

    return {
      isUTurn: this.uturnActiveSec > 0,
      distM: Math.max(0, Math.round(playerZ - this.realUnit.z)),
    };
  }

  damageTarget(amount: number): number {
    this.hp = Math.max(0, this.hp - amount);
    // Knock forward briefly on hit to prevent infinite glue contact
    this.realUnit.nitroTimer = Math.max(this.realUnit.nitroTimer, 0.55);
    return this.hp;
  }

  triggerDecoyTaunt(decoyId: string): void {
    const d = this.decoys.find((u) => u.id === decoyId);
    if (d) d.tauntTimer = 3.2;
  }

  getRealUnit(): GetawayUnit {
    return this.realUnit;
  }

  getDecoys(): GetawayUnit[] {
    return this.decoys;
  }

  getHp(): number {
    return this.hp;
  }

  getMaxHp(): number {
    return this.maxHp;
  }

  resetHp(newMaxHp: number): void {
    this.maxHp = newMaxHp;
    this.hp = newMaxHp;
  }

  clear(): void {
    if (this.realUnit) {
      this.scene.remove(this.realUnit.visual.group);
      this.physics.remove(this.realUnit.id);
    }
    for (const d of this.decoys) {
      this.scene.remove(d.visual.group);
      this.physics.remove(d.id);
    }
    this.decoys = [];
  }

  dispose(): void {
    this.clear();
  }
}
