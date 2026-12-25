import * as THREE from 'three';
import type { TrafficKind, VehicleId } from '../../types/game';
import { VEHICLE_MAP } from '../../data/vehicles';
import { AssetLoader } from '../engine/AssetLoader';
import { TRUCK_SLOGANS } from '../../data/signboards';

export interface VehicleVisual {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  headlights: THREE.Object3D[];
  steering?: THREE.Object3D[];
  wheelRadius?: number;
  patrolLights?: THREE.Mesh[];
  shieldMesh?: THREE.Mesh;
  nitroFlame?: THREE.Mesh;
  clueRing?: THREE.Mesh;
  beaconLight?: THREE.Mesh;
  tauntSign?: THREE.Mesh;
  halfW: number;
  halfL: number;
  halfH: number;
}

const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 12);
wheelGeo.rotateZ(Math.PI / 2);
const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.3 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.85 });
const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

function makeWheel(x: number, y: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(wheelGeo, wheelMat);
  tire.scale.setScalar(scale);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.18 * scale, 0.3 * scale, 8).rotateZ(Math.PI / 2),
    rimMat
  );
  g.add(tire, rim);
  g.position.set(x, y, z);
  return g;
}

function addLights(
  group: THREE.Group,
  halfW: number,
  halfL: number,
  y: number,
  headlights: THREE.Mesh[],
  withBeam = false
): void {
  const lGeo = new THREE.BoxGeometry(0.36, 0.18, 0.12);
  const hl = new THREE.Mesh(lGeo, headLightMat);
  hl.position.set(-halfW + 0.32, y, -halfL - 0.02);
  const hr = new THREE.Mesh(lGeo, headLightMat);
  hr.position.set(halfW - 0.32, y, -halfL - 0.02);
  group.add(hl, hr);
  headlights.push(hl, hr);

  const tl = new THREE.Mesh(lGeo, tailLightMat);
  tl.position.set(-halfW + 0.32, y, halfL + 0.02);
  const tr = new THREE.Mesh(lGeo, tailLightMat);
  tr.position.set(halfW - 0.32, y, halfL + 0.02);
  group.add(tl, tr);

  if (withBeam) {
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beamGeo = new THREE.ConeGeometry(2.6, 14, 10, 1, true);
    beamGeo.rotateX(Math.PI / 2);
    const bl = new THREE.Mesh(beamGeo, beamMat);
    bl.position.set(-halfW * 0.55, 0.45, -halfL - 7);
    const br = new THREE.Mesh(beamGeo, beamMat);
    br.position.set(halfW * 0.55, 0.45, -halfL - 7);
    group.add(bl, br);
  }
}

export class VehicleFactory {
  constructor(private assets: AssetLoader) {}

