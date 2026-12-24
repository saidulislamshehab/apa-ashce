import * as THREE from 'three';
import type { SettingsState, VehicleId } from '../../types/game';
import { AssetLoader } from '../engine/AssetLoader';
import { GRAPHICS_PRESETS } from '../engine/GraphicsConfig';
import { EnvironmentFactory } from '../entities/EnvironmentFactory';
import { VehicleFactory, type VehicleVisual } from '../entities/VehicleFactory';
import { ParticleSystem } from '../entities/ParticleSystem';
import { CinematicAudio } from './CinematicAudio';

export const INTRO_DURATION_SEC = 15.0;

export interface CutsceneFrameState {
  timeSec: number;
  progress: number; // 0..1
  sceneIndex: 1 | 2 | 3 | 4 | 5;
  fadeBlack: number; // 0..1
  letterbox: number; // 0..1 (1 = full cinematic bars, 0 = gameplay open)
  showLocationTitle: boolean;
  binocularOpacity: number; // 0..1
  binocularBlurPx: number; // 0..10
  binocularZoomText: string;
  subtitle: {
    speaker: 'apa' | 'player' | 'radio';
    textBn: string;
    textEn: string;
  } | null;
  shockFlash: number; // 0..1
  showMissionTitle: boolean;
  countdown: '3' | '2' | '1' | 'GO!' | null;
}

interface BirdActor {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  speed: number;
  phase: number;
}

interface CartoonCharacter {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  glasses?: THREE.Group;
  binoculars?: THREE.Group;
  exclaim?: THREE.Group;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(a: number, b: number, x: number): number {
  const t = clamp01((x - a) / Math.max(0.0001, b - a));
  return t * t * (3 - 2 * t);
}

function lerpVec3(out: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, t: number): void {
  out.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t);
}

/**
 * Real-time 3D 15-second cinematic introduction directed in 5 scenes:
 * 0-3s:  Scene 01 - Mysterious Return (foggy December border morning)
 * 3-6s:  Scene 02 - Apa Arrives (disguise, sunglasses slip, goat jumpscare)
 * 6-9s:  Scene 03 - The Player Notices (binoculars close-up -> binocular POV)
 * 9-12s: Scene 04 - The Escape Begins (door, funny horn, shocked reaction, launch dust)
 * 12-15s:Scene 05 - Transition to Gameplay (ignition, sweep behind player car, 3-2-1-GO!)
 */
export class IntroCutsceneEngine {
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private assets = new AssetLoader();
  private envFactory!: EnvironmentFactory;
  private vehicleFactory!: VehicleFactory;
  private particles!: ParticleSystem;
  private audio: CinematicAudio;

  private apa!: CartoonCharacter;
  private playerChar!: CartoonCharacter;
  private getawayCar!: VehicleVisual;
  private playerCar!: VehicleVisual;
  private goat!: THREE.Group;
  private birds: BirdActor[] = [];
  private bambooClusters: THREE.Group[] = [];

  private elapsed = 0;
  private lastTime = 0;
  private stateEmitTimer = 0;
  private rafId: number | null = null;
  private disposed = false;
  private finished = false;
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();

  constructor(
    private container: HTMLElement,
    private vehicleId: VehicleId,
    private settings: SettingsState,
    private onState: (state: CutsceneFrameState) => void,
    private onComplete: () => void
  ) {
    this.envFactory = new EnvironmentFactory(this.assets);
    this.vehicleFactory = new VehicleFactory(this.assets);
    this.audio = new CinematicAudio(settings);
  }

