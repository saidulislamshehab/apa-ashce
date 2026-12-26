import { loadVehicle, releaseVehicle } from './VehicleAssets';
import * as THREE from 'three';
import type {
  ActiveDialogue,
  CameraView,
  Difficulty,
  GameMode,
  GhostSample,
  HudSnapshot,
  MinimapBlip,
  MissionDef,
  MissionResult,
  PowerUpType,
  SettingsState,
  VehicleId,
} from '../../types/game';
import { VEHICLE_MAP } from '../../data/vehicles';
import { POWERUP_MAP } from '../../data/powerups';
import { constrained, touchDevice, RenderBudget, visualPreset } from './GraphicsConfig';
import { SeededRandom } from './SeededRandom';
import { AssetLoader } from './AssetLoader';
import { PhysicsWorld } from './PhysicsWorld';
import { GhostSystem } from './GhostSystem';
import { VehicleFactory, type VehicleVisual } from '../entities/VehicleFactory';
import { ParticleSystem } from '../entities/ParticleSystem';
import { RoadSystem } from '../systems/RoadSystem';
import { TrafficSystem } from '../systems/TrafficSystem';
import { GetawayAI } from '../systems/GetawayAI';
import { PowerUpSystem } from '../systems/PowerUpSystem';
import { CoinSystem } from '../systems/CoinSystem';
import { EventSystem } from '../systems/EventSystem';
import { InputManager } from '../systems/InputManager';
import { AudioManager } from '../systems/AudioManager';
import { computeScoreBreakdown, computeStars } from '../systems/ScoringSystem';
import { getDifficultyConfig, type DifficultyGameplayConfig } from '../config/difficultyConfig';

export interface EngineCallbacks {
  onStage: (stage: number) => void;
  onFailure: (error: unknown) => void;
  onCountdown: (value: number) => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMissionComplete: (result: MissionResult, ghostData: GhostSample[]) => void;
  onPauseToggle: () => void;
  onTeaStallDiscovered: () => void;
  onShortcutDiscovered: () => void;
  onAchievementUnlock?: (id: string) => void;
}

export interface EngineStartParams {
  mission: MissionDef;
  mode: GameMode;
  difficulty: Difficulty;
  vehicleId: VehicleId;
  seed: number;
  settings: SettingsState;
  winStreak: number;
  ghostPlayback?: GhostSample[];
}

export class GameEngine {
  private container: HTMLElement;
  private sceneResize?: ResizeObserver;
  private controlDeck: HTMLElement | null = null;
  private callbacks: EngineCallbacks;
  private params: EngineStartParams;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private assets = new AssetLoader();
  private physics = new PhysicsWorld();
  private vehicleFactory: VehicleFactory;
  private road!: RoadSystem;
  private traffic!: TrafficSystem;
  private getaway!: GetawayAI;
  private powerUps!: PowerUpSystem;
  private coins!: CoinSystem;
  private events!: EventSystem;
  private particles!: ParticleSystem;
  private ghost!: GhostSystem;
  private input = new InputManager();
  private audio: AudioManager;
  private rng: SeededRandom;

  private playerVisual!: VehicleVisual;
  private playerX = 0;
  private playerY = 0;
  private playerZ = 0;
  private playerVy = 0;
  private playerVx = 0;
  private playerSpeed = 0; // world units/s along -Z
  private playerYaw = 0;
  private playerHp = 100;
  private playerMaxHp = 100;
  private nitro = 100;
  private nitroMax = 100;
  private nitroDepleted = false;
  private boostBlend = 0;
  private fuel = 100;

  private shieldSec = 0;
  private tractionSec = 0;
  private scannerSec = 0;
  private detectorSec = 0;

  private timeRemaining = 90;
  private elapsedSec = 0;
  private score = 0;
  private combo = 1;
  private comboTimer = 0;
  private checkpoint = 0;
  private nextCheckpointZ = -320;
  private endlessWave = 1;

  private nearMisses = 0;
  private targetHits = 0;
  private decoyHits = 0;
  private civilianHits = 0;
  private driftScore = 0;
  private distanceDriven = 0;
  private roadCoinsCollected = 0;
  private coinPickupFlash = 0;
  private cameraView: CameraView = 'close';
  private onCameraKey = (e: KeyboardEvent) => {
    if (this.paused || this.finished || this.disposed || e.repeat) return;
    if (e.code === 'KeyC' || e.code === 'KeyV') {
      const next = this.cycleCameraView();
      this.params.settings = { ...this.params.settings, cameraView: next };
    }
  };
  private diffCfg: DifficultyGameplayConfig;
  private targetsDisabledCount = 0;
  private decoyWarning: string | null = null;
  private decoyWarningTimer = 0;
  private activeDialogue: ActiveDialogue | null = null;
  private damageFlash = 0;
  private hitFlash = 0;
  private camShake = 0;
  private isOnMud = false;
  private shortcutActiveTimer = 0;

  private rafId: number | null = null;
  private lastTime = 0;
  private hudTimer = 0;
  private fpsFrames = 0;
  private fpsClock = 0;
  private currentFps = 60;
  private paused = false;
  private ready = false;
  private lastDraw = 0;
  private lastRenderTime = 0;
  private unlockAudio = () => this.audio.unlock();
  private introTime = 0;
  private lastCount = -1;
  private dialogueEnd = 0;
  private onLost = (e: Event) => {
    e.preventDefault();
    if (!this.disposed) this.callbacks.onFailure(new Error('WebGL context lost'));
  };
  skipIntro(countdownPlayed = false) {
    this.introTime = Math.max(this.introTime, countdownPlayed ? 5.1 : 3);
  }
  private finished = false;
  private disposed = false;

  constructor(container: HTMLElement, params: EngineStartParams, callbacks: EngineCallbacks) {
    this.container = container;
    this.params = params;
    this.callbacks = callbacks;
    this.rng = new SeededRandom(params.seed);
    this.diffCfg = getDifficultyConfig(params.difficulty);
    this.cameraView = params.settings.cameraView ?? 'close';
    this.vehicleFactory = new VehicleFactory(this.assets);
    this.audio = new AudioManager(params.settings, (d) => {
      this.activeDialogue = d;
      this.dialogueEnd = this.elapsedSec + 4;
    }, params.vehicleId);
  }

