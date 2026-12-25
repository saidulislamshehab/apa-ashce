import * as THREE from 'three';
import type { Difficulty, MissionDef } from '../../types/game';
import {
  getDifficultyConfig,
  TARGET_PERSONALITIES,
  type DifficultyGameplayConfig,
  type TargetPersonality,
} from '../config/difficultyConfig';
import { VehicleFactory, type VehicleVisual } from '../entities/VehicleFactory';
import { PhysicsWorld } from '../engine/PhysicsWorld';
import { SeededRandom } from '../engine/SeededRandom';
import type { TrafficEntity } from './TrafficSystem';

export interface GetawayUnit {
  id: string;
  label: string;
  isDecoy: boolean;
  personality: TargetPersonality;
  x: number;
  z: number;
  vx: number;
  speed: number;
  targetLaneX: number;
  visual: VehicleVisual;
  hp: number;
  maxHp: number;
  disabled: boolean;
  disableTimer: number;
  disableSpinDir: number;
  hitCooldown: number;
  nitroTimer: number;
  brakeTimer: number;
  decisionTimer: number;
  tauntTimer: number;
  smokeTimer: number;
}

export interface TargetDamageResult {
  found: boolean;
  remainingHp: number;
  justDisabled: boolean;
  allDisabled: boolean;
  targetsRemaining: number;
}

/**
 * Single Real APA Target + Multi-Decoy AI driven by centralized difficultyConfig:
 * - Easy (hard):      1 Real APA (1000 HP) + 1 Decoy
 * - Medium (extreme): 1 Real APA (2000 HP) + 2 Decoys
 * - Hard (nightmare): 1 Real APA (3000 HP) + 3 Decoys
 */
