import * as THREE from 'three';

export interface Mama3DRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  lungi: THREE.Mesh;
  sunglasses: THREE.Group;
  binoculars: THREE.Group;
  cigarette: THREE.Group;
  lighterSpark: THREE.Mesh;
  smokePuffs: THREE.Mesh[];
  leftBrow: THREE.Group;
  rightBrow: THREE.Group;
  exclaim: THREE.Group;
  dispose: () => void;
}

/**
 * Generates a crisp 256x256 traditional Bangladeshi blue-and-green checkered lungi texture.
 */
function createCheckeredLungiTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Deep traditional green base
  ctx.fillStyle = '#0f6b4a';
  ctx.fillRect(0, 0, size, size);

  // Bold royal-blue woven stripes (horizontal & vertical)
  ctx.fillStyle = '#1d4f91';
  for (let i = 0; i < size; i += 64) {
    ctx.fillRect(i, 0, 28, size);
    ctx.globalAlpha = 0.72;
    ctx.fillRect(0, i, size, 28);
    ctx.globalAlpha = 1.0;
  }

  // Thin crisp white/cream pinstripe accents
  ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
  for (let i = 0; i < size; i += 64) {
    ctx.fillRect(i + 34, 0, 4, size);
    ctx.fillRect(0, i + 34, size, 4);
  }

  // Subtle navy intersection squares
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  for (let y = 0; y < size; y += 64) {
    for (let x = 0; x < size; x += 64) {
      ctx.fillRect(x, y, 28, 28);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1.3);
  return tex;
}

/**
 * Generates a subtle ribbed white cotton texture for the sando genji (sleeveless undershirt).
 */
function createGenjiTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.22)';
  for (let x = 0; x < size; x += 8) {
    ctx.fillRect(x, 0, 2, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addOutline(mesh: THREE.Mesh, thickness = 1.05): void {
  const outline = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({ color: 0x161618, side: THREE.BackSide })
  );
  outline.scale.setScalar(thickness);
  mesh.add(outline);
}

/**
 * Builds the stylized low-poly 3D Bangladeshi street-hero protagonist ("Mama"):
 * - Blue-and-green checkered lungi with waist fold knot
 * - White ribbed sleeveless undershirt (sando genji)
 * - Thick black beard & moustache
 * - Black sunglasses (rigged to adjust!)
 * - Black baseball cap worn backwards (brim pointing -Z!)
 * - Cigarette with subtle rising smoke wisps
 * - Traditional rubber sandals resting solidly on y = 0
 * - Articulated binoculars positioned properly at eye level when raised!
 */
export function createMama3DCharacter(): Mama3DRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const disposableTextures: THREE.Texture[] = [];
  const lungiTex = createCheckeredLungiTexture();
  const genjiTex = createGenjiTexture();
  disposableTextures.push(lungiTex, genjiTex);

  const lungiMat = new THREE.MeshStandardMaterial({ map: lungiTex, roughness: 0.88 });
  const genjiMat = new THREE.MeshStandardMaterial({ map: genjiTex, roughness: 0.86 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd99b66, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1c1d21, roughness: 0.7 });
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x141416 });

  // ---- FEET & TRADITIONAL RUBBER SANDALS (grounded at y = 0) ----
  const createFoot = (x: number) => {
    const leg = new THREE.Group();
    leg.position.set(x, 0.24, 0.02);

    const ankle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.22, 8), skinMat);
    ankle.position.y = -0.1;
    ankle.castShadow = true;

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.36), sandalMat);
    sole.position.set(0, -0.215, 0.05);
    sole.castShadow = true;
    addOutline(sole, 1.08);

    const footTop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skinMat);
    footTop.scale.set(0.92, 0.56, 1.35);
    footTop.position.set(0, -0.16, 0.05);

    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.07), strapMat);
    strap.position.set(0, -0.145, 0.09);

    leg.add(ankle, sole, footTop, strap);
    return leg;
  };
  const leftLeg = createFoot(-0.18);
  const rightLeg = createFoot(0.18);

  // ---- BLUE-AND-GREEN CHECKERED LUNGI (sculpted LatheGeometry with relaxed fold) ----
  const lungiPts = [
    new THREE.Vector2(0.0, 0.22),
    new THREE.Vector2(0.38, 0.22),
    new THREE.Vector2(0.41, 0.52),
    new THREE.Vector2(0.39, 0.84),
    new THREE.Vector2(0.37, 0.98),
    new THREE.Vector2(0.0, 1.0),
  ];
  const lungi = new THREE.Mesh(new THREE.LatheGeometry(lungiPts, 16), lungiMat);
  lungi.scale.set(1.04, 1.0, 0.88);
  lungi.castShadow = true;
  lungi.receiveShadow = true;
  addOutline(lungi, 1.04);
  body.add(lungi);

  // Classic rolled lungi waist knot (front detail!)
  const knot = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.058, 8, 18), lungiMat);
  knot.rotation.x = Math.PI / 2;
  knot.scale.set(1.04, 0.88, 1.0);
  knot.position.set(0, 0.96, 0.0);
  knot.castShadow = true;
  body.add(knot);

  const tuckFlap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.09), lungiMat);
  tuckFlap.position.set(0.02, 0.84, 0.34);
  tuckFlap.rotation.z = -0.08;
  addOutline(tuckFlap, 1.08);
  body.add(tuckFlap);

  // ---- WHITE SLEEVELESS UNDERSHIRT (স্যান্ডো গেঞ্জি) ----
  const torsoPts = [
    new THREE.Vector2(0.0, 0.96),
    new THREE.Vector2(0.35, 0.96),
    new THREE.Vector2(0.38, 1.24),
    new THREE.Vector2(0.39, 1.48),
    new THREE.Vector2(0.28, 1.62),
    new THREE.Vector2(0.0, 1.64),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 14), genjiMat);
  torso.scale.set(1.06, 1.0, 0.78);
  torso.castShadow = true;
  torso.receiveShadow = true;
  addOutline(torso, 1.045);
  body.add(torso);

  // Tan neck skin peeking above genji scoop
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 10), skinMat);
  neck.position.set(0, 1.64, 0.0);
  body.add(neck);

  // ---- BARE RELAXED CARTOON ARMS (matching sleeveless sando genji!) ----
  const createArm = (sx: number) => {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.44, 1.5, 0.0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), skinMat);
    shoulder.castShadow = true;
    addOutline(shoulder, 1.08);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.082, 0.56, 9), skinMat);
    upper.position.set(sx * 0.05, -0.28, 0.04);
    upper.rotation.z = sx * 0.14;
    upper.castShadow = true;
    addOutline(upper, 1.08);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 9, 8), skinMat);
    hand.position.set(sx * 0.09, -0.58, 0.07);
    hand.castShadow = true;
    addOutline(hand, 1.1);

    arm.add(shoulder, upper, hand);
    return arm;
  };
  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  // ---- HEAD, THICK BEARD, MOUSTACHE, SUNGLASSES, BACKWARDS CAP & CIGARETTE ----
  const head = new THREE.Group();
  head.position.set(0, 1.88, 0.02);

  // Expressive slightly oval street-hero head
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), skinMat);
  skull.scale.set(1.04, 1.05, 0.96);
  skull.castShadow = true;
  addOutline(skull, 1.05);
  head.add(skull);

  // Ears
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
    ear.position.set(sx * 0.31, 0.0, 0.02);
    addOutline(ear, 1.12);
    head.add(ear);
  }

  // Thick black beard wrapping lower jaw & chin!
  const beard = new THREE.Mesh(
    new THREE.SphereGeometry(0.315, 14, 10, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
    hairMat
  );
  beard.scale.set(1.06, 1.08, 1.02);
  beard.position.set(0, -0.04, 0.05);
  beard.castShadow = true;
  addOutline(beard, 1.05);
  head.add(beard);

  // Bold sculpted moustache above grin!
  const stacheL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.065), hairMat);
  stacheL.position.set(-0.07, -0.09, 0.3);
  stacheL.rotation.z = 0.14;
  const stacheR = stacheL.clone();
  stacheR.position.x = 0.07;
  stacheR.rotation.z = -0.14;
  head.add(stacheL, stacheR);

  // Confident grin peeking under moustache
  const smile = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.03), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  smile.position.set(0, -0.145, 0.315);
  head.add(smile);

  // Nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), skinMat);
  nose.scale.set(0.95, 1.1, 1.15);
  nose.position.set(0, -0.01, 0.31);
  addOutline(nose, 1.1);
  head.add(nose);

  // Expressive eyebrows (visible peeking above sunglasses when shocked!)
  const browGeo = new THREE.BoxGeometry(0.16, 0.04, 0.04);
  const leftBrow = new THREE.Group();
  leftBrow.position.set(-0.11, 0.14, 0.29);
  leftBrow.add(new THREE.Mesh(browGeo, inkMat));
  const rightBrow = new THREE.Group();
  rightBrow.position.set(0.11, 0.14, 0.29);
  rightBrow.add(new THREE.Mesh(browGeo, inkMat));
  head.add(leftBrow, rightBrow);

  // Black sunglasses (animated adjustment!)
  const sunglasses = new THREE.Group();
  sunglasses.position.set(0, 0.065, 0.3);
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.15, metalness: 0.85 });
  for (const sx of [-1, 1]) {
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.125, 0.045), lensMat);
    lens.position.x = sx * 0.11;
    addOutline(lens, 1.08);
    sunglasses.add(lens);

    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.28), inkMat);
    temple.position.set(sx * 0.21, 0.02, -0.14);
    sunglasses.add(temple);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.04), inkMat);
  bridge.position.y = 0.03;
  sunglasses.add(bridge);
  head.add(sunglasses);

  // ---- BLACK BASEBALL CAP WORN BACKWARDS (brim pointing -Z!) ----
  const capDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.328, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    capMat
  );
  capDome.scale.set(1.06, 0.96, 1.02);
  capDome.position.set(0, 0.1, -0.01);
  capDome.castShadow = true;
  addOutline(capDome, 1.05);
  head.add(capDome);

  // Top cap button
  const capBtn = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), capMat);
  capBtn.position.set(0, 0.42, -0.01);
  head.add(capBtn);

  // Backwards curved brim pointing cleanly behind the head (-Z)!
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.036, 0.28), capMat);
  brim.position.set(0, 0.11, -0.34);
  brim.rotation.x = 0.16;
  brim.castShadow = true;
  addOutline(brim, 1.07);
  head.add(brim);

  // Front cutout arch strap (classic backwards-cap giveaway!)
  const backStrap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.038, 0.03), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
  backStrap.position.set(0, 0.125, 0.305);
  head.add(backStrap);

  // ---- CIGARETTE IN MOUTH WITH SUBTLE SMOKE WISPS ----
  const cigarette = new THREE.Group();
  cigarette.position.set(0.11, -0.14, 0.33);
  cigarette.rotation.set(0.18, 0.25, -0.16);
  const filter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.06, 6).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xd97706 })
  );
  const paper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.14, 6).rotateX(Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc })
  );
  paper.position.z = 0.095;
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0xf97316 })
  );
  ember.position.z = 0.17;
  // Brief warm spark/glow flare used while lighting the cigarette in Shot 01
  const lighterSpark = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9 })
  );
  lighterSpark.position.z = 0.19;
  lighterSpark.visible = false;
  cigarette.add(filter, paper, ember, lighterSpark);
  head.add(cigarette);

  // 3 lightweight rising smoke puff spheres attached cleanly above ember
  const smokePuffs: THREE.Mesh[] = [];
  const smokeMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.45,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.038 + i * 0.016, 7, 7), smokeMat.clone());
    puff.position.set(0.14, -0.02 + i * 0.1, 0.46);
    head.add(puff);
    smokePuffs.push(puff);
  }

  // ---- COMIC RED/GOLD "!" SURPRISE EXCLAMATION ----
  const exclaim = new THREE.Group();
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.52, 0.13),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  bar.position.y = 0.34;
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  exclaim.add(bar, dot);
  exclaim.position.set(0, 0.65, 0);
  exclaim.visible = false;
  head.add(exclaim);

  // ---- 3D BINOCULARS (cleanly sized & rigged to lift right to EYE level!) ----
  const binoculars = new THREE.Group();
  const tubeGeo = new THREE.CylinderGeometry(0.075, 0.092, 0.28, 10).rotateX(Math.PI / 2);
  const bMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.65 });
  const tL = new THREE.Mesh(tubeGeo, bMat);
  tL.position.x = -0.1;
  const tR = new THREE.Mesh(tubeGeo, bMat);
  tR.position.x = 0.1;
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const rL = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 12), rimMat);
  rL.position.set(-0.1, 0, 0.14);
  const rR = rL.clone();
  rR.position.x = 0.1;
  binoculars.add(tL, tR, rL, rR);
  binoculars.position.set(0, 1.38, 0.36);
  body.add(binoculars);

  body.add(leftLeg, rightLeg, leftArm, rightArm, head);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    lungi,
    sunglasses,
    binoculars,
    cigarette,
    lighterSpark,
    smokePuffs,
    leftBrow,
    rightBrow,
    exclaim,
    dispose: () => {
      disposableTextures.forEach((t) => t.dispose());
    },
  };
}