  init(): void {
    const preset = GRAPHICS_PRESETS[this.settings.graphics];

    // Preload road & signboard textures used by gameplay too
    this.assets.getRoadTexture(false);
    this.assets.getRoadTexture(true);
    this.assets.getArtBandTexture();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xc2d8df);
    this.scene.fog = new THREE.FogExp2(0xcbd9de, 0.0145 * preset.fogScale);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.25, Math.max(190, preset.drawDistance));

    this.renderer = new THREE.WebGLRenderer({
      antialias: preset.antialias,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatioCap));
    this.renderer.shadowMap.enabled = preset.shadows;
    if (preset.shadows) this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    // Warm December morning sunrise lighting + cool misty sky fill
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x3f6212, 1.08);
    const sun = new THREE.DirectionalLight(0xfde68a, 1.55);
    sun.position.set(28, 34, -22);
    if (preset.shadows) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
      const d = 38;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 120;
    }
    this.scene.add(hemi, sun);

    this.buildWorld(preset.envPropDensity);
    this.buildActors();
    this.particles = new ParticleSystem(this.scene, Math.min(180, preset.maxParticles), 0);

    window.addEventListener('resize', this.handleResize);
    this.audio.unlock();

    this.lastTime = performance.now();
    this.emitState();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private buildWorld(density: number): void {
    // Lush green Bangladeshi paddy field ground
    const field = new THREE.Mesh(
      new THREE.PlaneGeometry(320, 320),
      new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.96 })
    );
    field.rotation.x = -Math.PI / 2;
    field.position.y = -0.08;
    field.receiveShadow = true;
    this.scene.add(field);

    // Golden-green rice field patches for visual warmth
    const patchMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.95 });
    for (let i = 0; i < 8; i++) {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(24, 34), patchMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(i % 2 === 0 ? -24 : 24, -0.05, 16 - i * 18);
      this.scene.add(patch);
    }

    // Rural border highway running straight toward -Z
    const roadTex = this.assets.getRoadTexture(false).clone();
    roadTex.needsUpdate = true;
    roadTex.repeat.set(1, 14);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 220),
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.85 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.z = -55;
    road.receiveShadow = true;
    this.scene.add(road);

    // Fictional Border Checkpoint arch & guard booth at z = -22
    const arch = this.envFactory.createOverheadGantry(18, 'বাংলাদেশ সীমান্ত চেকপয়েন্ট', 0x16a34a);
    arch.position.set(0, 0, -22);
    this.scene.add(arch);

    const booth = new THREE.Group();
    const boothBody = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 2.8, 3.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 })
    );
    boothBody.position.y = 1.4;
    boothBody.castShadow = true;
    const boothRoof = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.32, 3.8),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 })
    );
    boothRoof.position.y = 2.95;
    const boothGlass = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.0, 3.28),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.7 })
    );
    boothGlass.position.y = 1.9;
    booth.add(boothBody, boothRoof, boothGlass);
    booth.position.set(-11.2, 0, -21.5);
    this.scene.add(booth);

    // Checkpoint striped gate pole (raised for authorized entry!)
    const gatePivot = new THREE.Group();
    const gatePole = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.18, 0.18),
      new THREE.MeshStandardMaterial({ color: 0xe11d48 })
    );
    gatePole.position.x = 3.6;
    const gateStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.2, 0.2),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    gateStripe.position.x = 2.2;
    const gateStripe2 = gateStripe.clone();
    gateStripe2.position.x = 5.0;
    gatePivot.add(gatePole, gateStripe, gateStripe2);
    gatePivot.position.set(-9.2, 1.45, -20.5);
    gatePivot.rotation.z = 0.72; // open
    this.scene.add(gatePivot);

    // Cozy roadside Tea Stall with warm bulb & Bengali signboard
    const teaStall = this.envFactory.createTeaStall();
    teaStall.position.set(12.2, 0, -14);
    teaStall.rotation.y = -Math.PI / 2;
    this.scene.add(teaStall);

    const welcomeBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 1.8),
      new THREE.MeshBasicMaterial({
        map: this.assets.getSignTexture('স্বাগতম — ডিসেম্বর কুয়াশা', '#14532d', '#fef08a', '#e11d48'),
        side: THREE.DoubleSide,
      })
    );
    welcomeBoard.position.set(11.4, 2.7, -3.5);
    welcomeBoard.rotation.y = -0.35;
    this.scene.add(welcomeBoard);

    // Bamboo groves & palm trees
    const groveCount = Math.max(8, Math.round(14 * density));
    for (let i = 0; i < groveCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = 14 - i * 8.5;
      const x = side * (13.5 + (i % 3) * 4.2);
      if (i % 3 === 0) {
        const palm = this.envFactory.createTree(true);
        palm.position.set(x, 0, z);
        this.scene.add(palm);
      } else {
        const cluster = this.createBambooCluster();
        cluster.position.set(x, 0, z);
        this.scene.add(cluster);
        this.bambooClusters.push(cluster);
      }
    }

    // Soft rising morning sun disc on the horizon
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef3c7, transparent: true, opacity: 0.72, fog: false })
    );
    sunDisc.position.set(22, 24, -145);
    this.scene.add(sunDisc);

    // Flock of animated morning birds
    const birdCount = Math.max(5, Math.round(9 * density));
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x1f2937, side: THREE.DoubleSide });
    for (let i = 0; i < birdCount; i++) {
      const group = new THREE.Group();
      const wingGeo = new THREE.PlaneGeometry(0.95, 0.34);
      const lw = new THREE.Mesh(wingGeo, birdMat);
      lw.position.x = -0.42;
      const rw = new THREE.Mesh(wingGeo, birdMat);
      rw.position.x = 0.42;
      group.add(lw, rw);
      const bx = -18 + (i % 5) * 8;
      const by = 9.5 + (i % 3) * 2.1;
      const bz = -28 - (i % 4) * 10;
      group.position.set(bx, by, bz);
      this.scene.add(group);
      this.birds.push({
        group,
        leftWing: lw,
        rightWing: rw,
        baseX: bx,
        baseY: by,
        baseZ: bz,
        speed: 3.6 + (i % 3) * 0.9,
        phase: i * 1.1,
      });
    }
  }

  private createBambooCluster(): THREE.Group {
    const g = new THREE.Group();
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.7 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const h = 7 + (i % 3) * 2.2;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, h, 6), stalkMat);
      stalk.position.set((i - 1.5) * 0.55, h / 2, (i % 2) * 0.45);
      stalk.rotation.z = (i - 1.5) * 0.05;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 5), leafMat);
      leaf.position.set(stalk.position.x, h - 0.2, stalk.position.z);
      g.add(stalk, leaf);
    }
    return g;
  }

  private createCartoonCharacter(style: 'apa' | 'player'): CartoonCharacter {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.75 });
    const outfitMat = new THREE.MeshStandardMaterial({
      color: style === 'apa' ? 0x15803d : 0x0284c7,
      roughness: 0.65,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: style === 'apa' ? 0xbe123c : 0xfacc15,
      roughness: 0.6,
    });

    // Legs
    const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.24);
    const leftLeg = new THREE.Group();
    leftLeg.position.set(-0.18, 0.72, 0);
    const llMesh = new THREE.Mesh(legGeo, new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    llMesh.position.y = -0.36;
    leftLeg.add(llMesh);

    const rightLeg = new THREE.Group();
    rightLeg.position.set(0.18, 0.72, 0);
    const rlMesh = new THREE.Mesh(legGeo, new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    rlMesh.position.y = -0.36;
    rightLeg.add(rlMesh);

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.85, 0.38), outfitMat);
    torso.position.y = 1.15;
    torso.castShadow = true;

    // Shawl wrap for Apa disguise
    if (style === 'apa') {
      const shawl = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.5), accentMat);
      shawl.position.set(0, 1.24, 0);
      shawl.castShadow = true;
      body.add(shawl);
    }

    // Arms
    const armGeo = new THREE.BoxGeometry(0.2, 0.65, 0.2);
    const leftArm = new THREE.Group();
    leftArm.position.set(-0.46, 1.48, 0);
    const laMesh = new THREE.Mesh(armGeo, style === 'apa' ? accentMat : outfitMat);
    laMesh.position.y = -0.28;
    leftArm.add(laMesh);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.46, 1.48, 0);
    const raMesh = new THREE.Mesh(armGeo, style === 'apa' ? accentMat : outfitMat);
    raMesh.position.y = -0.28;
    rightArm.add(raMesh);

    // Head
    const head = new THREE.Group();
    head.position.set(0, 1.82, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), skinMat);
    skull.castShadow = true;
    head.add(skull);

    // Hair / headscarf disguise
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshStandardMaterial({ color: style === 'apa' ? 0x0f172a : 0x1e293b })
    );
    hair.position.y = 0.04;
    head.add(hair);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), eyeMat);
    eyeL.position.set(-0.1, 0.02, 0.24);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.1;
    head.add(eyeL, eyeR);

    let glasses: THREE.Group | undefined;
    let binoculars: THREE.Group | undefined;
    let exclaim: THREE.Group | undefined;

    if (style === 'apa') {
      // Oversized comical sunglasses
      glasses = new THREE.Group();
      const lensMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.15, metalness: 0.85 });
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
      const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.06), lensMat);
      lensL.position.x = -0.12;
      const lensR = lensL.clone();
      lensR.position.x = 0.12;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.05), frameMat);
      bridge.position.y = 0.04;
      glasses.add(lensL, lensR, bridge);
      glasses.position.set(0, 0.03, 0.27);
      head.add(glasses);

      // Comedic red/gold "!" shock pop above head
      exclaim = new THREE.Group();
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.56, 0.14),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      bar.position.y = 0.35;
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      exclaim.add(bar, dot);
      exclaim.position.set(0, 0.62, 0);
      exclaim.visible = false;
      head.add(exclaim);
    } else {
      // 3D Binoculars attached to protagonist's hand/view
      binoculars = new THREE.Group();
      const tubeGeo = new THREE.CylinderGeometry(0.08, 0.095, 0.28, 10).rotateX(Math.PI / 2);
      const bMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.6 });
      const tL = new THREE.Mesh(tubeGeo, bMat);
      tL.position.x = -0.1;
      const tR = new THREE.Mesh(tubeGeo, bMat);
      tR.position.x = 0.1;
      const rimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const rL = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 12), rimMat);
      rL.position.set(-0.1, 0, -0.14);
      const rR = rL.clone();
      rR.position.x = 0.1;
      binoculars.add(tL, tR, rL, rR);
      binoculars.position.set(0, 1.38, 0.42);
      body.add(binoculars);
    }

    body.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);
    return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, glasses, binoculars, exclaim };
  }

  private buildActors(): void {
    // Apa near the border checkpoint
    this.apa = this.createCartoonCharacter('apa');
    this.apa.root.position.set(-2.6, 0, -21.0);
    this.scene.add(this.apa.root);

    // Waiting Getaway SUV facing -Z (down the highway!)
    this.getawayCar = this.vehicleFactory.createGetawayVehicle(false, false);
    this.getawayCar.group.position.set(-2.6, 0, -29.5);
    this.scene.add(this.getawayCar.group);

    // Protagonist standing beside their parked car farther back
    this.playerCar = this.vehicleFactory.createPlayerVehicle(this.vehicleId);
    this.playerCar.group.position.set(2.4, 0, 0);
    this.scene.add(this.playerCar.group);

    this.playerChar = this.createCartoonCharacter('player');
    this.playerChar.root.position.set(0.45, 0, -0.2);
    this.playerChar.root.rotation.y = Math.PI; // looking toward -Z (Apa!)
    this.scene.add(this.playerChar.root);

    // Comical roadside goat near checkpoint
    this.goat = new THREE.Group();
    const gMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f4, roughness: 0.92 });
    const gBody = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.9), gMat);
    gBody.position.y = 0.56;
    const gHead = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.36), gMat);
    gHead.position.set(0, 0.88, 0.5);
    const gHornL = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.24, 6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b })
    );
    gHornL.position.set(-0.1, 1.12, 0.48);
    const gHornR = gHornL.clone();
    gHornR.position.x = 0.1;
    this.goat.add(gBody, gHead, gHornL, gHornR);
    this.goat.position.set(-5.6, 0, -19.2);
    this.goat.rotation.y = Math.PI * 0.45;
    this.scene.add(this.goat);
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  skip(): void {
    if (this.finished) return;
    this.finished = true;
    this.onComplete();
  }

  private loop = (now: number): void => {
    if (this.disposed || this.finished) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.elapsed += dt;
    this.audio.syncTimeline(this.elapsed);

    if (this.elapsed >= INTRO_DURATION_SEC) {
      this.finished = true;
      this.emitState();
      this.onComplete();
      return;
    }

    this.animateWorld(this.elapsed, dt);
    this.animateCharactersAndCars(this.elapsed, dt);
    this.directCamera(this.elapsed);
    this.particles.update(dt, this.playerCar.group.position.z, 0);

    this.renderer.render(this.scene, this.camera);

    this.stateEmitTimer += dt;
    if (this.stateEmitTimer >= 0.04) {
      this.stateEmitTimer = 0;
      this.emitState();
    }
  };

  private animateWorld(t: number, dt: number): void {
    // Gentle morning breeze on bamboo
    for (let i = 0; i < this.bambooClusters.length; i++) {
      this.bambooClusters[i].rotation.z = Math.sin(t * 1.4 + i) * 0.035;
    }

    // Birds flapping across the foggy morning sky
    for (const b of this.birds) {
      b.group.position.x = b.baseX + Math.sin(t * 0.25 + b.phase) * 6 + t * b.speed * 0.4;
      b.group.position.y = b.baseY + Math.sin(t * 1.6 + b.phase) * 0.55;
      b.group.position.z = b.baseZ - t * 0.6;
      const flap = Math.sin(t * 9.5 + b.phase) * 0.55;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Goat animation: hops and perks up when bleating at 4.35s!
    const goatJump = t >= 4.25 && t <= 4.85 ? Math.sin(((t - 4.25) / 0.6) * Math.PI) * 0.55 : 0;
    this.goat.position.y = goatJump;
    this.goat.rotation.y = Math.PI * 0.45 + (t > 4.2 && t < 5.2 ? Math.sin(t * 12) * 0.16 : 0);
    void dt;
  }

  private animateCharactersAndCars(t: number, dt: number): void {
    // ---- APA ANIMATION ----
    if (t < 3.0) {
      this.apa.root.visible = true;
      this.apa.root.position.set(-2.6, 0, -21.0);
      this.apa.root.rotation.y = 0;
      this.apa.head.rotation.y = Math.sin(t * 1.5) * 0.15;
    } else if (t < 6.0) {
      // Scene 02: nervous look L/R -> sunglasses slip -> goat jumpscare -> pretend calm & walk to SUV
      const st = t - 3.0;
      if (st < 1.2) {
        // Nervous left/right glance
        this.apa.head.rotation.y = Math.sin(st * 5.2) * 0.58;
        this.apa.root.position.set(-2.6, 0, -21.0 - st * 0.35);
      } else if (st < 1.95) {
        // Goat jumpscare jump!
        const j = (st - 1.2) / 0.75;
        this.apa.root.position.y = Math.sin(j * Math.PI) * 0.85;
        this.apa.leftArm.rotation.x = -2.4 * Math.sin(j * Math.PI);
        this.apa.rightArm.rotation.x = -2.4 * Math.sin(j * Math.PI);
        if (this.apa.exclaim) this.apa.exclaim.visible = true;
      } else {
        // Pretend nothing happened, brisk walk toward waiting SUV
        if (this.apa.exclaim) this.apa.exclaim.visible = false;
        this.apa.root.position.y = 0;
        const wk = (st - 1.95) / 1.05;
        this.apa.root.position.z = THREE.MathUtils.lerp(-21.4, -27.2, clamp01(wk));
        this.apa.root.rotation.y = Math.PI;
        this.apa.leftLeg.rotation.x = Math.sin(t * 14) * 0.5;
        this.apa.rightLeg.rotation.x = -Math.sin(t * 14) * 0.5;
        this.apa.leftArm.rotation.x = -Math.sin(t * 14) * 0.4;
        this.apa.rightArm.rotation.x = Math.sin(t * 14) * 0.4;
      }

      // Comical sunglasses slip down nose at 3.85s and snap back at 5.2s
      if (this.apa.glasses) {
        const slip = smoothstep(3.85, 4.25, t) * (1 - smoothstep(5.05, 5.4, t));
        this.apa.glasses.position.y = 0.03 - slip * 0.14;
        this.apa.glasses.rotation.x = slip * 0.35;
      }
    } else if (t < 9.05) {
      // Scene 03: Apa standing right next to her SUV looking around
      this.apa.root.visible = true;
      this.apa.root.position.set(-1.35, 0, -28.6);
      this.apa.root.rotation.y = 0; // facing protagonist/binoculars
      this.apa.leftLeg.rotation.x = 0;
      this.apa.rightLeg.rotation.x = 0;
      this.apa.leftArm.rotation.x = Math.sin(t * 2.5) * 0.08;
      this.apa.rightArm.rotation.x = -Math.sin(t * 2.5) * 0.08;
      this.apa.head.rotation.y = Math.sin(t * 2.4) * 0.32;
      if (this.apa.exclaim) this.apa.exclaim.visible = t > 8.6;
    } else {
      // Scene 04–05: Apa hops into getaway SUV!
      if (t < 10.6) {
        this.apa.root.visible = t < 9.35;
        if (this.apa.exclaim) this.apa.exclaim.visible = t > 10.1;
      } else {
        this.apa.root.visible = false;
      }
    }

    // ---- GETAWAY SUV ANIMATION ----
    if (t < 9.4) {
      // Idling softly
      this.getawayCar.group.position.set(-2.6, Math.sin(t * 28) * 0.015, -29.5);
    } else if (t < 10.55) {
      // Engine rev & slight shake before launch
      this.getawayCar.group.position.set(
        -2.6 + (Math.random() - 0.5) * 0.05,
        Math.sin(t * 55) * 0.035,
        -29.5
      );
    } else {
      // Rapid acceleration down the highway kicking up a dust cloud!
      const lt = t - 10.55;
      const z = -29.5 - (lt * 8.5 + lt * lt * 4.2);
      this.getawayCar.group.position.set(-2.6, Math.sin(t * 40) * 0.02, z);
      for (const w of this.getawayCar.wheels) w.rotation.x -= dt * (12 + lt * 4);
      if (Math.random() < 0.85) {
        this.particles.emit(
          -2.6 + (Math.random() - 0.5) * 1.9,
          0.25,
          z + 2.6,
          (Math.random() - 0.5) * 3.5,
          1.2 + Math.random() * 1.8,
          4.0 + Math.random() * 3.0,
          0xd6d3d1,
          0.55 + Math.random() * 0.45,
          0.75
        );
      }
    }

    // ---- PROTAGONIST & BINOCULARS ----
    if (t < 11.15) {
      this.playerChar.root.visible = true;
      this.playerChar.root.position.set(0.45, 0, -0.2);
      const raise = smoothstep(6.55, 7.15, t) * (1 - smoothstep(10.65, 11.05, t));
      if (this.playerChar.binoculars) {
        this.playerChar.binoculars.position.set(0, 1.32 + raise * 0.46, 0.34 + raise * 0.04);
      }
      this.playerChar.leftArm.rotation.x = -raise * 1.35;
      this.playerChar.rightArm.rotation.x = -raise * 1.35;
    } else if (t < 11.65) {
      // Quickly hop into player's vehicle
      const k = smoothstep(11.15, 11.65, t);
      this.playerChar.root.position.x = THREE.MathUtils.lerp(0.45, 1.9, k);
      this.playerChar.root.position.y = Math.sin(k * Math.PI) * 0.4;
      this.playerChar.root.visible = k < 0.92;
    } else {
      this.playerChar.root.visible = false;
    }

    // ---- PLAYER VEHICLE (Scene 05 ignition, wheel spin, launch!) ----
    if (t < 12.1) {
      this.playerCar.group.position.set(2.4, 0, 0);
      if (this.playerCar.nitroFlame) this.playerCar.nitroFlame.visible = false;
    } else if (t < 14.35) {
      // Engine start vibration & revving dust
      const vib = 0.04 + Math.sin(t * 70) * 0.025;
      this.playerCar.group.position.set(
        2.4 + (Math.random() - 0.5) * 0.05,
        Math.abs(Math.sin(t * 60)) * vib,
        0
      );
      for (const w of this.playerCar.wheels) w.rotation.x -= dt * 6;
      if (Math.random() < 0.55) {
        this.particles.emit(
          2.4 + (Math.random() - 0.5) * 1.2,
          0.25,
          2.2,
          (Math.random() - 0.5) * 1.6,
          0.9,
          2.5,
          0xe5e7eb,
          0.35,
          0.45
        );
      }
    } else {
      // Launch forward smoothly into gameplay lane!
      const k = smoothstep(14.35, 15.0, t);
      const px = THREE.MathUtils.lerp(2.4, -2.8, k);
      const pz = -k * 12;
      this.playerCar.group.position.set(px, 0, pz);
      for (const w of this.playerCar.wheels) w.rotation.x -= dt * 22;
      if (this.playerCar.nitroFlame) this.playerCar.nitroFlame.visible = true;
    }
  }

  private directCamera(t: number): void {
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const la = new THREE.Vector3();
    const lb = new THREE.Vector3();

    if (t < 3.0) {
      // Scene 01: Wide sweeping drone/crane shot over border paddy fields & tea stall
      const k = smoothstep(0, 3.0, t);
      a.set(22, 13.5, 12);
      b.set(8.5, 6.2, -9.5);
      la.set(-2, 2.2, -26);
      lb.set(-2.5, 2.0, -23);
      lerpVec3(this.camPos, a, b, k);
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = THREE.MathUtils.lerp(56, 46, k);
    } else if (t < 6.0) {
      // Scene 02: Medium-close shot of Apa arriving, sunglasses slipping & goat jumping!
      const k = smoothstep(3.0, 6.0, t);
      const shake = t >= 4.25 && t <= 4.75 ? Math.sin(t * 55) * 0.14 : 0;
      a.set(1.8, 2.4, -15.6);
      b.set(0.6, 2.2, -22.4);
      la.set(-3.1, 1.65, -21.2);
      lb.set(-2.7, 1.55, -26.8);
      lerpVec3(this.camPos, a, b, k);
      this.camPos.x += shake;
      this.camPos.y += shake * 0.6;
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = 44;
    } else if (t < 7.25) {
      // Scene 03a: Protagonist notices something & raises binoculars (close-up!)
      const k = smoothstep(6.0, 7.25, t);
      a.set(-1.5, 2.1, -3.4);
      b.set(0.1, 1.9, -1.65);
      la.set(0.55, 1.6, -0.2);
      lb.set(0.45, 1.78, -0.2);
      lerpVec3(this.camPos, a, b, k);
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = THREE.MathUtils.lerp(46, 36, k);
    } else if (t < 9.0) {
      // Scene 03b: First-person Binocular POV zoomed straight onto Apa!
      const k = smoothstep(7.25, 9.0, t);
      this.camPos.set(0.45, 1.85, -1.2);
      this.camLook.set(-1.55 + Math.sin(t * 1.4) * 0.15, 1.55, -28.6);
      this.camera.fov = THREE.MathUtils.lerp(24, 15.5, k);
    } else if (t < 11.1) {
      // Scene 04: Close-up on getaway SUV -> shocked zoom -> dust cloud launch!
      const k = smoothstep(9.0, 11.1, t);
      const shockShake = t >= 10.2 && t <= 10.9 ? Math.sin(t * 62) * 0.2 : 0;
      a.set(2.4, 2.6, -24.0);
      b.set(3.8, 3.4, -22.5);
      la.set(-2.6, 1.4, -29.5);
      lb.set(-2.6, 1.35, this.getawayCar.group.position.z - 2.5);
      lerpVec3(this.camPos, a, b, k);
      this.camPos.x += shockShake;
      this.camPos.y += shockShake * 0.5;
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = t > 10.2 ? 50 : 42;
    } else if (t < 12.1) {
      // Quick over-the-shoulder cut as protagonist gets in car
      const k = smoothstep(11.1, 12.1, t);
      this.camPos.set(-1.2 + k * 0.5, 2.35, 3.4);
      this.camLook.set(2.0, 1.25, -4.0);
      this.camera.fov = 50;
    } else {
      // Scene 05: Low engine ignition close-up -> sweep into exact gameplay chase camera!
      const k = smoothstep(12.25, 14.95, t);
      const px = this.playerCar.group.position.x;
      const pz = this.playerCar.group.position.z;
      a.set(px + 3.8, 1.65, pz + 3.4);
      b.set(px * 0.72, 7.4, pz + 12.8);
      la.set(px, 0.9, pz - 1.5);
      lb.set(px * 0.45, 1.4, pz - 18);
      lerpVec3(this.camPos, a, b, k);
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = THREE.MathUtils.lerp(42, 62, k);
    }

    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.camera.updateProjectionMatrix();
  }

  private emitState(): void {
    const t = this.elapsed;
    let sceneIndex: 1 | 2 | 3 | 4 | 5 = 1;
    if (t >= 12.0) sceneIndex = 5;
    else if (t >= 9.0) sceneIndex = 4;
    else if (t >= 6.0) sceneIndex = 3;
    else if (t >= 3.0) sceneIndex = 2;

    const fadeBlack = t < 0.85 ? 1 - smoothstep(0, 0.85, t) : 0;
    const letterbox = t > 14.25 ? 1 - smoothstep(14.25, 14.98, t) : 1;

    const showLocationTitle = t >= 0.45 && t <= 2.95;

    // Binocular POV overlay active 7.2–9.0s with progressive focus sharpen!
    const binoIn = smoothstep(7.15, 7.45, t);
    const binoOut = 1 - smoothstep(8.85, 9.05, t);
    const binocularOpacity = t >= 7.1 && t <= 9.08 ? binoIn * binoOut : 0;
    const focusT = smoothstep(7.3, 8.25, t);
    const binocularBlurPx = binocularOpacity > 0 ? (1 - focusT) * 7.5 : 0;
    const binocularZoomText = focusT < 0.95 ? `ZOOM ${(2.4 + focusT * 5.6).toFixed(1)}x • FOCUSING...` : 'ZOOM 8.0x • LOCKED';

    let subtitle: CutsceneFrameState['subtitle'] = null;
    if (t >= 3.45 && t <= 5.85) {
      subtitle = {
        speaker: 'apa',
        textBn: '“কেউ দেখছে না তো?”',
        textEn: '“Nobody is watching, right?”',
      };
    } else if (t >= 7.75 && t <= 9.05) {
      subtitle = {
        speaker: 'player',
        textBn: '“আরে! আপা নাকি?!”',
        textEn: '“Whoa! Is that Apa?!”',
      };
    } else if (t >= 10.1 && t <= 11.95) {
      subtitle = {
        speaker: 'apa',
        textBn: '“ড্রাইভার, গাড়ি চালাও!”',
        textEn: '“Driver, floor it!!”',
      };
    }

    const shockFlash = t >= 10.2 && t <= 10.55 ? (1 - (t - 10.2) / 0.35) * 0.75 : 0;
    const showMissionTitle = t >= 12.15 && t <= 14.98;

    let countdown: CutsceneFrameState['countdown'] = null;
    if (t >= 14.5) countdown = 'GO!';
    else if (t >= 13.95) countdown = '1';
    else if (t >= 13.35) countdown = '2';
    else if (t >= 12.75) countdown = '3';

    this.onState({
      timeSec: t,
      progress: clamp01(t / INTRO_DURATION_SEC),
      sceneIndex,
      fadeBlack,
      letterbox,
      showLocationTitle,
      binocularOpacity,
      binocularBlurPx,
      binocularZoomText,
      subtitle,
      shockFlash,
      showMissionTitle,
      countdown,
    });
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.audio.dispose();
    this.particles?.dispose();
    this.assets.dispose();
    this.renderer?.dispose();
  }
}