export class GetawayAI {
  private targets: GetawayUnit[] = [];
  private decoys: GetawayUnit[] = [];
  private diffCfg: DifficultyGameplayConfig;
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
    this.diffCfg = getDifficultyConfig(difficulty);
  }

  spawn(startZ: number, extraDecoys = 0, hpOverride?: number): void {
    this.clear();
    const armored = this.mission.number >= 10 || this.mission.secret;
    // ALWAYS spawn EXACTLY 1 real APA target car per mission
    const realCount = this.diffCfg.realTargetCount;
    const targetMaxHp = hpOverride ?? this.diffCfg.targetHP;
    const totalDecoys = this.diffCfg.decoyCount + extraDecoys;
    const lanes = this.mission.lanes;
    const laneW = this.mission.roadWidth / lanes;

    // Randomize starting lane order so the real APA car isn't always in the same lane!
    const slotCount = Math.max(realCount + totalDecoys, lanes);
    const slots = Array.from({ length: slotCount }, (_, idx) => idx);
    for (let i = slots.length - 1; i > 0; i--) {
      const j = this.rng.int(0, i);
      [slots[i], slots[j]] = [slots[j], slots[i]];
    }

    const pickLaneX = (slot: number) =>
      THREE.MathUtils.clamp(
        -this.mission.roadWidth / 2 + laneW * ((slot % lanes) + 0.5),
        -this.mission.roadWidth / 2 + 2.2,
        this.mission.roadWidth / 2 - 2.2
      );

    // 1. Spawn the SINGLE real APA target car (fixed identity for the entire mission)
    const realSlot = slots[0];
    const realStartX = pickLaneX(realSlot);
    const realZ = startZ - (realSlot % 2) * 10;
    const realVisual = this.factory.createGetawayVehicle(false, armored);
    realVisual.group.position.set(realStartX, 0, realZ);
    this.scene.add(realVisual.group);

    const realUnit: GetawayUnit = {
      id: 'target_real_0',
      label: 'APA TARGET',
      isDecoy: false,
      personality: TARGET_PERSONALITIES[this.diffCfg.key === 'easy' ? 1 : this.diffCfg.key === 'medium' ? 0 : 2],
      x: realStartX,
      z: realZ,
      vx: 0,
      speed: this.mission.targetBaseSpeed * this.diffCfg.aiSpeedFactor,
      targetLaneX: realStartX,
      visual: realVisual,
      hp: targetMaxHp,
      maxHp: targetMaxHp,
      disabled: false,
      disableTimer: 0,
      disableSpinDir: 1,
      hitCooldown: 0,
      nitroTimer: 0,
      brakeTimer: 0,
      decisionTimer: this.rng.range(0.8, 1.8),
      tauntTimer: 0,
      smokeTimer: 0,
    };
    this.targets.push(realUnit);
    this.physics.upsertBox(
      realUnit.id,
      realUnit.x,
      realVisual.halfH,
      realUnit.z,
      realVisual.halfW,
      realVisual.halfH,
      realVisual.halfL
    );

    // 2. Spawn EXACTLY decoyCount wrong/decoy SUVs with distinct personalities
    for (let i = 0; i < totalDecoys; i++) {
      const decVisual = this.factory.createGetawayVehicle(true, armored);
      const decSlot = slots[i + 1];
      const dx = pickLaneX(decSlot);
      const dz = startZ + this.rng.range(-22, 8);
      decVisual.group.position.set(dx, 0, dz);
      this.scene.add(decVisual.group);

      const personality = TARGET_PERSONALITIES[(i + 1) % TARGET_PERSONALITIES.length];
      const unit: GetawayUnit = {
        id: `decoy_${i}`,
        label: `DECOY-${i + 1}`,
        isDecoy: true,
        personality,
        x: dx,
        z: dz,
        vx: 0,
        speed: this.mission.targetBaseSpeed * this.diffCfg.aiSpeedFactor * this.rng.range(0.92, 1.05),
        targetLaneX: dx,
        visual: decVisual,
        hp: 9999,
        maxHp: 9999,
        disabled: false,
        disableTimer: 0,
        disableSpinDir: i % 2 === 0 ? 1 : -1,
        hitCooldown: 0,
        nitroTimer: 0,
        brakeTimer: 0,
        decisionTimer: this.rng.range(0.7, 2.0),
        tauntTimer: 0,
        smokeTimer: 0,
      };
      this.decoys.push(unit);
      this.physics.upsertBox(
        unit.id,
        unit.x,
        decVisual.halfH,
        unit.z,
        decVisual.halfW,
        decVisual.halfH,
        decVisual.halfL
      );
    }
  }

  update(
    dt: number,
    playerX: number,
    playerZ: number,
    playerSpeed: number,
    traffic: TrafficEntity[],
    detectorActive: boolean,
    elapsedSec: number,
    onSmoke?: (x: number, y: number, z: number, dark: boolean) => void
  ): { isUTurn: boolean; nearestDistM: number; targetsRemaining: number } {
    if (this.mission.hasUTurnSegment) {
      this.uturnTimer -= dt;
      if (this.uturnTimer <= 0 && this.uturnActiveSec <= 0) {
        this.uturnActiveSec = 3.2;
        this.uturnTimer = 28;
      }
      if (this.uturnActiveSec > 0) this.uturnActiveSec -= dt;
    }

    const halfRoad = this.mission.roadWidth / 2 - 2.0;
    const allUnits = [...this.targets, ...this.decoys];
    let nearestDistM = 999;

    for (const u of allUnits) {
      u.hitCooldown = Math.max(0, u.hitCooldown - dt);
      u.tauntTimer = Math.max(0, u.tauntTimer - dt);

      // ---- DISABLED TARGET ANIMATION ----
      if (!u.isDecoy && u.disabled) {
        u.disableTimer += dt;
        u.speed = THREE.MathUtils.lerp(u.speed, 0, dt * 2.8);
        // Pull gently to the side so it doesn't permanently wall off the road
        const shoulderX = u.disableSpinDir * (halfRoad - 0.25);
        u.x = THREE.MathUtils.lerp(u.x, shoulderX, dt * 0.9);
        u.z -= u.speed * dt;
        u.visual.group.position.set(u.x, Math.max(-0.08, -u.disableTimer * 0.04), u.z);
        const spinAmt = Math.min(0.65, u.disableTimer * 0.85) * u.disableSpinDir;
        u.visual.group.rotation.y = spinAmt;
        u.visual.group.rotation.z = u.disableSpinDir * 0.07;

        u.smokeTimer -= dt;
        if (u.smokeTimer <= 0 && u.disableTimer < 12 && onSmoke) {
          u.smokeTimer = 0.14;
          onSmoke(u.x, 1.4, u.z, true);
        }
        // Keep physics collider removed once disabled so it never re-counts or traps player
        this.physics.remove(u.id);
        continue;
      }

      u.decisionTimer -= dt;
      u.nitroTimer = Math.max(0, u.nitroTimer - dt);
      u.brakeTimer = Math.max(0, u.brakeTimer - dt);

      const distAhead = playerZ - u.z;
      const distPlayerX = u.x - playerX;

      if (!u.isDecoy) {
        nearestDistM = Math.min(nearestDistM, Math.max(0, Math.round(distAhead)));
        // Smoke puff when target drops below 50% HP
        if (u.hp < u.maxHp * 0.5 && onSmoke) {
          u.smokeTimer -= dt;
          if (u.smokeTimer <= 0) {
            u.smokeTimer = u.hp < u.maxHp * 0.25 ? 0.16 : 0.34;
            onSmoke(u.x, 1.25, u.z + 1.5, u.hp < u.maxHp * 0.25);
          }
        }
      }

      // 1. Traffic look-ahead avoidance
      let laneChosen = false;
      for (const t of traffic) {
        const dz = u.z - t.z; // positive = traffic ahead of unit
        if (dz > 0 && dz < 30 && Math.abs(t.x - u.x) < t.visual.halfW + 1.9) {
          u.targetLaneX =
            t.x > 0
              ? THREE.MathUtils.clamp(t.x - 5.2, -halfRoad, halfRoad)
              : THREE.MathUtils.clamp(t.x + 5.2, -halfRoad, halfRoad);
          laneChosen = true;
          break;
        }
      }

      // 2. Sibling target separation (spread cars across road in Medium/Hard!)
      if (!laneChosen && !u.isDecoy && this.targets.length > 1) {
        for (const other of this.targets) {
          if (other === u || other.disabled) continue;
          if (Math.abs(other.z - u.z) < 18 && Math.abs(other.x - u.x) < 4.5) {
            u.targetLaneX =
              u.x >= other.x
                ? THREE.MathUtils.clamp(u.x + 4.8, -halfRoad, halfRoad)
                : THREE.MathUtils.clamp(u.x - 4.8, -halfRoad, halfRoad);
            laneChosen = true;
            break;
          }
        }
      }

      // 3. Personality-driven player-reactive decisions (for BOTH real APA & decoys)
      if (!laneChosen && u.decisionTimer <= 0) {
        const [minT, maxT] = this.diffCfg.aiDecisionInterval;
        const aggroScale = u.isDecoy ? 0.65 + this.diffCfg.decoyAggressiveness * 0.55 : 1.0;
        const personalityPace =
          u.personality === 'lane_changer' ? 0.72 : u.personality === 'erratic' ? 0.85 : 1.0;
        u.decisionTimer = (this.rng.range(minT, maxT) * personalityPace) / aggroScale;

        const lanes = this.mission.lanes;
        const laneW = this.mission.roadWidth / lanes;

        if (u.isDecoy && distAhead > -4 && distAhead < 34) {
          // Decoy distraction behavior scaled by decoyAggressiveness
          const distractChance = 0.3 + this.diffCfg.decoyAggressiveness * 0.55;
          if (this.rng.next() < distractChance) {
            if (u.personality === 'lane_changer') {
              // Cut across the player's path to distract
              const crossOffset = distPlayerX > 0 ? -3.2 : 3.2;
              u.targetLaneX = THREE.MathUtils.clamp(playerX + crossOffset, -halfRoad, halfRoad);
            } else if (u.personality === 'erratic') {
              // Imitate sudden lane swerve & brake/boost
              const pickLane = this.rng.int(0, lanes - 1);
              u.targetLaneX = THREE.MathUtils.clamp(
                -this.mission.roadWidth / 2 + laneW * (pickLane + 0.5),
                -halfRoad,
                halfRoad
              );
              if (this.rng.next() < this.diffCfg.decoyAggressiveness * 0.4) u.nitroTimer = 1.1;
            } else {
              // Imitate APA's evasive drift away from player
              const evadeDir = distPlayerX >= 0 ? 1 : -1;
              u.targetLaneX = THREE.MathUtils.clamp(playerX + evadeDir * 5.0, -halfRoad, halfRoad);
            }
          } else {
            const pickLane = this.rng.int(0, lanes - 1);
            u.targetLaneX = THREE.MathUtils.clamp(
              -this.mission.roadWidth / 2 + laneW * (pickLane + 0.5),
              -halfRoad,
              halfRoad
            );
          }
        } else if (!u.isDecoy && distAhead > 0 && distAhead < 28) {
          // Real APA reacts to player closing in!
          if (u.personality === 'evasive') {
            const evadeDir = distPlayerX >= 0 ? 1 : -1;
            u.targetLaneX = THREE.MathUtils.clamp(playerX + evadeDir * (5.8 + this.rng.range(0, 3)), -halfRoad, halfRoad);
            if (this.rng.next() < this.diffCfg.aiNitroChance * 1.25) u.nitroTimer = 1.6;
          } else if (u.personality === 'lane_changer') {
            const pickLane = this.rng.int(0, lanes - 1);
            u.targetLaneX = THREE.MathUtils.clamp(
              -this.mission.roadWidth / 2 + laneW * (pickLane + 0.5),
              -halfRoad,
              halfRoad
            );
            if (this.rng.next() < this.diffCfg.aiNitroChance) u.nitroTimer = 1.3;
          } else {
            const pickLane = this.rng.int(0, lanes - 1);
            u.targetLaneX = THREE.MathUtils.clamp(
              -this.mission.roadWidth / 2 + laneW * (pickLane + 0.5),
              -halfRoad,
              halfRoad
            );
            if (this.rng.next() < this.diffCfg.aiBrakeChance * 1.35 && distAhead < 14) {
              u.brakeTimer = 0.85;
            } else if (this.rng.next() < this.diffCfg.aiNitroChance * 1.15) {
              u.nitroTimer = 1.5;
            }
          }
        } else {
          // Patrol/cruise lane choice
          const pickLane = this.rng.int(0, lanes - 1);
          u.targetLaneX = THREE.MathUtils.clamp(
            -this.mission.roadWidth / 2 + laneW * (pickLane + 0.5),
            -halfRoad,
            halfRoad
          );
        }
      }

      // 4. Adaptive speed & fair rubber-banding (prevents unfair permanent escape!)
      const personalitySpeed =
        u.personality === 'evasive' ? 1.04 : u.personality === 'erratic' ? 0.98 : 1.0;
      let desiredSpeed = this.mission.targetBaseSpeed * this.diffCfg.aiSpeedFactor * personalitySpeed;

      if (distAhead > 85) desiredSpeed *= 0.68; // wait slightly so chase stays fair & engaging
      else if (distAhead > 55) desiredSpeed *= 0.84;
      else if (distAhead < -10) desiredSpeed = Math.max(desiredSpeed, playerSpeed * 0.95 + 4); // if player overshoots, target speeds back up
      else if (distAhead < 12) desiredSpeed = Math.max(desiredSpeed, playerSpeed * 0.88 + 1.5);

      if (u.nitroTimer > 0) desiredSpeed += 9.5 + this.diffCfg.aiDifficulty * 4.5;
      if (u.brakeTimer > 0) desiredSpeed *= 0.58;
      if (u.isDecoy) desiredSpeed += Math.sin(elapsedSec * 1.4 + u.x) * 2.8;

      u.speed = THREE.MathUtils.lerp(u.speed, desiredSpeed, dt * 3.2);
      const maxLat = 9.5 * this.diffCfg.aiEvadeStrength;
      const dx = u.targetLaneX - u.x;
      u.vx = THREE.MathUtils.clamp(dx * (2.9 * this.diffCfg.aiEvadeStrength), -maxLat, maxLat);
      u.x = THREE.MathUtils.clamp(u.x + u.vx * dt, -halfRoad, halfRoad);
      u.z -= u.speed * dt;

      // Keep decoys near the chase zone
      if (u.isDecoy && playerZ - u.z > 105) {
        u.z = playerZ - this.rng.range(38, 62);
      }

      u.visual.group.position.set(u.x, 0, u.z);
      u.visual.group.rotation.y = THREE.MathUtils.lerp(
        u.visual.group.rotation.y,
        THREE.MathUtils.clamp(-u.vx * 0.032, -0.25, 0.25),
        dt * 7
      );

      for (const w of u.visual.wheels) w.rotation.x -= u.speed * dt * 0.9;

      // Subtle clues only; reveal unmistakable rings ONLY when Decoy Detector is active!
      if (!u.isDecoy) {
        if (u.visual.beaconLight) {
          (u.visual.beaconLight.material as THREE.MeshBasicMaterial).color.setHex(
            detectorActive ? 0xf43f5e : 0xb45309
          );
        }
        if (u.visual.clueRing) {
          const mat = u.visual.clueRing.material as THREE.MeshBasicMaterial;
          mat.color.setHex(0xf43f5e);
          mat.opacity = detectorActive ? 0.92 : 0.0;
          u.visual.clueRing.scale.setScalar(detectorActive ? 1.14 + Math.sin(elapsedSec * 9) * 0.08 : 1.0);
        }
      } else {
        if (u.visual.tauntSign) {
          u.visual.tauntSign.visible = u.tauntTimer > 0 || detectorActive;
        }
        if (u.visual.clueRing) {
          (u.visual.clueRing.material as THREE.MeshBasicMaterial).opacity = detectorActive ? 0.65 : 0.0;
        }
      }

      this.physics.upsertBox(u.id, u.x, u.visual.halfH, u.z, u.visual.halfW, u.visual.halfH, u.visual.halfL);
    }

    const targetsRemaining = this.getRemainingCount();
    return {
      isUTurn: this.uturnActiveSec > 0,
      nearestDistM: nearestDistM === 999 ? 0 : nearestDistM,
      targetsRemaining,
    };
  }

  canHitTarget(targetId: string): boolean {
    const t = this.targets.find((u) => u.id === targetId);
    return Boolean(t && !t.disabled && t.hitCooldown <= 0);
  }

  damageTarget(targetId: string, amount: number): TargetDamageResult {
    const t = this.targets.find((u) => u.id === targetId);
    if (!t || t.disabled) {
      return {
        found: false,
        remainingHp: 0,
        justDisabled: false,
        allDisabled: this.getRemainingCount() === 0,
        targetsRemaining: this.getRemainingCount(),
      };
    }

    t.hitCooldown = 0.55;
    t.hp = Math.max(0, t.hp - amount);
    let justDisabled = false;

    if (t.hp <= 0) {
      t.disabled = true;
      t.disableTimer = 0;
      justDisabled = true;
      this.physics.remove(t.id);
      if (t.visual.beaconLight) t.visual.beaconLight.visible = false;
      if (t.visual.clueRing) t.visual.clueRing.visible = false;
      t.visual.headlights.forEach((h) => {
        h.visible = false;
      });
    } else {
      // Brief shove forward to prevent infinite glue contact
      t.nitroTimer = Math.max(t.nitroTimer, 0.5);
    }

    const targetsRemaining = this.getRemainingCount();
    return {
      found: true,
      remainingHp: t.hp,
      justDisabled,
      allDisabled: targetsRemaining === 0,
      targetsRemaining,
    };
  }

  triggerDecoyTaunt(decoyId: string): void {
    const d = this.decoys.find((u) => u.id === decoyId);
    if (d) d.tauntTimer = 3.2;
  }

  getAllTargets(): GetawayUnit[] {
    return this.targets;
  }

  getActiveTargets(): GetawayUnit[] {
    return this.targets.filter((t) => !t.disabled);
  }

  getRemainingCount(): number {
    return this.targets.filter((t) => !t.disabled).length;
  }

  getTotalCount(): number {
    return this.targets.length;
  }

  getTotalHp(): { hp: number; maxHp: number } {
    let hp = 0;
    let maxHp = 0;
    for (const t of this.targets) {
      hp += t.hp;
      maxHp += t.maxHp;
    }
    return { hp, maxHp: Math.max(1, maxHp) };
  }

  getDecoys(): GetawayUnit[] {
    return this.decoys;
  }

  getDecoyCount(): number {
    return this.decoys.length;
  }

  clear(): void {
    for (const t of this.targets) {
      this.scene.remove(t.visual.group);
      this.physics.remove(t.id);
    }
    this.targets = [];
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