  async init(): Promise<void> {
    const preset = visualPreset(this.params.settings.graphics);
    this.budget = new RenderBudget(preset.pixelRatioCap, this.params.settings.resolution);
    const mission = this.params.mission;

    this.scene = new THREE.Scene();
    this.setupAtmosphere(mission, preset.fogScale);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, w / h, 0.5, preset.drawDistance);
    this.camera.position.set(0, 7.6, 13.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: preset.antialias,
      powerPreference: 'high-performance',
    });
    if (touchDevice) this.assets.mobileAnisotropy = Math.max(1, Math.min(constrained ? 4 : 8, this.renderer.capabilities.getMaxAnisotropy()));
    this.renderer.domElement.addEventListener('webglcontextlost', this.onLost);
    this.renderer.setDrawingBufferSize(w,h,this.budget.ratio(w,h));
    const shadows = preset.shadows && this.params.settings.shadows;
    this.renderer.shadowMap.enabled = shadows;
    if (shadows) {
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = mission.timeOfDay === 'night' ? 1.15 : 1.05;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.setupLights(mission, shadows, preset.shadowMapSize);
    this.callbacks.onStage(2);

    const [model] = await Promise.all([loadVehicle(this.params.vehicleId), this.physics.init()]);
    if (this.disposed) {
      releaseVehicle(model ?? undefined);
      this.physics.dispose();
      return;
    }
    this.callbacks.onStage(3);

    // Build player vehicle
    const vDef = VEHICLE_MAP[this.params.vehicleId];
    this.playerMaxHp = vDef.stats.durability;
    this.playerHp = this.playerMaxHp;
    this.nitroMax = vDef.stats.nitroCapacity;
    this.nitro = mission.limitedNitro ? this.nitroMax * 0.55 : this.nitroMax;
    this.timeRemaining = mission.timeLimitSec + this.diffCfg.timeBonusSec;
    this.nextCheckpointZ = -Math.max(240, 1200 / Math.max(2, Math.min(6, mission.checkpoints)));

    this.playerVisual = this.vehicleFactory.createPlayerVehicle(this.params.vehicleId, model,
      mission.timeOfDay === 'night' || mission.timeOfDay === 'dusk' || mission.timeOfDay === 'morning_fog');
    if (touchDevice) {
      this.playerVisual.group.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material.map) material.map.anisotropy = this.assets.mobileAnisotropy;
        }
      });
    }
    this.scene.add(this.playerVisual.group);
    this.playerX = -mission.roadWidth * 0.14;
    this.playerSpeed = 14;
    this.playerVisual.group.position.x = this.playerX;

    // Build systems
    this.road = new RoadSystem(
      this.scene,
      this.assets,
      mission,
      this.rng,
      preset.envPropDensity,
      this.diffCfg.obstacleChance,
    );
    this.road.init();
    this.callbacks.onStage(4);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    if (this.disposed) return;

    this.traffic = new TrafficSystem(
      this.scene,
      this.vehicleFactory,
      this.physics,
      mission,
      this.params.difficulty,
      this.rng,
      preset.maxTraffic,
    );
    this.traffic.initAhead(this.playerZ);

    this.getaway = new GetawayAI(
      this.scene,
      this.vehicleFactory,
      this.physics,
      mission,
      this.params.difficulty,
      this.rng,
    );
    this.getaway.spawn(-42);

    this.powerUps = new PowerUpSystem(this.scene, mission, this.rng);
    this.coins = new CoinSystem(this.scene, mission, this.rng);
    this.events = new EventSystem(mission, this.traffic, this.audio, this.rng);
    this.particles = new ParticleSystem(this.scene, preset.maxParticles, preset.rainCount);
    this.particles.setEnabled(this.params.settings.effects);
    this.ghost = new GhostSystem(this.scene);
    this.ghost.setPlayback(this.params.ghostPlayback);
    this.ghost.resetRecording();

    this.input.setTiltSensitivity(this.params.settings.tiltSensitivity ?? 'medium');
    this.input.setSteeringMode(this.params.settings.steeringMode ?? (this.params.settings.tiltSteering ? 'tilt' : 'joystick'));
    this.input.attach(
      () => this.callbacks.onPauseToggle(),
      () => this.triggerHorn(),
    );

    this.sceneResize = new ResizeObserver(this.handleResize);
    this.sceneResize.observe(this.container);
    window.addEventListener('touchend', this.unlockAudio);
    window.addEventListener('keydown', this.unlockAudio);
    window.addEventListener('keydown', this.onCameraKey);

    this.callbacks.onStage(5);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    if (this.disposed) return;
    this.frameIntro(0);
    this.renderer.render(this.scene, this.camera);
    if (this.renderer.getContext().isContextLost()) throw Error('WebGL context lost');
    this.callbacks.onStage(6);

    this.ready = true;
    this.lastTime = this.lastRenderTime = performance.now();
    if (!this.paused) this.rafId = requestAnimationFrame(this.loop);
  }

  private setupAtmosphere(mission: MissionDef, fogScale: number): void {
    const palette: Record<MissionDef['timeOfDay'], { sky: number; fog: number }> = {
      morning_fog: { sky: 0xbcd4de, fog: 0xcbd5e1 },
      day: { sky: 0x60a5fa, fog: 0xbae6fd },
      dusk: { sky: 0xfb923c, fog: 0xfed7aa },
      rain_day: { sky: 0x64748b, fog: 0x94a3b8 },
      night: { sky: 0x090f24, fog: 0x0f172a },
    };
    const col = palette[mission.timeOfDay];
    this.scene.background = new THREE.Color(col.sky);
    this.scene.fog = new THREE.FogExp2(col.fog, mission.fogDensity * fogScale);
  }

  private setupLights(mission: MissionDef, shadows: boolean, mapSize: number): void {
    const isNight = mission.timeOfDay === 'night';
    const hemi = new THREE.HemisphereLight(
      isNight ? 0x60a5fa : 0xffffff,
      isNight ? 0x0f172a : touchDevice ? 0x69635b : 0x3f6212,
      isNight ? 0.85 : 1.05,
    );
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(
      isNight ? 0x93c5fd : mission.timeOfDay === 'dusk' ? 0xfdba74 : 0xfffbeb,
      isNight ? 0.95 : 1.45,
    );
    sun.position.set(30, 55, 25);
    if (shadows) {
      if (touchDevice) {
        this.mobileSun = sun;
        sun.shadow.normalBias = 0.025;
        this.scene.add(sun.target);
        this.renderer.shadowMap.autoUpdate = false;
        this.renderer.shadowMap.needsUpdate = true;
      }
      sun.castShadow = true;
      sun.shadow.mapSize.set(mapSize, mapSize);
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 160;
      const d = 42;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
    }
    this.scene.add(sun);
  }

  private mobileSun?: THREE.DirectionalLight;
  private lastShadowUpdate = 0;
  private budget!: RenderBudget;
  setControlDeck(deck: HTMLElement | null): void {
    if (this.controlDeck) this.sceneResize?.unobserve(this.controlDeck);
    this.controlDeck = deck;
    if (deck) this.sceneResize?.observe(deck);
  }

  private handleResize = (): void => {
    if (!this.renderer || !this.camera) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    if (this.controlDeck && h > w) {
      // Frame the chase in the area above the thumbs, then extend that same
      // perspective to the bottom edge so the road continues under the controls.
      const deckHeight = this.controlDeck.offsetHeight;
      this.camera.zoom = Math.max(1, h - deckHeight) / h;
      this.camera.setViewOffset(w, h, 0, deckHeight / 2, w, h);
    } else {
      this.camera.zoom = 1;
      this.camera.clearViewOffset();
    }
    this.renderer.setDrawingBufferSize(w,h,this.budget.ratio(w,h));
    if (this.paused && this.ready) this.renderer.render(this.scene,this.camera);
  };

  setPaused(paused: boolean): void {
    if (this.paused === paused || this.finished || this.disposed) return;
    this.paused = paused;
    this.input.setPaused(paused);
    this.audio.setPaused(paused);
    if (paused) {
      if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    } else {
      this.lastTime = performance.now();
      this.lastDraw = 0;
      this.lastRenderTime = this.lastTime;
      if (this.ready) this.rafId = requestAnimationFrame(this.loop);
    }
  }

  updateSettings(settings: SettingsState): void {
    this.params.settings = settings;
    if (settings.cameraView && settings.cameraView !== this.cameraView) {
      this.setCameraView(settings.cameraView);
    }
    this.audio.updateSettings(settings);
    this.particles?.setEnabled(settings.effects);
    this.input.setTiltSensitivity(settings.tiltSensitivity ?? 'medium');
    this.input.setSteeringMode(settings.steeringMode ?? (settings.tiltSteering ? 'tilt' : 'joystick'));
  }

  setCameraView(view: CameraView): void {
    this.cameraView = view;
    if (this.playerVisual) {
      this.playerVisual.group.visible = view !== 'driver';
    }
  }

  cycleCameraView(): CameraView {
    const order: CameraView[] = ['close', 'far', 'driver'];
    const idx = order.indexOf(this.cameraView);
    const next = order[(idx + 1) % order.length];
    this.setCameraView(next);
    return next;
  }

  calibrateTilt(): boolean {
    return this.input.calibrateTilt();
  }

  setTouchInput(partial: {
    throttle?: boolean;
    brake?: boolean;
    left?: boolean;
    right?: boolean;
    drift?: boolean;
    nitro?: boolean;
    joystickSteer?: number;
  }): void {
    if (Object.values(partial).some(Boolean)) this.audio.unlock();
    this.input.setTouch(partial);
  }

  triggerHorn(): void {
    this.audio.unlock();
    this.audio.playHorn();
    this.audio.triggerDialogue('horn');
  }

  // Hold the simulation until the camera settles and the countdown ends.
  private frameIntro(dt: number) {
    this.introTime += dt;
    const p = THREE.MathUtils.smoothstep(this.introTime, 0, 3.5);
    const x = this.playerX;
    this.camera.position.set(THREE.MathUtils.lerp(x + 4, x * 0.72, p), 1.6 + 5.8 * p, 4.2 + 8.6 * p);
    this.camera.lookAt(x * (1 - 0.55 * p), 0.85 + 0.55 * p, -18 * p * p);
    const count = this.introTime < 3 ? 4 : Math.max(0, Math.ceil((5.1 - this.introTime) / 0.7));
    if (this.lastCount !== count) {
      this.lastCount = count;
      if (count === 0) this.audio.triggerDialogue('start', true);
      this.callbacks.onCountdown(count);
    }
  }

  private loop = (now: number) => {
    try {
      this.renderFrame(now);
    } catch (error) {
      this.callbacks.onFailure(error);
    }
  };
  private renderFrame(now: number): void {
    if (this.disposed) return;
    if (this.finished) return;
    if (this.paused) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.fpsClock += rawDt;
    if (this.fpsClock >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsClock);
      this.fpsFrames = 0;
      this.fpsClock = 0;
    }

    if (this.lastCount !== 0) {
      this.frameIntro(Math.min(rawDt, 0.2));
    } else {
      this.stepSimulation(dt);
    }

    // Keep simulation ticks independent of display refresh and rendering cost.
    const interval = 1000 / (touchDevice ? this.budget.frameTarget : constrained ? 30 : 60);
    if (!touchDevice || now - this.lastDraw >= interval - 0.5) {
      const elapsed = now - this.lastDraw;
      if (this.budget.sample((now - this.lastRenderTime) / 1000)) this.handleResize();
      this.lastRenderTime = now;
      this.lastDraw = elapsed > interval * 2 ? now : this.lastDraw + interval;
      if (this.mobileSun && now - this.lastShadowUpdate >= 1000 / 30 - 0.5) {
        const z = Math.round(this.playerZ - 16);
        this.mobileSun.target.position.z = z;
        this.mobileSun.position.z = z + 25;
        this.renderer.shadowMap.needsUpdate = true;
        this.lastShadowUpdate = now;
      }
      this.renderer.render(this.scene, this.camera);
      this.fpsFrames++;
    }
  }

  private stepSimulation(dt: number): void {
    const inp = this.input.read();
    if (inp.throttle || inp.left || inp.right || inp.nitro || inp.drift) {
      this.audio.unlock();
    }

    const vDef = VEHICLE_MAP[this.params.vehicleId];
    const mission = this.params.mission;

    this.elapsedSec += dt;
    this.timeRemaining -= dt;
    this.shieldSec = Math.max(0, this.shieldSec - dt);
    this.tractionSec = Math.max(0, this.tractionSec - dt);
    this.scannerSec = Math.max(0, this.scannerSec - dt);
    this.detectorSec = Math.max(0, this.detectorSec - dt);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 2.5);
    this.hitFlash = Math.max(0, this.hitFlash - dt * 3.0);
    this.camShake = Math.max(0, this.camShake - dt * 4.5);
    this.shortcutActiveTimer = Math.max(0, this.shortcutActiveTimer - dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    if (this.decoyWarningTimer > 0) {
      this.decoyWarningTimer -= dt;
      if (this.decoyWarningTimer <= 0) this.decoyWarning = null;
    }

    // Power-up timers & mud grip calculation
    const maxSpeedWorld = vDef.stats.topSpeed / 3.7;
    const accel = 16 + vDef.stats.acceleration * 2.6;
    const mudPenalty = this.isOnMud && this.tractionSec <= 0 ? (vDef.stats.mass > 1.3 ? 0.52 : 0.72) : 1.0;

    // Nitro boost with hysteresis so holding nitro at empty NEVER flickers on/off
    const canFuel = !mission.fuelEnabled || this.fuel > 0;
    if (this.nitro <= 0.1) this.nitroDepleted = true;
    else if (this.nitro >= this.nitroMax * 0.18 || !inp.nitro) this.nitroDepleted = this.nitro <= 0.1;

    const isBoosting = inp.nitro && !this.nitroDepleted && this.nitro > 0.1 && canFuel;
    if (isBoosting) {
      this.nitro = Math.max(0, this.nitro - dt * 32);
      if (this.nitro <= 0.1) this.nitroDepleted = true;
      if (Math.random() < 0.2) this.audio.playNitro();
    } else if (!mission.limitedNitro) {
      this.nitro = Math.min(
        this.nitroMax,
        this.nitro + dt * (inp.drift ? 16 : 6.5) * this.diffCfg.nitroRegenFactor,
      );
    } else if (inp.drift) {
      this.nitro = Math.min(this.nitroMax, this.nitro + dt * 10 * this.diffCfg.nitroRegenFactor);
    }
    this.boostBlend = THREE.MathUtils.lerp(this.boostBlend, isBoosting ? 1 : 0, Math.min(1, dt * 6));

    const boostBonus = isBoosting ? 18 : 0;
    const targetMax = maxSpeedWorld * mudPenalty + boostBonus;

    // Forward/reverse acceleration
    if (inp.throttle) {
      this.playerSpeed += (accel + (isBoosting ? 18 : 0)) * dt;
    } else if (inp.brake) {
      this.playerSpeed -= accel * 1.65 * dt;
    } else {
      this.playerSpeed *= Math.max(0, 1 - dt * 0.9);
    }
    this.playerSpeed = THREE.MathUtils.clamp(this.playerSpeed, -10, targetMax);

    // Fuel consumption for M8-M10
    if (mission.fuelEnabled) {
      const burn = (isBoosting ? 3.8 : inp.throttle ? 1.45 : 0.45) * dt;
      this.fuel = Math.max(0, this.fuel - burn);
    }

    // Steering & Drifting
    const isDrifting = inp.drift && Math.abs(inp.steerAnalog) > 0.15 && this.playerSpeed > 18;
    const gripFactor =
      (this.tractionSec > 0 ? 1.35 : 1.0) *
      (this.isOnMud && this.tractionSec <= 0 ? 0.65 : 1.0) *
      (isDrifting ? 1.42 : 1.0);
    const steerPower = (11 + vDef.stats.handling * 1.65) * gripFactor;
    const desiredVx =
      inp.steerAnalog * steerPower * THREE.MathUtils.clamp(Math.abs(this.playerSpeed) / 16, 0.25, 1.15);
    this.playerVx = THREE.MathUtils.lerp(this.playerVx, desiredVx, dt * (isDrifting ? 4.2 : 9.2));

    if (isDrifting) {
      const gain = Math.round(dt * 95 * this.combo);
      this.driftScore += gain;
      this.score += gain;
      this.comboTimer = 2.5;
      this.particles.emit(
        this.playerX + (Math.random() - 0.5) * 1.4,
        0.15,
        this.playerZ + 1.8,
        (Math.random() - 0.5) * 2.5,
        1.2,
        2.0,
        0xd6d3d1,
        0.35,
        0.35,
      );
    }

    this.playerX += this.playerVx * dt;
    this.playerZ -= this.playerSpeed * dt;
    this.distanceDriven += Math.max(0, this.playerSpeed * dt);

    // Keep within road curbs with gentle bounce
    const roadLimit = mission.roadWidth / 2 - this.playerVisual.halfW - 0.35;
    if (Math.abs(this.playerX) > roadLimit) {
      this.playerX = Math.sign(this.playerX) * roadLimit;
      this.playerVx *= -0.35;
      this.playerSpeed *= 0.94;
      this.camShake = Math.max(this.camShake, 0.25);
    }

    // Speed-breaker hop physics
    if (this.playerY > 0 || this.playerVy !== 0) {
      this.playerVy -= 26 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
      }
    }

    // Visual yaw & roll
    const targetYaw = THREE.MathUtils.clamp(-this.playerVx * 0.028 * (isDrifting ? 1.85 : 1.0), -0.48, 0.48);
    this.playerYaw = THREE.MathUtils.lerp(this.playerYaw, targetYaw, dt * 10);
    this.playerVisual.group.position.set(this.playerX, this.playerY, this.playerZ);
    this.playerVisual.group.rotation.y = this.playerYaw;
    this.playerVisual.group.rotation.z = THREE.MathUtils.clamp(this.playerVx * 0.012, -0.14, 0.14);

    if (this.playerVisual.shieldMesh) {
      this.playerVisual.shieldMesh.visible = this.shieldSec > 0;
      this.playerVisual.shieldMesh.rotation.y += dt * 2.5;
    }
    if (this.playerVisual.nitroFlame) {
      this.playerVisual.nitroFlame.visible = isBoosting;
      if (isBoosting) {
        const s = 0.8 + Math.random() * 0.55;
        this.playerVisual.nitroFlame.scale.set(s, s, 0.9 + Math.random() * 0.6);
      }
    }
    this.playerVisual.patrolLights?.forEach((lamp, i) => { lamp.visible = (Math.floor(this.elapsedSec * 4) + i) % 2 === 0; });
    for (const pivot of this.playerVisual.steering ?? []) pivot.rotation.y = -inp.steerAnalog * .46;
    for (const wheel of this.playerVisual.wheels) wheel.rotation.x -= this.playerSpeed * dt / (this.playerVisual.wheelRadius || .36);

    // Update Rapier physics box for player & step world
    this.physics.upsertBox(
      'player',
      this.playerX,
      this.playerVisual.halfH + this.playerY,
      this.playerZ,
      this.playerVisual.halfW,
      this.playerVisual.halfH,
      this.playerVisual.halfL,
    );

    // World systems update
    this.road.update(this.playerZ);
    const { nearMisses } = this.traffic.update(dt, this.playerX, this.playerZ, this.playerSpeed);
    if (nearMisses > 0) {
      this.nearMisses += nearMisses;
      this.combo = Math.min(8, this.combo + nearMisses);
      this.comboTimer = 3.2;
      this.score += nearMisses * 110 * this.combo;
      this.nitro = Math.min(this.nitroMax, this.nitro + nearMisses * 5);
    }

    const aiStatus = this.getaway.update(
      dt,
      this.playerX,
      this.playerZ,
      this.playerSpeed,
      this.traffic.getEntities(),
      this.detectorSec > 0,
      this.elapsedSec,
      (x, y, z, dark) => {
        this.particles.emit(
          x + (Math.random() - 0.5) * 0.8,
          y,
          z + (Math.random() - 0.5) * 0.8,
          (Math.random() - 0.5) * 2.0,
          1.8 + Math.random() * 1.4,
          1.2,
          dark ? 0x1e293b : 0x94a3b8,
          dark ? 0.65 : 0.42,
          0.55,
        );
      },
    );

    const activeEvent = this.events.update(dt, this.playerZ);

    // Power-ups
    const picked = this.powerUps.update(dt, this.playerX, this.playerZ, this.elapsedSec);
    for (const p of picked) this.applyPowerUp(p);

    // Collectible gold coins (pending reward until victory)
    this.coinPickupFlash = Math.max(0, this.coinPickupFlash - dt * 2.2);
    const pickedCoins = this.coins.update(dt, this.playerX, this.playerZ, this.elapsedSec);
    for (const c of pickedCoins) {
      this.roadCoinsCollected += 1;
      this.coinPickupFlash = 1.0;
      this.audio.playPowerUp();
      this.particles.burst(c.x, 1.15, c.z, 0xffc82c, 8, 6);
    }

    // Road hazards check
    this.checkHazards();

    // Rapier step & collisions
    this.physics.step();
    this.resolveCollisions();

    // Checkpoints
    if (this.playerZ <= this.nextCheckpointZ) {
      this.checkpoint++;
      this.nextCheckpointZ -= Math.max(240, 1200 / Math.max(2, Math.min(6, mission.checkpoints)));
      this.timeRemaining += 10;
      this.score += 180;
      if (mission.fuelEnabled) this.fuel = Math.min(100, this.fuel + 35);
      this.particles.burst(this.playerX, 2.5, this.playerZ - 2, 0x22c55e, 14, 9);
      this.audio.playPowerUp();
    }

    // Ghost record & playback
    this.ghost.record(this.elapsedSec, this.playerX, this.playerZ, this.playerYaw, dt);
    this.ghost.updatePlayback(this.elapsedSec);

    // Particles & Rain
    this.particles.update(dt, this.playerZ, this.params.settings.effects ? mission.rainIntensity : 0);

    // Audio update
    this.audio.updateEngine(
      THREE.MathUtils.clamp(this.playerSpeed / maxSpeedWorld, 0, 1.3),
      isBoosting,
      isDrifting,
      mission.rainIntensity,
    );

    if (this.timeRemaining < 18 && this.timeRemaining > 17.5) {
      this.audio.triggerDialogue('low_time');
    }

    // 3 Player Camera Views: 'close' (default), 'far', and 'driver' (first-person POV)
    const aspect = this.camera.aspect || 1;
    const portraitFactor = THREE.MathUtils.clamp((1.05 - aspect) / 0.55, 0, 1);
    const shake = this.params.settings.cameraShake ? this.camShake : 0;
    const shakeX = (Math.random() - 0.5) * shake * (this.cameraView === 'driver' ? 0.55 : 1.4);
    const shakeY = (Math.random() - 0.5) * shake * (this.cameraView === 'driver' ? 0.45 : 1.1);

    if (this.playerVisual) {
      this.playerVisual.group.visible = this.cameraView !== 'driver';
    }

    if (this.cameraView === 'driver') {
      const baseFov = 70 + portraitFactor * 12;
      const targetFov = baseFov + THREE.MathUtils.clamp(this.playerSpeed / 48, 0, 1) * 10 + this.boostBlend * 8;
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 8));
      this.camera.updateProjectionMatrix();

      const camX = this.playerX + shakeX;
      const camY = 1.68 + this.playerY - this.boostBlend * 0.08 + shakeY;
      const camZ = this.playerZ - 0.55;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(
        this.playerX + this.playerVx * 0.12 + shakeX * 0.25,
        1.48 + this.playerY * 0.5,
        this.playerZ - 42,
      );
    } else if (touchDevice && aspect >= 1) {
      const far = this.cameraView === 'far';
      // Leave a little more clearance on wide phones with a short viewport.
      const wide = THREE.MathUtils.smoothstep(aspect, 1.4, 2.3);
      const distance = (far ? 15.2 : 8.3) * (0.74 + wide * 0.06);
      const height = (far ? 8.4 : 4.5) * (0.79 + wide * 0.04);
      const speedBlend = THREE.MathUtils.clamp(this.playerSpeed / 48, 0, 1);
      const fov = 60 + wide * 2 + speedBlend * 8 + this.boostBlend * 4;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, fov, 7, dt);
      this.camera.updateProjectionMatrix();
      this.camera.position.set(
        THREE.MathUtils.damp(this.camera.position.x, this.playerX * (far ? 0.78 : 0.91), 8, dt) + shakeX * 0.35,
        height + shakeY * 0.45,
        this.playerZ + distance + this.boostBlend * 0.65,
      );
      this.camera.lookAt(this.playerX * 0.8, 0.85, this.playerZ - (far ? 17 : 9));
    } else if (this.cameraView === 'far') {
      const baseFov = 62 + portraitFactor * 18;
      const targetFov = baseFov + THREE.MathUtils.clamp(this.playerSpeed / 48, 0, 1) * 12 + this.boostBlend * 7;
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
      this.camera.updateProjectionMatrix();

      const desiredCamX = THREE.MathUtils.lerp(this.camera.position.x, this.playerX * (0.68 - portraitFactor * 0.16), Math.min(1, dt * 6.5)) + shakeX;
      const desiredCamY = 8.4 + portraitFactor * 3.2 - this.boostBlend * 0.35 + shakeY;
      const desiredCamZ = this.playerZ + 15.2 + portraitFactor * 5.6 + this.boostBlend * 1.5;
      this.camera.position.set(desiredCamX, desiredCamY, desiredCamZ);
      this.camera.lookAt(this.playerX * 0.38, 1.3 + portraitFactor * 0.6, this.playerZ - (22 + portraitFactor * 10));
    } else {
      // 'close' (default): closer, faster-feeling chase camera behind the player car
      const baseFov = 62 + portraitFactor * 16;
      const targetFov = baseFov + THREE.MathUtils.clamp(this.playerSpeed / 48, 0, 1) * 11 + this.boostBlend * 7;
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 7));
      this.camera.updateProjectionMatrix();

      const desiredCamX = THREE.MathUtils.lerp(this.camera.position.x, this.playerX * (0.84 - portraitFactor * 0.12), Math.min(1, dt * 8)) + shakeX;
      const desiredCamY = 4.5 + portraitFactor * 2.1 - this.boostBlend * 0.25 + shakeY;
      const desiredCamZ = this.playerZ + 8.3 + portraitFactor * 3.8 + this.boostBlend * 1.1;
      this.camera.position.set(desiredCamX, desiredCamY, desiredCamZ);
      this.camera.lookAt(this.playerX * 0.65, 1.15 + portraitFactor * 0.45, this.playerZ - (16 + portraitFactor * 8));
    }

    // End conditions
    if (this.playerHp <= 0) {
      this.finishMission(false, 'wrecked');
      return;
    }
    if (this.timeRemaining <= 0) {
      this.finishMission(false, 'timeout');
      return;
    }
    if (mission.fuelEnabled && this.fuel <= 0 && this.playerSpeed < 4) {
      this.finishMission(false, 'fuel_out');
      return;
    }

    // Throttled HUD updates (~15 Hz) to avoid React re-render overhead
    this.hudTimer += dt;
    if (this.hudTimer >= 0.066) {
      this.hudTimer = 0;
      this.emitHud(aiStatus.nearestDistM, aiStatus.isUTurn, isDrifting, isBoosting, activeEvent?.text ?? null);
    }
  }

  private applyPowerUp(type: PowerUpType): void {
    const def = POWERUP_MAP[type];
    this.audio.playPowerUp();
    this.particles.burst(this.playerX, 1.6, this.playerZ, new THREE.Color(def.color).getHex(), 12, 8);
    this.score += 120;
    switch (type) {
      case 'nitro':
        this.nitro = Math.min(this.nitroMax, this.nitro + 42);
        this.playerSpeed += 10;
        break;
      case 'repair':
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + this.playerMaxHp * 0.34);
        break;
      case 'shield':
        this.shieldSec = def.durationSec;
        break;
      case 'traction':
        this.tractionSec = def.durationSec;
        break;
      case 'route_scanner':
        this.scannerSec = def.durationSec;
        break;
      case 'decoy_detector':
        this.detectorSec = def.durationSec;
        break;
    }
  }

  private checkHazards(): void {
    this.isOnMud = false;
    for (const h of this.road.getActiveHazards()) {
      const dz = Math.abs(h.z - this.playerZ);
      const dx = Math.abs(h.x - this.playerX);
      if (dz < h.halfL + this.playerVisual.halfL && dx < h.halfW + this.playerVisual.halfW) {
        if (h.kind === 'mud_patch') {
          this.isOnMud = true;
        } else if (h.kind === 'speed_breaker' && !h.triggered) {
          h.triggered = true;
          this.playerVy = 6.2;
          this.camShake = Math.max(this.camShake, 0.45);
          this.audio.triggerDialogue('speed_breaker');
        } else if (h.kind === 'pothole' && !h.triggered) {
          h.triggered = true;
          this.playerSpeed *= 0.88;
          if (this.shieldSec <= 0) this.playerHp = Math.max(0, this.playerHp - 4);
          this.camShake = Math.max(this.camShake, 0.55);
          this.damageFlash = 0.35;
          this.audio.playCollision(0.45);
        } else if (
          (h.kind === 'barrier' || h.kind === 'construction' || h.kind === 'railway_gate') &&
          !h.triggered
        ) {
          h.triggered = true;
          this.playerSpeed *= 0.56;
          this.camShake = Math.max(this.camShake, 0.9);
          this.audio.playCollision(0.85);
          this.particles.burst(this.playerX, 1.2, this.playerZ - 1.5, 0xf97316, 14, 10);
          if (this.shieldSec <= 0) {
            this.playerHp = Math.max(0, this.playerHp - 13);
            this.civilianHits++;
            this.damageFlash = 0.7;
          }
        } else if (h.kind === 'tea_stall_shortcut' && !h.triggered) {
          h.triggered = true;
          this.shortcutActiveTimer = 2.6;
          this.nitro = Math.min(this.nitroMax, this.nitro + 25);
          this.score += 320;
          this.audio.playPowerUp();
          this.audio.triggerDialogue('tea_stall', true);
          this.callbacks.onTeaStallDiscovered();
          this.callbacks.onShortcutDiscovered();
        }
      }
    }
  }

  private resolveCollisions(): void {
    const hits = this.physics.queryOverlap(
      'player',
      this.playerX,
      this.playerZ,
      this.playerVisual.halfW,
      this.playerVisual.halfL,
    );
    const vDef = VEHICLE_MAP[this.params.vehicleId];

    for (const hit of hits) {
      if (hit.id.startsWith('target_')) {
        if (!this.getaway.canHitTarget(hit.id)) continue;
        this.targetHits++;

        // EXACTLY 100 HP damage per valid hit from centralized difficultyConfig
        const dmg = this.diffCfg.damagePerHit;
        const res = this.getaway.damageTarget(hit.id, dmg);
        if (!res.found) continue;

        this.score += (res.justDisabled ? 750 : 260) * this.combo;
        this.combo = Math.min(8, this.combo + 1);
        this.comboTimer = 3.6;
        this.hitFlash = res.justDisabled ? 1.0 : 0.8;
        this.camShake = Math.max(this.camShake, res.justDisabled ? 1.1 : 0.72);
        this.audio.playCollision(res.justDisabled ? 1.0 : 0.9);
        this.audio.triggerDialogue('target_hit');
        this.particles.burst(
          this.playerX,
          1.4,
          this.playerZ - 1.8,
          res.justDisabled ? 0x22c55e : 0xfacc15,
          res.justDisabled ? 26 : 14,
          res.justDisabled ? 14 : 11,
        );

        // Bounce slightly so player must reposition for the next valid hit
        this.playerX += hit.nx * Math.max(0.8, hit.penetration);
        this.playerSpeed *= 0.86;

        // Immediately update the target HP HUD readout after every valid hit
        const nearestDist = Math.max(0, Math.round(this.playerZ - (this.getaway.getActiveTargets()[0]?.z ?? this.playerZ)));
        this.emitHud(nearestDist, false, false, this.playerSpeed > 32, null);

        if (res.justDisabled) {
          this.targetsDisabledCount++;
          this.audio.playPowerUp();
        }

        if (res.allDisabled) {
          if (this.params.mode === 'endless') {
            this.endlessWave++;
            this.score += 1200 + this.endlessWave * 250;
            this.timeRemaining = Math.min(115, this.timeRemaining + 35);
            this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 28);
            this.getaway.spawn(
              this.playerZ - 58,
              Math.min(2, Math.floor(this.endlessWave / 2)),
              this.diffCfg.targetHP + (this.endlessWave - 1) * 500,
            );
            this.audio.playResult(true);
            this.audio.triggerDialogue('win', true);
          } else {
            this.finishMission(true, 'takedown');
            return;
          }
        }
      } else if (hit.id.startsWith('decoy_')) {
        this.getaway.triggerDecoyTaunt(hit.id);
        this.decoyHits++;
        this.decoyWarning = 'ভুল গাড়ি ধরছেন ভাই! (Decoy!)';
        this.decoyWarningTimer = 2.6;
        this.playerX += hit.nx * Math.max(0.7, hit.penetration);
        this.playerSpeed *= 0.8;
        this.camShake = Math.max(this.camShake, 0.65);
        this.audio.playCollision(0.7);
        this.audio.triggerDialogue('decoy_hit', true);
        if (this.shieldSec <= 0) {
          this.playerHp = Math.max(0, this.playerHp - 6);
          this.damageFlash = 0.45;
        }
      } else if (hit.id.startsWith('tf_')) {
        this.playerX += hit.nx * (hit.penetration + 0.35);
        this.playerZ += hit.nz * (hit.penetration + 0.2);
        this.playerVx = hit.nx * 8;
        this.playerSpeed *= 0.72;
        this.civilianHits++;
        this.combo = 1;
        this.camShake = Math.max(this.camShake, 0.78);
        this.audio.playCollision(0.8);
        this.particles.burst(this.playerX, 1.3, this.playerZ - 1.5, 0xfef08a, 10, 9);
        if (this.shieldSec <= 0) {
          this.playerHp = Math.max(0, this.playerHp - this.diffCfg.playerHitDamage);
          this.damageFlash = 0.68;
        }
      }
    }
  }

  private emitHud(
    distM: number,
    isUTurn: boolean,
    isDrifting: boolean,
    isBoosting: boolean,
    activeEventText: string | null,
  ): void {
    const minimap: MinimapBlip[] = [];
    const halfW = this.params.mission.roadWidth / 2;

    minimap.push({
      x: THREE.MathUtils.clamp(this.playerX / halfW, -1, 1),
      y: 0.65,
      kind: 'player',
    });

    const allTargets = this.getaway.getAllTargets();
    for (const u of allTargets) {
      if (u.disabled) continue;
      minimap.push({
        x: THREE.MathUtils.clamp(u.x / halfW, -1, 1),
        y: THREE.MathUtils.clamp(0.65 - (this.playerZ - u.z) / 140, -0.95, 0.95),
        kind: 'target',
      });
    }

    for (const d of this.getaway.getDecoys()) {
      minimap.push({
        x: THREE.MathUtils.clamp(d.x / halfW, -1, 1),
        y: THREE.MathUtils.clamp(0.65 - (this.playerZ - d.z) / 140, -0.95, 0.95),
        // Do not leak real target identity on the minimap unless Decoy Detector is active
        kind: this.detectorSec > 0 ? 'decoy' : 'target',
      });
    }

    for (const t of this.traffic.getEntities()) {
      const rel = this.playerZ - t.z;
      if (rel < -15 || rel > 125) continue;
      minimap.push({
        x: THREE.MathUtils.clamp(t.x / halfW, -1, 1),
        y: THREE.MathUtils.clamp(0.65 - rel / 140, -0.95, 0.95),
        kind: 'traffic',
      });
    }

    for (const p of this.powerUps.getItems()) {
      const rel = this.playerZ - p.z;
      if (rel < -10 || rel > 125) continue;
      minimap.push({
        x: THREE.MathUtils.clamp(p.x / halfW, -1, 1),
        y: THREE.MathUtils.clamp(0.65 - rel / 140, -0.95, 0.95),
        kind: 'powerup',
      });
    }

    const speedKmh = Math.max(0, Math.round(Math.abs(this.playerSpeed) * 3.7));
    const gear = Math.min(6, Math.max(1, Math.ceil(speedKmh / 36)));

    if (this.activeDialogue && this.elapsedSec > this.dialogueEnd) {
      this.activeDialogue = null;
    }

    const totalHp = this.getaway.getTotalHp();
    const hudTargets = allTargets.map((u) => ({
      id: u.id,
      label: u.label,
      hp: Math.round(u.hp),
      maxHp: u.maxHp,
      disabled: u.disabled,
      distanceM: Math.max(0, Math.round(this.playerZ - u.z)),
      personality: u.personality,
    }));

    this.callbacks.onHudUpdate({
      speedKmh,
      gear,
      playerHp: Math.round(this.playerHp),
      playerMaxHp: this.playerMaxHp,
      targetHp: Math.round(totalHp.hp),
      targetMaxHp: totalHp.maxHp,
      targetDistanceM: distM,
      targets: hudTargets,
      targetsRemaining: this.getaway.getRemainingCount(),
      targetsTotal: this.getaway.getTotalCount(),
      decoyCount: this.getaway.getDecoyCount(),
      nitro: Math.round(this.nitro),
      nitroMax: this.nitroMax,
      fuel: Math.round(this.fuel),
      timeRemainingSec: Math.max(0, this.timeRemaining),
      elapsedSec: this.elapsedSec,
      score: Math.round(this.score),
      combo: this.combo,
      checkpoint: this.checkpoint,
      totalCheckpoints: this.params.mission.checkpoints,
      isDrifting,
      isBoosting,
      isOnMud: this.isOnMud,
      shieldActiveSec: this.shieldSec,
      tractionActiveSec: this.tractionSec,
      scannerActiveSec: this.scannerSec,
      detectorActiveSec: this.detectorSec,
      wrongWayWarning: this.playerSpeed < -1.5,
      routePrompt: this.scannerSec > 0 ? 'SCANNER ACTIVE: Follow glowing green ramp' : null,
      activeEventText,
      activeDialogue: this.activeDialogue,
      discoveredDecoyWarning: this.decoyWarning,
      targetRevealed: this.detectorSec > 0,
      mode: this.params.mode,
      missionId: this.params.mission.id,
      difficulty: this.params.difficulty,
      endlessWave: this.endlessWave,
      minimap,
      damageFlash: this.damageFlash,
      hitFlash: this.hitFlash,
      fps: this.currentFps,
      nearMissCount: this.nearMisses,
      targetHits: this.targetHits,
      driftScore: this.driftScore,
      decoyHits: this.decoyHits,
      isUTurnActive: isUTurn,
      shortcutPrompt: this.shortcutActiveTimer > 0,
      fpsLowWarning: this.currentFps < 28,
      mobileTiltActive: this.input.isTiltActive(),
      steeringMode: this.input.getSteeringMode(),
      tiltSteerValue: this.input.getTiltSteeringValue(),
      tiltConnected: this.input.isTiltConnected(),
      distanceDrivenM: Math.round(this.distanceDriven),
      pendingCoins: this.roadCoinsCollected * 5,
      roadCoinsCollected: this.roadCoinsCollected,
      coinPickupFlash: this.coinPickupFlash,
      cameraView: this.cameraView,
    });
  }

  private finishMission(won: boolean, reason: MissionResult['reason']): void {
    if (this.finished) return;
    this.finished = true;
    window.removeEventListener('touchend', this.unlockAudio);
    window.removeEventListener('keydown', this.unlockAudio);
    window.removeEventListener('keydown', this.onCameraKey);
    this.input.detach();
    this.audio.silenceEngine();
    this.audio.playResult(won);
    this.audio.triggerDialogue(won ? 'win' : 'fail', true);

    const remainingHpPct = Math.round((this.playerHp / this.playerMaxHp) * 100);
    const totalHp = this.getaway.getTotalHp();
    const targetHpPct = Math.round((totalHp.hp / totalHp.maxHp) * 100);
    const targetsTotal = this.getaway.getTotalCount();
    const targetsDisabled = targetsTotal - this.getaway.getRemainingCount();

    const breakdown = computeScoreBreakdown({
      won,
      timeRemainingSec: this.timeRemaining,
      remainingHpPct,
      driftScore: this.driftScore,
      targetHits: this.targetHits,
      nearMisses: this.nearMisses,
      checkpointReached: this.checkpoint,
      civilianHits: this.civilianHits,
      decoyHits: this.decoyHits,
      difficulty: this.params.difficulty,
      winStreak: this.params.winStreak,
    });

    const stars = computeStars(won, breakdown.totalScore, this.params.mission.scorePar);

    this.callbacks.onMissionComplete(
      {
        won,
        reason,
        missionId: this.params.mission.id,
        mode: this.params.mode,
        difficulty: this.params.difficulty,
        vehicleId: this.params.vehicleId,
        timeSec: Number(this.elapsedSec.toFixed(2)),
        stars,
        score: breakdown.totalScore,
        breakdown,
        remainingHpPct,
        targetHpPct,
        nearMisses: this.nearMisses,
        targetHits: this.targetHits,
        decoyHits: this.decoyHits,
        driftScore: this.driftScore,
        civilianHits: this.civilianHits,
        distanceM: Math.round(this.distanceDriven),
        endlessWave: this.endlessWave,
        targetsDisabled: this.params.mode === 'endless' ? this.targetsDisabledCount : targetsDisabled,
        targetsTotal: this.params.mode === 'endless' ? Math.max(1, this.targetsDisabledCount) : targetsTotal,
        roadCoinsCollected: this.roadCoinsCollected,
        newlyUnlockedAchievements: [],
        newlyUnlockedVehicles: [],
        isPersonalBest: false,
        seed: this.params.seed,
        checkpointReached: this.checkpoint,
      },
      this.ghost.getRecording(),
    );
  }

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.sceneResize?.disconnect();
    window.removeEventListener('touchend', this.unlockAudio);
    window.removeEventListener('keydown', this.unlockAudio);
    window.removeEventListener('keydown', this.onCameraKey);
    this.input.detach();
    releaseVehicle(this.playerVisual?.group);
    this.road?.dispose();
    this.traffic?.dispose();
    this.getaway?.dispose();
    this.powerUps?.dispose();
    this.coins?.dispose();
    this.particles?.dispose();
    this.ghost?.dispose();
    this.audio.dispose();
    this.physics.dispose();
    this.assets.dispose();
    if (this.renderer) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('webglcontextlost', this.onLost);
      this.renderer.dispose();
      canvas.remove();
    }
  }
}
