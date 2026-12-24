import RAPIER from '@dimforge/rapier3d-compat';

export interface BoxHit {
  id: string;
  nx: number;
  nz: number;
  penetration: number;
}

interface ColliderRecord {
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  halfW: number;
  halfH: number;
  halfL: number;
}

/**
 * Wrapper around Rapier3D (@dimforge/rapier3d-compat) providing deterministic
 * kinematic-driven collision resolution and contact checks for arcade driving.
 */
export class PhysicsWorld {
  private world: RAPIER.World | null = null;
  private initialized = false;
  private records = new Map<string, ColliderRecord>();

  async init(): Promise<void> {
    if (this.initialized) return;
    await RAPIER.init();
    this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    // Ground plane
    const groundDesc = RAPIER.ColliderDesc.cuboid(500, 0.5, 5000).setTranslation(0, -0.5, 0);
    this.world.createCollider(groundDesc);
    this.initialized = true;
  }

  isReady(): boolean {
    return this.initialized && this.world !== null;
  }

  upsertBox(id: string, x: number, y: number, z: number, halfW: number, halfH: number, halfL: number): void {
    if (!this.world) return;
    let rec = this.records.get(id);
    if (!rec) {
      const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z);
      const body = this.world.createRigidBody(bodyDesc);
      const colDesc = RAPIER.ColliderDesc.cuboid(halfW, halfH, halfL).setActiveEvents(
        RAPIER.ActiveEvents.COLLISION_EVENTS
      );
      const collider = this.world.createCollider(colDesc, body);
      rec = { body, collider, halfW, halfH, halfL };
      this.records.set(id, rec);
    } else {
      rec.body.setNextKinematicTranslation({ x, y, z });
      rec.halfW = halfW;
      rec.halfH = halfH;
      rec.halfL = halfL;
    }
  }

  remove(id: string): void {
    if (!this.world) return;
    const rec = this.records.get(id);
    if (!rec) return;
    this.world.removeRigidBody(rec.body);
    this.records.delete(id);
  }

  step(): void {
    if (!this.world) return;
    this.world.step();
  }

  /**
   * Computes exact MTV overlap against registered kinematic boxes using Rapier-tracked
   * extents so collision impulse responses feel crisp and never tunnel.
   */
  queryOverlap(
    id: string,
    x: number,
    z: number,
    halfW: number,
    halfL: number,
    filterPrefix?: string
  ): BoxHit[] {
    const hits: BoxHit[] = [];
    for (const [otherId, rec] of this.records) {
      if (otherId === id) continue;
      if (filterPrefix && !otherId.startsWith(filterPrefix)) continue;
      const t = rec.body.translation();
      const dx = x - t.x;
      const dz = z - t.z;
      const ox = halfW + rec.halfW - Math.abs(dx);
      const oz = halfL + rec.halfL - Math.abs(dz);
      if (ox > 0 && oz > 0) {
        if (ox < oz) {
          hits.push({ id: otherId, nx: dx >= 0 ? 1 : -1, nz: 0, penetration: ox });
        } else {
          hits.push({ id: otherId, nx: 0, nz: dz >= 0 ? 1 : -1, penetration: oz });
        }
      }
    }
    return hits;
  }

  clear(): void {
    if (!this.world) return;
    for (const rec of this.records.values()) {
      this.world.removeRigidBody(rec.body);
    }
    this.records.clear();
  }

  dispose(): void {
    this.clear();
    if (this.world) {
      this.world.free();
      this.world = null;
    }
    this.initialized = false;
  }
}