  createPlayerVehicle(id: VehicleId, model: THREE.Group | null, illuminateRoad = false): VehicleVisual {
    const visual = model ? this.rigModel(model, id) : this.createFallback(id);
    const { group, halfW, halfL } = visual;
    if (model && illuminateRoad) {
      // One feathered light pool for the pair of headlights, including on low graphics.
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const ctx = canvas.getContext('2d')!;
      for (const lamp of visual.headlights) {
        const x = 48 + lamp.position.x * 10;
        const pool = ctx.createRadialGradient(x,92,1,x,86,75);
        pool.addColorStop(0,'rgba(255,237,172,.37)');
        pool.addColorStop(.6,'rgba(255,235,171,.09)');
        pool.addColorStop(1,'transparent');
        ctx.fillStyle = pool;
        ctx.beginPath(); ctx.moveTo(x-4,96); ctx.lineTo(x-30,0); ctx.lineTo(x+30,0); ctx.lineTo(x+4,96); ctx.fill();
      }
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(8,10),new THREE.MeshBasicMaterial({
        map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending
      }));
      beam.rotation.x = -Math.PI / 2; beam.position.set(0,.032,-halfL-5); group.add(beam);
    }
    // Shield bubble
    const shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(halfW, halfL) + 0.55, 16, 12),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.24,
        wireframe: true,
      })
    );
    shieldMesh.position.y = 1.0;
    shieldMesh.visible = false;
    group.add(shieldMesh);

    // Nitro exhaust flame
    const nitroFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 2.2, 8).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
    );
    nitroFlame.position.set(0, 0.52, halfL + 1.15);
    nitroFlame.visible = false;
    group.add(nitroFlame);

    return { ...visual, shieldMesh, nitroFlame };
  }

  private rigModel(group: THREE.Group, id: VehicleId): VehicleVisual {
    const wheels: THREE.Object3D[] = [], steering: THREE.Object3D[] = [];
    group.traverse(node => {
      if (node.name.startsWith('steer_')) steering.push(node);
      if (node.name.startsWith('tire_')) wheels.push(node);
    });
    const bounds = new THREE.Box3().setFromObject(group, true);
    const halfW = Math.max(-bounds.min.x, bounds.max.x);
    const halfL = Math.max(-bounds.min.z, bounds.max.z);
    const headlights: THREE.Object3D[] = [];
    for (const side of (id === 'cng' || id === 'rickshaw' ? [0] : [-1, 1])) {
      const socket = new THREE.Object3D();
      socket.position.set(side * halfW * .65, bounds.max.y * .44, -halfL);
      headlights.push(socket);
      group.add(socket);
    }
    const shade = document.createElement('canvas');
    shade.width = shade.height = 64;
    const ctx = shade.getContext('2d')!;
    const fade = ctx.createRadialGradient(32,32,4,32,32,32);
    fade.addColorStop(0,'rgba(0,0,0,.5)'); fade.addColorStop(.68,'rgba(0,0,0,.30)'); fade.addColorStop(1,'transparent');
    ctx.fillStyle = fade; ctx.fillRect(0,0,64,64);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2.65,halfL * 2.42),
      new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(shade), transparent:true, depthWrite:false}));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = .018; group.add(shadow);
    const patrolLights = id === 'patrol_car' ? [-1,1].map(side => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(.394,.136,.228),
        new THREE.MeshBasicMaterial({color: side < 0 ? 0xff4052 : 0x449aff}));
      lamp.position.set(side * .22,2.04,-.42); group.add(lamp); return lamp;
    }) : undefined;
    return { group, steering, wheels, headlights, patrolLights, wheelRadius: wheels[0]?.parent?.position.y,
      halfW, halfL, halfH: bounds.max.y / 2 };
  }

  private createFallback(id: VehicleId): VehicleVisual {
    const def = VEHICLE_MAP[id];
    const group = new THREE.Group();
    const wheels: THREE.Object3D[] = [];
    const headlights: THREE.Mesh[] = [];

    const bodyMat = new THREE.MeshStandardMaterial({
      color: def.primaryColor,
      roughness: 0.38,
      metalness: 0.35,
    });
    const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.45 });
    const roofMat = new THREE.MeshStandardMaterial({ color: def.roofColor, roughness: 0.45 });

    let halfW = 1.02;
    let halfL = 2.08;
    let halfH = 0.85;

    if (id === 'cng') {
      halfW = 0.8;
      halfL = 1.5;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.62, 2.7), bodyMat);
      base.position.y = 0.55;
      base.castShadow = true;
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.85, 2.1), accentMat);
      canopy.position.set(0, 1.28, 0.2);
      canopy.castShadow = true;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.16, 2.2), roofMat);
      roof.position.set(0, 1.72, 0.2);
      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.55, 0.12), glassMat);
      frontGlass.position.set(0, 1.28, -0.82);
      group.add(base, canopy, roof, frontGlass);
      wheels.push(makeWheel(0, 0.32, -1.1, 0.85));
      wheels.push(makeWheel(-0.74, 0.32, 0.92, 0.85));
      wheels.push(makeWheel(0.74, 0.32, 0.92, 0.85));
    } else if (id === 'rickshaw') {
      halfW = 0.72;
      halfL = 1.45;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.22, 1.9), bodyMat);
      deck.position.set(0, 0.48, 0.25);
      const hood = new THREE.Mesh(
        new THREE.BoxGeometry(1.32, 0.98, 1.25),
        new THREE.MeshStandardMaterial({ map: this.assets.getArtBandTexture(), roughness: 0.6 })
      );
      hood.position.set(0, 1.15, 0.58);
      hood.castShadow = true;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.45), roofMat);
      seat.position.set(0, 0.92, -0.58);
      const rider = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.22, 0.42, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
      );
      rider.position.set(0, 1.38, -0.55);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0x16a34a })
      );
      head.position.set(0, 1.82, -0.55);
      group.add(deck, hood, seat, rider, head);
      wheels.push(makeWheel(0, 0.36, -1.05, 1.0));
      wheels.push(makeWheel(-0.68, 0.36, 0.85, 1.0));
      wheels.push(makeWheel(0.68, 0.36, 0.85, 1.0));
    } else if (id === 'local_truck') {
      halfW = 1.22;
      halfL = 2.68;
      halfH = 1.35;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 1.75), bodyMat);
      cab.position.set(0, 1.28, -1.55);
      cab.castShadow = true;
      const wind = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.65, 0.12), glassMat);
      wind.position.set(0, 1.56, -2.42);
      const cargo = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 1.85, 3.35),
        new THREE.MeshStandardMaterial({ map: this.assets.getArtBandTexture(), roughness: 0.55 })
      );
      cargo.position.set(0, 1.48, 0.92);
      cargo.castShadow = true;
      const crown = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.32, 0.55), roofMat);
      crown.position.set(0, 2.25, -1.7);
      group.add(cab, wind, cargo, crown);
      wheels.push(makeWheel(-1.12, 0.42, -1.65, 1.18));
      wheels.push(makeWheel(1.12, 0.42, -1.65, 1.18));
      wheels.push(makeWheel(-1.12, 0.42, 1.45, 1.18));
      wheels.push(makeWheel(1.12, 0.42, 1.45, 1.18));
    } else if (id === 'microbus' || id === 'mini_pickup') {
      halfW = 1.08;
      halfL = 2.25;
      halfH = 1.05;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.08, 1.32, 4.35), bodyMat);
      base.position.y = 1.0;
      base.castShadow = true;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.22, 4.38), accentMat);
      stripe.position.y = 0.88;
      const glassBand = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.48, 3.4), glassMat);
      glassBand.position.set(0, 1.32, -0.15);
      if (id === 'mini_pickup') {
        const bed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.4, 2.05), roofMat);
        bed.position.set(0, 1.62, 1.05);
        group.add(bed);
      }
      group.add(base, stripe, glassBand);
      wheels.push(makeWheel(-0.98, 0.36, -1.35));
      wheels.push(makeWheel(0.98, 0.36, -1.35));
      wheels.push(makeWheel(-0.98, 0.36, 1.38));
      wheels.push(makeWheel(0.98, 0.36, 1.38));
    } else {
      // Sedan / Sports / Patrol
      const isSports = id === 'sports_car';
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.0, isSports ? 0.62 : 0.78, 4.05), bodyMat);
      chassis.position.y = isSports ? 0.64 : 0.72;
      chassis.castShadow = true;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.72, isSports ? 0.48 : 0.62, isSports ? 1.85 : 2.1),
        roofMat
      );
      cabin.position.set(0, isSports ? 1.12 : 1.34, isSports ? 0.22 : 0.12);
      cabin.castShadow = true;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.76, isSports ? 0.36 : 0.45, isSports ? 1.7 : 1.92),
        glassMat
      );
      glass.position.set(0, isSports ? 1.1 : 1.32, isSports ? 0.2 : 0.1);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 3.95), accentMat);
      stripe.position.set(0, isSports ? 0.96 : 1.12, 0);
      group.add(chassis, cabin, glass, stripe);

      if (isSports) {
        const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.38), accentMat);
        spoiler.position.set(0, 1.24, 1.88);
        group.add(spoiler);
      }

      if (id === 'patrol_car') {
        const barRed = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.16, 0.24),
          new THREE.MeshBasicMaterial({ color: 0xef4444 })
        );
        barRed.position.set(-0.32, 1.72, 0.1);
        const barBlue = new THREE.Mesh(
          new THREE.BoxGeometry(0.5, 0.16, 0.24),
          new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
        );
        barBlue.position.set(0.32, 1.72, 0.1);
        group.add(barRed, barBlue);
      }

      wheels.push(makeWheel(-0.95, 0.35, -1.25));
      wheels.push(makeWheel(0.95, 0.35, -1.25));
      wheels.push(makeWheel(-0.95, 0.35, 1.25));
      wheels.push(makeWheel(0.95, 0.35, 1.25));
    }

    wheels.forEach((w) => group.add(w));
    addLights(group, halfW, halfL, 0.72, headlights, true);
    return { group, wheels, headlights, halfW, halfL, halfH };
  }


  createGetawayVehicle(isDecoy: boolean, armored = false): VehicleVisual {
    const group = new THREE.Group();
    const wheels: THREE.Object3D[] = [];
    const headlights: THREE.Mesh[] = [];

    const suvMat = new THREE.MeshStandardMaterial({
      color: armored ? 0x09090b : 0x111827,
      roughness: 0.25,
      metalness: 0.75,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: armored ? 0xf59e0b : 0xe5e7eb,
      roughness: 0.3,
      metalness: 0.8,
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.24, 1.02, 4.7), suvMat);
    chassis.position.y = 0.86;
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.78, 3.05), suvMat);
    cabin.position.set(0, 1.72, 0.15);
    cabin.castShadow = true;
    const windows = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.55, 2.75), glassMat);
    windows.position.set(0, 1.7, 0.15);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.36, 0.14), trimMat);
    grille.position.set(0, 0.9, -2.36);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.28, 0.26), trimMat);
    bumper.position.set(0, 0.54, 2.34);

    group.add(chassis, cabin, windows, grille, bumper);

    // Wheels
    for (const [wx, wz] of [
      [-1.08, -1.45],
      [1.08, -1.45],
      [-1.08, 1.45],
      [1.08, 1.45],
    ]) {
      const w = makeWheel(wx, 0.42, wz, 1.15);
      wheels.push(w);
      group.add(w);
    }

    addLights(group, 1.12, 2.35, 0.88, headlights, true);

    // Subtle visual differences so decoys genuinely confuse the player:
    // No giant "TARGET VIP" banner or bright glowing ring during normal play.
    let beaconLight: THREE.Mesh | undefined;
    let clueRing: THREE.Mesh | undefined;
    let tauntSign: THREE.Mesh | undefined;

    if (!isDecoy) {
      // Subtle roof antenna with a tiny muted amber tip (observable up close)
      const antenna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6),
        trimMat
      );
      antenna.position.set(0.62, 2.38, 1.12);
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xb45309 })
      );
      tip.position.set(0.62, 2.74, 1.12);
      beaconLight = tip;
      group.add(antenna, tip);

      // Ring stays HIDDEN unless the Decoy Detector power-up is active
      clueRing = new THREE.Mesh(
        new THREE.RingGeometry(2.55, 2.98, 28).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: 0xf43f5e,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
        })
      );
      clueRing.position.y = 0.08;
      group.add(clueRing);
    } else {
      // Matching thin roof antenna stub without amber tip for subtle confusion
      const antenna = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.42, 6),
        suvMat
      );
      antenna.position.set(-0.6, 2.24, 1.1);
      group.add(antenna);

      // Decoy taunt board (hidden until player rams decoy or activates detector)
      const tauntTex = this.assets.getSignTexture('ভুল গাড়ি ধরছেন ভাই!', '#991b1b', '#ffffff', '#facc15');
      tauntSign = new THREE.Mesh(
        new THREE.PlaneGeometry(3.4, 1.05),
        new THREE.MeshBasicMaterial({ map: tauntTex, side: THREE.DoubleSide })
      );
      tauntSign.position.set(0, 2.9, 0);
      tauntSign.visible = false;
      group.add(tauntSign);

      clueRing = new THREE.Mesh(
        new THREE.RingGeometry(2.3, 2.65, 24).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.0,
          side: THREE.DoubleSide,
        })
      );
      clueRing.position.y = 0.08;
      group.add(clueRing);
    }

    return {
      group,
      wheels,
      headlights,
      clueRing,
      beaconLight,
      tauntSign,
      halfW: 1.15,
      halfL: 2.38,
      halfH: 1.15,
    };
  }

  createTrafficVehicle(kind: TrafficKind, colorHex?: number): VehicleVisual {
    const group = new THREE.Group();
    const wheels: THREE.Object3D[] = [];
    const headlights: THREE.Mesh[] = [];
    let halfW = 1.0;
    let halfL = 2.0;
    let halfH = 1.0;

    if (kind === 'bus') {
      halfW = 1.3;
      halfL = 4.2;
      halfH = 1.75;
      const bodyColor = colorHex ?? [0xe11d48, 0x0284c7, 0x16a34a, 0xf97316, 0x7c3aed][Math.floor(Math.random() * 5)];
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.52, 2.65, 8.2),
        new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.55 })
      );
      body.position.y = 1.75;
      body.castShadow = true;
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(2.56, 0.55, 8.24),
        new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 })
      );
      band.position.y = 1.5;
      const glass = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.72, 7.6), glassMat);
      glass.position.y = 2.32;
      group.add(body, band, glass);
      for (const [wx, wz] of [
        [-1.18, -2.5],
        [1.18, -2.5],
        [-1.18, 2.5],
        [1.18, 2.5],
      ]) {
        const w = makeWheel(wx, 0.45, wz, 1.25);
        wheels.push(w);
        group.add(w);
      }
      addLights(group, 1.26, 4.1, 0.85, headlights);
    } else if (kind === 'truck') {
      halfW = 1.25;
      halfL = 3.2;
      halfH = 1.55;
      const cab = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 1.85, 2.1),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 })
      );
      cab.position.set(0, 1.38, -1.95);
      cab.castShadow = true;
      const cargo = new THREE.Mesh(
        new THREE.BoxGeometry(2.42, 2.15, 4.15),
        new THREE.MeshStandardMaterial({ map: this.assets.getArtBandTexture(), roughness: 0.65 })
      );
      cargo.position.set(0, 1.62, 1.15);
      cargo.castShadow = true;
      const slogan = TRUCK_SLOGANS[Math.floor(Math.random() * TRUCK_SLOGANS.length)];
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 0.68),
        new THREE.MeshBasicMaterial({
          map: this.assets.getSignTexture(slogan, '#14532d', '#fef08a', '#f43f5e'),
        })
      );
      sign.position.set(0, 2.15, 3.25);
      group.add(cab, cargo, sign);
      for (const [wx, wz] of [
        [-1.12, -2.0],
        [1.12, -2.0],
        [-1.12, 1.8],
        [1.12, 1.8],
      ]) {
        const w = makeWheel(wx, 0.44, wz, 1.2);
        wheels.push(w);
        group.add(w);
      }
      addLights(group, 1.2, 3.05, 0.8, headlights);
    } else if (kind === 'cng') {
      halfW = 0.78;
      halfL = 1.4;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 1.35, 2.4),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 })
      );
      body.position.y = 0.95;
      body.castShadow = true;
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(1.46, 0.16, 2.2),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })
      );
      roof.position.y = 1.68;
      group.add(body, roof);
      wheels.push(makeWheel(0, 0.28, -0.95, 0.75));
      wheels.push(makeWheel(-0.68, 0.28, 0.82, 0.75));
      wheels.push(makeWheel(0.68, 0.28, 0.82, 0.75));
      wheels.forEach((w) => group.add(w));
      addLights(group, 0.72, 1.22, 0.65, headlights);
    } else if (kind === 'rickshaw') {
      halfW = 0.68;
      halfL = 1.38;
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.22, 0.45, 1.9),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.65 })
      );
      base.position.set(0, 0.58, 0.2);
      const hood = new THREE.Mesh(
        new THREE.BoxGeometry(1.28, 0.92, 1.2),
        new THREE.MeshStandardMaterial({ map: this.assets.getArtBandTexture(), roughness: 0.65 })
      );
      hood.position.set(0, 1.22, 0.55);
      const rider = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.2, 0.4, 4, 6),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0 })
      );
      rider.position.set(0, 1.35, -0.6);
      group.add(base, hood, rider);
      wheels.push(makeWheel(0, 0.34, -0.95, 0.9));
      wheels.push(makeWheel(-0.62, 0.34, 0.8, 0.9));
      wheels.push(makeWheel(0.62, 0.34, 0.8, 0.9));
      wheels.forEach((w) => group.add(w));
    } else if (kind === 'bicycle') {
      halfW = 0.36;
      halfL = 0.95;
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.7, 1.55),
        new THREE.MeshStandardMaterial({ color: 0x3b82f6 })
      );
      frame.position.y = 0.65;
      const rider = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.2, 0.42, 4, 6),
        new THREE.MeshStandardMaterial({ color: 0xf97316 })
      );
      rider.position.y = 1.3;
      group.add(frame, rider);
      wheels.push(makeWheel(0, 0.32, -0.68, 0.88));
      wheels.push(makeWheel(0, 0.32, 0.68, 0.88));
      wheels.forEach((w) => group.add(w));
    } else if (kind === 'goat') {
      halfW = 0.45;
      halfL = 0.65;
      halfH = 0.55;
      const goatMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.95 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.85), goatMat);
      body.position.y = 0.52;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.34), goatMat);
      head.position.set(0, 0.82, -0.45);
      const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), wheelMat);
      hornL.position.set(-0.1, 1.04, -0.45);
      const hornR = hornL.clone();
      hornR.position.x = 0.1;
      group.add(body, head, hornL, hornR);
    } else if (kind === 'wedding_van') {
      halfW = 1.18;
      halfL = 2.65;
      halfH = 1.3;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.25, 1.55, 5.0),
        new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.45 })
      );
      body.position.y = 1.18;
      const garland = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.28, 5.06),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x713f12 })
      );
      garland.position.y = 1.85;
      const flower = new THREE.Mesh(
        new THREE.SphereGeometry(0.35, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xf43f5e })
      );
      flower.position.set(0, 2.25, 0);
      group.add(body, garland, flower);
      wheels.push(makeWheel(-1.05, 0.38, -1.65));
      wheels.push(makeWheel(1.05, 0.38, -1.65));
      wheels.push(makeWheel(-1.05, 0.38, 1.65));
      wheels.push(makeWheel(1.05, 0.38, 1.65));
      wheels.forEach((w) => group.add(w));
      addLights(group, 1.12, 2.5, 0.8, headlights);
    } else {
      // Sedan
      halfW = 0.98;
      halfL = 1.98;
      const color = colorHex ?? [0xe2e8f0, 0x3b82f6, 0x64748b, 0xf59e0b, 0x0ea5e9][Math.floor(Math.random() * 5)];
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 0.72, 3.85),
        new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.3 })
      );
      body.position.y = 0.68;
      body.castShadow = true;
      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.64, 0.56, 2.0),
        new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
      );
      cabin.position.set(0, 1.26, 0.12);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.4, 1.82), glassMat);
      glass.position.set(0, 1.25, 0.12);
      group.add(body, cabin, glass);
      wheels.push(makeWheel(-0.9, 0.33, -1.2));
      wheels.push(makeWheel(0.9, 0.33, -1.2));
      wheels.push(makeWheel(-0.9, 0.33, 1.2));
      wheels.push(makeWheel(0.9, 0.33, 1.2));
      wheels.forEach((w) => group.add(w));
      addLights(group, 0.95, 1.92, 0.68, headlights);
    }

    return { group, wheels, headlights, halfW, halfL, halfH };
  }
}
