import * as THREE from 'three';
import type { SettingsState, VehicleId } from '../../types/game';
import { AssetLoader } from '../engine/AssetLoader';
import { RenderBudget, visualPreset } from '../engine/GraphicsConfig';
import { EnvironmentFactory } from '../entities/EnvironmentFactory';
import { VehicleFactory, type VehicleVisual } from '../entities/VehicleFactory';
import { ParticleSystem } from '../entities/ParticleSystem';
import { createApa3DCharacter, type Apa3DRig } from '../entities/Apa3DFactory';
import { createMama3DCharacter, type Mama3DRig } from '../entities/Mama3DFactory';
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
  countdown: '৩' | '২' | '১' | 'শুরু!' | null;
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

  private apa!: Apa3DRig;
  private playerChar!: Mama3DRig;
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
  private tmpHandVec = new THREE.Vector3();
  private tmpHandEuler = new THREE.Euler(0, 0, 0, 'XYZ');

  constructor(
    private container: HTMLElement,
    private vehicleId: VehicleId,
    private settings: SettingsState,
    private onState: (state: CutsceneFrameState) => void,
    private onComplete: () => void,
    private onFailure: (error: unknown) => void
  ) {
    this.envFactory = new EnvironmentFactory(this.assets);
    this.vehicleFactory = new VehicleFactory(this.assets);
    this.audio = new CinematicAudio(settings);
  }

  init(): void {
    const preset = visualPreset(this.settings.graphics);
    this.budget = new RenderBudget(preset.pixelRatioCap, this.settings.resolution);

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
    this.handleResize();
    this.renderer.shadowMap.enabled = preset.shadows && this.settings.shadows;
    if (preset.shadows) this.renderer.shadowMap.type = THREE.PCFShadowMap;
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
    window.addEventListener('orientationchange', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    this.audio.unlock();
    window.addEventListener('touchend', this.unlockAudio);
    window.addEventListener('keydown', this.unlockAudio);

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

  private buildActors(): void {
    // Stylized low-poly 3D Apa (cream floral saree, purple borders, glasses, walking stick)
    this.apa = createApa3DCharacter();
    this.apa.root.position.set(-2.6, 0, -21.0);
    this.apa.root.scale.setScalar(1.08);
    this.scene.add(this.apa.root);

    // Waiting Getaway SUV facing -Z (down the highway!)
    this.getawayCar = this.vehicleFactory.createGetawayVehicle(false, false);
    this.getawayCar.group.position.set(-2.6, 0, -29.5);
    this.scene.add(this.getawayCar.group);

    // Protagonist ("Mama") standing casually beside his parked car farther back
    this.playerCar = this.vehicleFactory.createPlayerVehicle(this.vehicleId);
    this.playerCar.group.position.set(2.4, 0, 0);
    this.scene.add(this.playerCar.group);

    this.playerChar = createMama3DCharacter();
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

  private unlockAudio = () => this.audio.unlock();
  private budget!: RenderBudget;
  private handleResize = (): void => {
    if (!this.renderer || !this.camera) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.zoom = Math.min(1, this.camera.aspect / 1.25);
    this.camera.updateProjectionMatrix();
    this.renderer.setDrawingBufferSize(w,h,this.budget.ratio(w,h));
  };

  skip(): void {
    if (this.finished) return;
    this.finished = true;
    this.onComplete();
  }

  private loop = (now: number): void => {
    try { this.drawFrame(now) } catch (error) { this.onFailure(error) }
  };

  private drawFrame(now: number): void {
    if (this.disposed || this.finished) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (this.budget.sample(rawDt)) this.handleResize();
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
    // ---- APA 3D ANIMATION (Walking stick waddle, nervous glances, eyebrow reactions!) ----
    // Default eyebrow & pupil state each frame
    this.apa.leftBrow.position.y = 0.15;
    this.apa.rightBrow.position.y = 0.15;
    this.apa.body.rotation.z = 0;
    this.apa.walkingStick.rotation.x = 0;
    this.apa.leftPupil.position.x = -0.12;
    this.apa.rightPupil.position.x = 0.12;

    if (t < 3.0) {
      // Scene 01: Subtle grumpy breathing idle & nervous glance behind the getaway car
      this.apa.root.visible = true;
      this.apa.root.position.set(-2.6, 0, -21.0);
      this.apa.root.rotation.y = 0;
      this.apa.body.scale.set(1, 1 + Math.sin(t * 2.8) * 0.02, 1);
      this.apa.head.rotation.y = Math.sin(t * 1.9) * 0.28;
      this.apa.leftPupil.position.x = -0.12 + Math.sin(t * 3.1) * 0.035;
      this.apa.rightPupil.position.x = 0.12 + Math.sin(t * 3.1) * 0.035;
      // Gentle impatient walking stick tap!
      this.apa.walkingStick.rotation.x = Math.max(0, Math.sin(t * 4.5)) * 0.14;
      this.apa.exclaim.visible = false;
    } else if (t < 6.0) {
      // Scene 02: nervous look L/R -> glasses slip -> goat jumpscare -> waddle with stick to SUV
      const st = t - 3.0;
      if (st < 1.2) {
        this.apa.head.rotation.y = Math.sin(st * 5.2) * 0.52;
        this.apa.leftPupil.position.x = -0.12 + Math.sin(st * 5.2) * 0.04;
        this.apa.rightPupil.position.x = 0.12 + Math.sin(st * 5.2) * 0.04;
        this.apa.root.position.set(-2.6, Math.abs(Math.sin(st * 8)) * 0.04, -21.0 - st * 0.35);
        this.apa.body.rotation.z = Math.sin(st * 8) * 0.045;
        this.apa.rightArm.rotation.x = Math.sin(st * 8) * 0.22;
        this.apa.walkingStick.rotation.x = -Math.sin(st * 8) * 0.26;
      } else if (st < 1.95) {
        // Goat jumpscare hop + sky-high eyebrows + raised walking stick!
        const j = (st - 1.2) / 0.75;
        const arc = Math.sin(j * Math.PI);
        this.apa.root.position.y = arc * 0.72;
        this.apa.leftArm.rotation.x = -1.6 * arc;
        this.apa.rightArm.rotation.x = -1.4 * arc;
        this.apa.walkingStick.rotation.x = -0.5 * arc;
        this.apa.leftBrow.position.y = 0.15 + arc * 0.09;
        this.apa.rightBrow.position.y = 0.15 + arc * 0.09;
        this.apa.exclaim.visible = true;
      } else {
        // Humorous waddling walk with walking stick toward the waiting black SUV!
        this.apa.exclaim.visible = false;
        const wk = (st - 1.95) / 1.05;
        const step = Math.sin(t * 13);
        this.apa.root.position.z = THREE.MathUtils.lerp(-21.4, -27.2, clamp01(wk));
        this.apa.root.position.y = Math.abs(step) * 0.08;
        this.apa.root.rotation.y = Math.PI;
        this.apa.body.rotation.z = step * 0.09; // classic plump cartoon waddle!
        this.apa.leftLeg.rotation.x = step * 0.48;
        this.apa.rightLeg.rotation.x = -step * 0.48;
        this.apa.leftArm.rotation.x = -step * 0.35;
        this.apa.rightArm.rotation.x = step * 0.36;
        // Stick plants forward & swings naturally in rhythm with stride
        this.apa.walkingStick.rotation.x = -step * 0.32;
      }

      // Comical glasses slip down nose at 3.85s and snap back at 5.2s
      const slip = smoothstep(3.85, 4.25, t) * (1 - smoothstep(5.05, 5.4, t));
      this.apa.glasses.position.y = 0.055 - slip * 0.12;
      this.apa.glasses.rotation.x = slip * 0.32;
    } else if (t < 9.05) {
      // Shot 03: Apa fully visible BESIDE her black SUV (never obstructed by vehicle!)
      this.apa.root.visible = true;
      this.apa.root.position.set(-0.55, 0, -27.2);
      this.apa.root.rotation.y = 0; // facing protagonist/binoculars
      this.apa.leftLeg.rotation.x = 0;
      this.apa.rightLeg.rotation.x = 0;
      this.apa.leftArm.rotation.x = Math.sin(t * 2.5) * 0.08;
      this.apa.rightArm.rotation.x = -Math.sin(t * 2.5) * 0.12;
      this.apa.walkingStick.rotation.x = Math.max(0, Math.sin(t * 3.8)) * 0.16;
      this.apa.head.rotation.y = Math.sin(t * 2.8) * 0.36;
      this.apa.leftPupil.position.x = -0.12 + Math.sin(t * 2.8) * 0.04;
      this.apa.rightPupil.position.x = 0.12 + Math.sin(t * 2.8) * 0.04;
      const shocked = t > 8.45;
      this.apa.exclaim.visible = shocked;
      if (shocked) {
        this.apa.leftBrow.position.y = 0.24;
        this.apa.rightBrow.position.y = 0.24;
      }
    } else {
      // Shot 04–05: Quickly waddle/hop into getaway SUV!
      if (t < 9.65) {
        const k = smoothstep(9.05, 9.65, t);
        this.apa.root.visible = k < 0.9;
        this.apa.root.position.x = THREE.MathUtils.lerp(-0.55, -2.55, k);
        this.apa.root.position.y = Math.sin(k * Math.PI) * 0.38;
        this.apa.exclaim.visible = true;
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

    // ---- MAMA 5-SHOT CHOREOGRAPHY ----
    // Shot 01 (0-3.2s): Leaning casually against parked car, brief lighter spark at cig
    // Shot 02 (3.2-5.8s): Spots suspicious vehicle, tilts head curiously, shoulder cam
    // Shot 03 (5.8-9.0s): Raises binoculars to eyes -> first-person blur-to-sharp POV on Apa
    // Shot 04 (9.0-11.8s): Close-up shocked reaction ("আরে মামা! এইটা তো আপা!"), lowers bino, puts out cig
    // Shot 05 (11.8-15.0s): Enters car, starts engine, sweep to chase cam, 3-2-1-GO!
    const lightingCig = t >= 0.85 && t <= 1.85;
    const cigLit = t >= 1.15 && t < 11.15;
    this.playerChar.cigarette.visible = t < 11.15;
    this.playerChar.lighterSpark.visible = lightingCig;
    if (lightingCig) {
      const f = 0.7 + Math.sin(t * 48) * 0.3;
      this.playerChar.lighterSpark.scale.setScalar(f);
    }

    for (let i = 0; i < this.playerChar.smokePuffs.length; i++) {
      const puff = this.playerChar.smokePuffs[i];
      puff.visible = cigLit;
      if (cigLit) {
        const cycle = (t * 0.85 + i * 0.33) % 1;
        puff.position.set(
          0.14 + Math.sin(t * 2.5 + i) * 0.04 + cycle * 0.08,
          -0.1 + cycle * 0.42,
          0.48 + cycle * 0.12
        );
        const s = 0.65 + cycle * 1.15;
        puff.scale.setScalar(s);
        (puff.material as THREE.MeshBasicMaterial).opacity = (1 - cycle) * 0.42;
      }
    }

    // Reset dynamic pose defaults each frame
    this.playerChar.leftBrow.position.y = 0.14;
    this.playerChar.rightBrow.position.y = 0.14;
    this.playerChar.head.rotation.set(0, 0, 0);
    this.playerChar.body.rotation.set(0, 0, 0);
    this.playerChar.leftArm.rotation.set(0, 0, 0);
    this.playerChar.rightArm.rotation.set(0, 0, 0);
    this.playerChar.sunglasses.position.set(0, 0.065, 0.3);
    this.playerChar.sunglasses.rotation.set(0, 0, 0);
    this.playerChar.exclaim.visible = false;
    this.playerChar.binoculars.visible = false;

    if (t < 11.75) {
      this.playerChar.root.visible = true;
      // Stand casually leaning toward parked car (x=2.4, left edge ~1.38)
      // Note: root.rotation.y = Math.PI maps local -X -> world +X (toward the car!)
      const leanAmount = t < 3.4 ? 1 : 1 - smoothstep(3.4, 4.1, t);
      this.playerChar.root.position.set(
        THREE.MathUtils.lerp(0.65, 0.88, leanAmount),
        0,
        -0.2
      );
      this.playerChar.root.rotation.y = Math.PI;
      this.playerChar.body.rotation.z = 0.08 * leanAmount; // relaxed lean toward parked car!
      this.playerChar.body.scale.set(1, 1 + Math.sin(t * 2.4) * 0.015, 1);

      const applyBinocularGrip = (amt: number) => {
        const rx = -2.22 * amt;
        const rz = 0.52 * amt;
        this.playerChar.leftArm.rotation.x = rx;
        this.playerChar.leftArm.rotation.z = rz;
        this.playerChar.rightArm.rotation.x = rx;
        this.playerChar.rightArm.rotation.z = -rz;
        // Exact right-hand position in body-local space keeps binoculars glued to both hands
        this.tmpHandEuler.set(rx, 0, -rz, 'XYZ');
        this.tmpHandVec.set(0.09, -0.58, 0.07).applyEuler(this.tmpHandEuler);
        this.playerChar.binoculars.visible = amt > 0.12;
        this.playerChar.binoculars.position.set(0, 1.5 + this.tmpHandVec.y + 0.03, this.tmpHandVec.z + 0.05);
      };

      if (t < 3.2) {
        // Shot 01: Raise right hand up to cigarette tip to light it (0.85-1.85s)
        const lightRaise = smoothstep(0.6, 1.0, t) * (1 - smoothstep(1.75, 2.25, t));
        this.playerChar.rightArm.rotation.x = -lightRaise * 1.98;
        this.playerChar.rightArm.rotation.z = -lightRaise * 0.42;
        this.playerChar.leftArm.rotation.z = -0.06 * leanAmount; // arm relaxed beside car
        this.playerChar.head.rotation.y = Math.sin(t * 1.4) * 0.14;
      } else if (t < 5.8) {
        // Shot 02: Spots suspicious vehicle -> tilts head curiously!
        const curious = smoothstep(3.2, 4.0, t);
        this.playerChar.head.rotation.z = curious * 0.14;
        this.playerChar.head.rotation.y = curious * -0.12;
        this.playerChar.leftBrow.position.y = 0.14 + curious * 0.04;
        this.playerChar.rightBrow.position.y = 0.14 + curious * 0.015;
      } else if (t < 9.0) {
        // Shot 03: Raise BOTH arms & binoculars right to EYE height, gripped snugly by hands!
        const raise = smoothstep(5.8, 6.45, t);
        applyBinocularGrip(raise);
      } else if (t < 11.75) {
        // Shot 04: Recognition close-up! Smoothly lower binoculars, BIG surprised reaction, put out cig!
        const lower = 1 - smoothstep(9.0, 9.55, t);
        applyBinocularGrip(lower);

        // Exaggerated surprise eyebrows + exclamation pop!
        const shock = smoothstep(9.0, 9.25, t) * (1 - smoothstep(10.8, 11.2, t));
        this.playerChar.leftBrow.position.y = 0.14 + shock * 0.09;
        this.playerChar.rightBrow.position.y = 0.14 + shock * 0.09;
        this.playerChar.exclaim.visible = shock > 0.2;

        // Slight comical recoil jerk
        if (t >= 9.05 && t < 9.55) {
          this.playerChar.head.rotation.x = -Math.sin(((t - 9.05) / 0.5) * Math.PI) * 0.18;
        }

        // Extinguish cigarette gesture (10.65-11.2s)
        if (t >= 10.65 && t < 11.2) {
          const flick = Math.sin(((t - 10.65) / 0.55) * Math.PI);
          this.playerChar.rightArm.rotation.x = -1.92 * flick;
          this.playerChar.rightArm.rotation.z = -0.38 * flick;
        }
      }
    } else if (t < 12.35) {
      // Shot 05a: Quickly hop into player's vehicle
      const k = smoothstep(11.75, 12.35, t);
      this.playerChar.root.position.x = THREE.MathUtils.lerp(0.65, 1.95, k);
      this.playerChar.root.position.y = Math.sin(k * Math.PI) * 0.4;
      this.playerChar.root.visible = k < 0.9;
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

    if (t < 3.2) {
      // Shot 01: Cinematic medium shot of Mama leaning casually against parked vehicle & lighting cigarette
      const k = smoothstep(0, 3.2, t);
      a.set(-0.55, 1.55, -4.7);
      b.set(0.2, 1.62, -3.75);
      la.set(0.95, 1.18, -0.2);
      lb.set(0.9, 1.28, -0.2);
      lerpVec3(this.camPos, a, b, k);
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = THREE.MathUtils.lerp(48, 42, k);
    } else if (t < 5.8) {
      // Shot 02: Smoothly sweep behind Mama's shoulder toward the suspicious border checkpoint vehicle
      const k = smoothstep(3.2, 5.8, t);
      a.set(1.4, 2.05, 1.95);
      b.set(0.95, 1.96, 1.05);
      la.set(-0.85, 1.5, -24.0);
      lb.set(-0.65, 1.55, -27.2);
      lerpVec3(this.camPos, a, b, k);
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = THREE.MathUtils.lerp(46, 36, k);
    } else if (t < 6.55) {
      // Shot 03a: Mama raises binoculars cleanly to eye level from over-the-shoulder angle
      const k = smoothstep(5.8, 6.55, t);
      a.set(0.95, 1.96, 1.05);
      b.set(0.68, 1.92, 0.55);
      la.set(-0.65, 1.55, -27.2);
      lb.set(-0.55, 1.55, -27.2);
      lerpVec3(this.camPos, a, b, k);
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = THREE.MathUtils.lerp(36, 26, k);
    } else if (t < 9.0) {
      // Shot 03b: First-person Binocular POV focused cleanly on Apa BESIDE the black SUV!
      const k = smoothstep(6.55, 9.0, t);
      this.camPos.set(0.65, 1.86, -1.2);
      this.camLook.set(-0.55 + Math.sin(t * 1.3) * 0.08, 1.25, -27.2);
      this.camera.fov = THREE.MathUtils.lerp(22, 13.5, k);
    } else if (t < 11.75) {
      // Shot 04: Close-up recognition shot of Mama reacting! ("আরে মামা! এইটা তো আপা!")
      const k = smoothstep(9.0, 11.75, t);
      const shockShake = t >= 9.05 && t <= 9.55 ? Math.sin(t * 58) * 0.09 : 0;
      a.set(0.2, 1.62, -2.55);
      b.set(0.68, 1.68, -2.85);
      la.set(0.65, 1.48, -0.2);
      lb.set(0.65, 1.42, -0.2);
      lerpVec3(this.camPos, a, b, k);
      this.camPos.x += shockShake;
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = THREE.MathUtils.lerp(40, 44, k);
    } else {
      // Shot 05: Enters car, engine ignition, smooth sweep into third-person chase camera!
      const k = smoothstep(12.25, 14.95, t);
      const px = this.playerCar.group.position.x;
      const pz = this.playerCar.group.position.z;
      a.set(px + 3.6, 1.85, pz + 3.6);
      b.set(px * 0.72, 7.4, pz + 12.8);
      la.set(px, 0.9, pz - 1.5);
      lb.set(px * 0.45, 1.4, pz - 18);
      lerpVec3(this.camPos, a, b, k);
      lerpVec3(this.camLook, la, lb, k);
      this.camera.fov = THREE.MathUtils.lerp(44, 62, k);
    }

    // Widen vertical FOV slightly in portrait so subjects stay cleanly framed
    const portraitBoost = THREE.MathUtils.clamp((1.05 - (this.camera.aspect || 1)) / 0.55, 0, 1) * 14;
    this.camera.fov = Math.min(82, this.camera.fov + portraitBoost);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
    this.camera.updateProjectionMatrix();
  }

  private emitState(): void {
    const t = this.elapsed;
    let sceneIndex: 1 | 2 | 3 | 4 | 5 = 1;
    if (t >= 11.75) sceneIndex = 5;
    else if (t >= 9.0) sceneIndex = 4;
    else if (t >= 5.8) sceneIndex = 3;
    else if (t >= 3.2) sceneIndex = 2;

    const fadeBlack = t < 0.7 ? 1 - smoothstep(0, 0.7, t) : 0;
    const letterbox = t > 14.25 ? 1 - smoothstep(14.25, 14.98, t) : 1;

    const showLocationTitle = t >= 0.35 && t <= 2.95;

    // Binocular POV overlay active 6.55-9.0s with progressive blur -> sharp focus on Apa!
    const binoIn = smoothstep(6.55, 6.85, t);
    const binoOut = 1 - smoothstep(8.85, 9.05, t);
    const binocularOpacity = t >= 6.5 && t <= 9.08 ? binoIn * binoOut : 0;
    const focusT = smoothstep(6.75, 8.05, t);
    const binocularBlurPx = binocularOpacity > 0 ? (1 - focusT) * 8.5 : 0;
    const binocularZoomText = focusT < 0.95 ? `জুম ${(2.4 + focusT * 5.6).toFixed(1)}x • ফোকাস হচ্ছে...` : 'জুম ৮.০x • লকড';

    const subtitle: CutsceneFrameState['subtitle'] = null;

    const shockFlash = t >= 9.02 && t <= 9.38 ? (1 - (t - 9.02) / 0.36) * 0.7 : 0;
    const showMissionTitle = t >= 12.15 && t <= 14.98;

    let countdown: CutsceneFrameState['countdown'] = null;
    if (t >= 14.5) countdown = 'শুরু!';
    else if (t >= 13.95) countdown = '১';
    else if (t >= 13.35) countdown = '২';
    else if (t >= 12.75) countdown = '৩';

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
    window.removeEventListener('orientationchange', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    window.removeEventListener('touchend', this.unlockAudio);
    window.removeEventListener('keydown', this.unlockAudio);
    this.audio.dispose();
    this.apa?.dispose();
    this.playerChar?.dispose();
    this.particles?.dispose();
    this.assets.dispose();
    this.renderer?.dispose();
  }
}
