import * as THREE from 'three';
import { AssetLoader } from '../engine/AssetLoader';
import { BANGLA_SIGNBOARDS } from '../../data/signboards';
import type { EnvironmentTheme } from '../../types/game';

export class EnvironmentFactory {
  private sharedPoleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
  private sharedBulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private sharedTrunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.95 });
  private sharedLeafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
  private sharedBambooMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.9 });

  constructor(private assets: AssetLoader) {}

  createTeaStall(): THREE.Group {
    const g = new THREE.Group();
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.15, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 })
    );
    counter.position.y = 0.58;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(3.9, 0.22, 2.9),
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.7 })
    );
    roof.position.y = 2.65;
    roof.rotation.z = 0.08;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.1, 0.88),
      new THREE.MeshBasicMaterial({
        map: this.assets.getSignTexture('মামা চা স্টল', '#14532d', '#fef08a', '#f97316'),
      })
    );
    sign.position.set(0, 3.12, 1.1);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), this.sharedBulbMat);
    bulb.position.set(0, 2.38, 0.9);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), this.sharedBambooMat);
    p1.position.set(-1.5, 1.3, 0.95);
    const p2 = p1.clone();
    p2.position.x = 1.5;
    g.add(counter, roof, sign, bulb, p1, p2);
    return g;
  }

  createFuchkaCart(): THREE.Group {
    const g = new THREE.Group();
    const cart = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.0, 1.4),
      new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.65 })
    );
    cart.position.y = 0.75;
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.18, 1.65),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 })
    );
    canopy.position.y = 2.35;
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.1, 0.6),
      new THREE.MeshBasicMaterial({
        map: this.assets.getSignTexture('ফুচকা কর্নার', '#881337', '#fef08a', '#facc15'),
      })
    );
    sign.position.set(0, 2.75, 0.6);
    g.add(cart, canopy, sign);
    return g;
  }

  createVegetableMarket(): THREE.Group {
    const g = new THREE.Group();
    const tarp = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.18, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 })
    );
    tarp.position.y = 2.55;
    const crates = [0xef4444, 0xfacc15, 0x22c55e, 0xf97316].map((c, i) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.65, 1.1),
        new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 })
      );
      m.position.set(-1.8 + i * 1.2, 0.35, 0.4);
      return m;
    });
    g.add(tarp, ...crates);
    return g;
  }

  createBuilding(height: number, width: number, color: number): THREE.Group {
    const g = new THREE.Group();
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, 6.2),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85 })
    );
    mesh.position.y = height / 2;
    mesh.castShadow = false;
    g.add(mesh);

    // Painted Bengali signboard on lower floor
    if (Math.random() > 0.35) {
      const txt = BANGLA_SIGNBOARDS[Math.floor(Math.random() * BANGLA_SIGNBOARDS.length)];
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(Math.min(width - 0.6, 4.4), 1.15),
        new THREE.MeshBasicMaterial({
          map: this.assets.getSignTexture(
            txt,
            ['#14532d', '#1e3a8a', '#7f1d1d', '#0f766e'][Math.floor(Math.random() * 4)],
            '#fef08a',
            '#f43f5e'
          ),
        })
      );
      sign.position.set(0, 3.2, 3.16);
      g.add(sign);
    }

    // Lit window strips
    const winMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
    const rows = Math.min(4, Math.floor(height / 3.4));
    for (let r = 1; r <= rows; r++) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.72, 0.48), winMat);
      w.position.set(0, r * 3.1 + 1.8, 3.12);
      g.add(w);
    }
    return g;
  }

  createTree(isPalm = false): THREE.Group {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(isPalm ? 0.18 : 0.25, isPalm ? 0.3 : 0.38, isPalm ? 6.2 : 3.2, 7),
      this.sharedTrunkMat
    );
    trunk.position.y = isPalm ? 3.1 : 1.6;
    g.add(trunk);

    if (isPalm) {
      for (let i = 0; i < 6; i++) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 2.8), this.sharedLeafMat);
        frond.position.y = 6.2;
        frond.rotation.y = (i * Math.PI) / 3;
        frond.rotation.x = 0.42;
        g.add(frond);
      }
    } else {
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 0), this.sharedLeafMat);
      crown.position.y = 3.9;
      g.add(crown);
    }
    return g;
  }

  createStreetlight(side: -1 | 1): THREE.Group {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 7.2, 6), this.sharedPoleMat);
    pole.position.y = 3.6;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.14, 0.14), this.sharedPoleMat);
    arm.position.set(-side * 1.0, 7.1, 0);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.32), this.sharedBulbMat);
    lamp.position.set(-side * 1.9, 6.98, 0);
    g.add(pole, arm, lamp);
    return g;
  }

  createOverheadGantry(roadWidth: number, text: string, accent = 0x16a34a): THREE.Group {
    const g = new THREE.Group();
    const pGeo = new THREE.BoxGeometry(0.7, 7.8, 0.7);
    const pL = new THREE.Mesh(pGeo, this.sharedPoleMat);
    pL.position.set(-roadWidth / 2 - 1.1, 3.9, 0);
    const pR = pL.clone();
    pR.position.x = roadWidth / 2 + 1.1;
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(roadWidth + 3.0, 0.75, 0.75),
      new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4 })
    );
    beam.position.set(0, 7.45, 0);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.min(roadWidth * 0.72, 12), 2.1),
      new THREE.MeshBasicMaterial({
        map: this.assets.getSignTexture(text, '#0b1f17', '#fef08a', '#e11d48'),
        side: THREE.DoubleSide,
      })
    );
    sign.position.set(0, 6.3, 0.42);
    g.add(pL, pR, beam, sign);
    return g;
  }

  createChunkProps(theme: EnvironmentTheme, roadWidth: number, chunkLen: number, density: number): THREE.Group {
    const g = new THREE.Group();
    const edge = roadWidth / 2 + 3.2;

    const isRural = theme === 'rural_shortcut';
    const isFerry = theme === 'ferry_ghat';

    // Ground shoulder strip
    const groundMat = new THREE.MeshStandardMaterial({
      color: isRural ? 0x4d7c0f : isFerry ? 0x0369a1 : 0x334155,
      roughness: isFerry ? 0.25 : 0.95,
    });
    const shoulder = new THREE.Mesh(new THREE.PlaneGeometry(110, chunkLen), groundMat);
    shoulder.rotation.x = -Math.PI / 2;
    shoulder.position.y = -0.08;
    g.add(shoulder);

    // Sidewalks / raised curbs for urban chunks
    if (!isRural) {
      const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 });
      const curbGeo = new THREE.BoxGeometry(2.4, 0.28, chunkLen);
      const cL = new THREE.Mesh(curbGeo, curbMat);
      cL.position.set(-roadWidth / 2 - 1.2, 0.14, 0);
      const cR = cL.clone();
      cR.position.x = roadWidth / 2 + 1.2;
      g.add(cL, cR);
    }

    const propCount = Math.max(2, Math.round(5 * density));
    for (let i = 0; i < propCount; i++) {
      const z = -chunkLen / 2 + (chunkLen / propCount) * i + 2;
      const side: -1 | 1 = i % 2 === 0 ? -1 : 1;

      if (i % 2 === 0) {
        const lamp = this.createStreetlight(side);
        lamp.position.set(side * (roadWidth / 2 + 1.4), 0, z);
        g.add(lamp);
      }

      if (isRural) {
        const tree = this.createTree(Math.random() > 0.45);
        tree.position.set(side * (edge + 2 + Math.random() * 14), 0, z);
        g.add(tree);
      } else if (theme === 'flyover') {
        // Elevated concrete barrier & distant skyline towers
        const b = this.createBuilding(10 + Math.random() * 16, 6 + Math.random() * 4, [0x475569, 0x334155, 0x64748b][i % 3]);
        b.position.set(side * (edge + 14 + Math.random() * 8), -8, z);
        g.add(b);
      } else {
        const roll = Math.random();
        if (roll < 0.16) {
          const tea = this.createTeaStall();
          tea.position.set(side * (edge + 0.8), 0, z);
          tea.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          g.add(tea);
        } else if (roll < 0.28) {
          const cart = this.createFuchkaCart();
          cart.position.set(side * (edge + 0.6), 0, z);
          cart.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          g.add(cart);
        } else if (roll < 0.38) {
          const mkt = this.createVegetableMarket();
          mkt.position.set(side * (edge + 2.4), 0, z);
          g.add(mkt);
        } else if (roll < 0.56) {
          const tree = this.createTree(Math.random() > 0.5);
          tree.position.set(side * (edge + 1.8), 0, z);
          g.add(tree);
        } else {
          const palette = [0xd6d3d1, 0xfef3c7, 0xbae6fd, 0xfecdd3, 0xa7f3d0, 0x94a3b8];
          const b = this.createBuilding(7 + Math.random() * 12, 6 + Math.random() * 3.5, palette[i % palette.length]);
          b.position.set(side * (edge + 5.2 + Math.random() * 2.5), 0, z);
          b.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;
          g.add(b);
        }
      }
    }

    return g;
  }
}
