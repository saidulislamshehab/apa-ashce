import * as THREE from 'three';

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

export class ParticleSystem {
  private instanced: THREE.InstancedMesh;
  private particles: Particle[] = [];
  private dummy = new THREE.Object3D();
  private cursor = 0;

  // Rain streaks
  private rainLines: THREE.LineSegments | null = null;
  private rainPositions: Float32Array | null = null;
  private rainCount = 0;

  constructor(
    private scene: THREE.Scene,
    private maxCount: number,
    rainCount: number,
  ) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
    this.instanced = new THREE.InstancedMesh(geo, mat, maxCount);
    this.instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.instanced.frustumCulled = false;

    for (let i = 0; i < maxCount; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        size: 0.1,
        color: new THREE.Color(0xffffff),
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0.001);
      this.dummy.updateMatrix();
      this.instanced.setMatrixAt(i, this.dummy.matrix);
      this.instanced.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.scene.add(this.instanced);

    this.rainCount = rainCount;
    if (rainCount > 0) {
      const positions = new Float32Array(rainCount * 6);
      for (let i = 0; i < rainCount; i++) {
        const x = (Math.random() - 0.5) * 60;
        const y = Math.random() * 24;
        const z = (Math.random() - 0.5) * 80;
        positions[i * 6 + 0] = x;
        positions[i * 6 + 1] = y;
        positions[i * 6 + 2] = z;
        positions[i * 6 + 3] = x;
        positions[i * 6 + 4] = y - 1.1;
        positions[i * 6 + 5] = z + 0.35;
      }
      this.rainPositions = positions;
      const rGeo = new THREE.BufferGeometry();
      rGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const rMat = new THREE.LineBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42 });
      this.rainLines = new THREE.LineSegments(rGeo, rMat);
      this.rainLines.frustumCulled = false;
      this.rainLines.visible = false;
      this.scene.add(this.rainLines);
    }
  }

  setEnabled(enabled: boolean) {
    this.instanced.visible = enabled;
    if (!enabled && this.rainLines) this.rainLines.visible = false;
  }

  emit(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    colorHex: number,
    size: number,
    life: number,
  ): void {
    const p = this.particles[this.cursor];
    this.cursor = (this.cursor + 1) % this.maxCount;
    p.active = true;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.color.setHex(colorHex);
    p.size = size;
    p.life = life;
    p.maxLife = life;
  }

  burst(x: number, y: number, z: number, colorHex: number, count = 10, speed = 8): void {
    for (let i = 0; i < count; i++) {
      this.emit(
        x + (Math.random() - 0.5) * 0.9,
        y + Math.random() * 0.6,
        z + (Math.random() - 0.5) * 0.9,
        (Math.random() - 0.5) * speed,
        2 + Math.random() * speed * 0.7,
        (Math.random() - 0.5) * speed,
        colorHex,
        0.18 + Math.random() * 0.22,
        0.35 + Math.random() * 0.35,
      );
    }
  }

  update(dt: number, anchorZ: number, rainIntensity: number): void {
    if (!this.instanced.visible) return;
    let dirty = false;
    for (let i = 0; i < this.maxCount; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0.001);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vy -= 4.5 * dt;
        const scale = p.size * (p.life / p.maxLife);
        this.dummy.position.set(p.x, p.y, p.z);
        this.dummy.scale.setScalar(Math.max(0.02, scale));
        this.dummy.rotation.set(p.life * 3, p.life * 2, 0);
        this.instanced.setColorAt(i, p.color);
      }
      this.dummy.updateMatrix();
      this.instanced.setMatrixAt(i, this.dummy.matrix);
    }
    if (dirty) {
      this.instanced.instanceMatrix.needsUpdate = true;
      if (this.instanced.instanceColor) this.instanced.instanceColor.needsUpdate = true;
    }

    if (this.rainLines && this.rainPositions) {
      this.rainLines.visible = rainIntensity > 0.05;
      if (this.rainLines.visible) {
        (this.rainLines.material as THREE.LineBasicMaterial).opacity = Math.min(
          0.55,
          0.25 + rainIntensity * 0.3,
        );
        const pos = this.rainPositions;
        for (let i = 0; i < this.rainCount; i++) {
          let x = pos[i * 6 + 0];
          let y = pos[i * 6 + 1] - (28 + rainIntensity * 12) * dt;
          let z = pos[i * 6 + 2];
          if (y < 0 || z > anchorZ + 25 || z < anchorZ - 65) {
            x = (Math.random() - 0.5) * 58;
            y = 14 + Math.random() * 14;
            z = anchorZ - 60 + Math.random() * 80;
          }
          pos[i * 6 + 0] = x;
          pos[i * 6 + 1] = y;
          pos[i * 6 + 2] = z;
          pos[i * 6 + 3] = x;
          pos[i * 6 + 4] = y - 1.25;
          pos[i * 6 + 5] = z + 0.45;
        }
        (this.rainLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      }
    }
  }

  dispose(): void {
    this.scene.remove(this.instanced);
    this.instanced.geometry.dispose();
    (this.instanced.material as THREE.Material).dispose();
    if (this.rainLines) {
      this.scene.remove(this.rainLines);
      this.rainLines.geometry.dispose();
      (this.rainLines.material as THREE.Material).dispose();
    }
  }
}
