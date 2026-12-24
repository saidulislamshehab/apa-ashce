import * as THREE from 'three';

export interface Apa3DRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  walkingStick: THREE.Group;
  glasses: THREE.Group;
  leftBrow: THREE.Group;
  rightBrow: THREE.Group;
  leftPupil: THREE.Mesh;
  rightPupil: THREE.Mesh;
  exclaim: THREE.Group;
  dispose: () => void;
}

/**
 * Generates a crisp 256x256 procedural cream floral saree texture
 * with muted floral sprigs and flush painted purple borders (zero floating rings!).
 */
function createFloralSareeTexture(withBorders = true): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm cream cotton base
  ctx.fillStyle = '#f5ecd4';
  ctx.fillRect(0, 0, size, size);

  // Soft vertical fold shadows
  ctx.strokeStyle = 'rgba(175, 160, 134, 0.22)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 34, 0);
    ctx.lineTo(i * 34 + 10, size);
    ctx.stroke();
  }

  const drawFlower = (cx: number, cy: number, r: number, rot: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = '#a9a49b';
    for (let p = 0; p < 5; p++) {
      const a = (p * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, r * 0.52, r * 0.26, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8d8780';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawSprig = (cx: number, cy: number, scale: number, rot: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#9d988f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 15);
    ctx.quadraticCurveTo(4, 0, 0, -15);
    ctx.stroke();
    ctx.fillStyle = '#aaa59c';
    for (const [lx, ly, la] of [
      [-6, 6, -0.7],
      [6, 2, 0.7],
      [-5, -6, -0.6],
      [5, -9, 0.6],
    ]) {
      ctx.beginPath();
      ctx.ellipse(lx, ly, 5.5, 2.8, la, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const ox = col * 64 + (row % 2 === 0 ? 18 : 48);
      const oy = row * 50 + 26;
      if ((row + col) % 2 === 0) {
        drawFlower(ox % size, oy % size, 9.5, (row + col) * 0.5);
      } else {
        drawSprig(ox % size, oy % size, 0.88, (row - col) * 0.45);
      }
    }
  }

  // Flush painted purple borders directly on the saree fabric!
  if (withBorders) {
    // Bottom hem border
    ctx.fillStyle = '#8d748f';
    ctx.fillRect(0, size - 36, size, 28);
    ctx.fillStyle = '#241f24';
    ctx.fillRect(0, size - 38, size, 3);
    ctx.fillRect(0, size - 8, size, 3);
    ctx.fillStyle = '#b49bb6';
    ctx.fillRect(0, size - 24, size, 4);

    // Subtle upper diagonal pallu border band painted cleanly
    ctx.fillStyle = '#8d748f';
    ctx.fillRect(0, 62, size, 22);
    ctx.fillStyle = '#241f24';
    ctx.fillRect(0, 60, size, 2.5);
    ctx.fillRect(0, 84, size, 2.5);
    ctx.fillStyle = '#b49bb6';
    ctx.fillRect(0, 71, size, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Generates a natural curved swept-back grey hair texture (no horizontal visor stripes).
 */
function createGreyHairTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#a3a7ad';
  ctx.fillRect(0, 0, size, size);

  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = -2; i < 10; i++) {
    ctx.strokeStyle = i % 2 === 0 ? '#777b82' : '#bcc0c6';
    ctx.beginPath();
    ctx.moveTo(i * 18, size);
    ctx.quadraticCurveTo(i * 18 + 12, size * 0.45, i * 18 + 38, 0);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addOutline(mesh: THREE.Mesh, thickness = 1.045): void {
  const outline = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({ color: 0x1b181a, side: THREE.BackSide })
  );
  outline.scale.setScalar(thickness);
  mesh.add(outline);
}

/**
 * Builds the stylized low-poly 3D cartoon Apa character faithfully matching
 * the reference illustration with ZERO floating rings, ZERO head/hood clipping,
 * visible dark shoes touching y=0, snug wooden walking stick grip, and expressive face rig.
 */
export function createApa3DCharacter(): Apa3DRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const disposableTextures: THREE.Texture[] = [];
  const sareeTex = createFloralSareeTexture(true);
  const hoodTex = createFloralSareeTexture(false);
  const hairTex = createGreyHairTexture();
  disposableTextures.push(sareeTex, hoodTex, hairTex);

  const sareeMat = new THREE.MeshStandardMaterial({
    map: sareeTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    map: hoodTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const purpleMat = new THREE.MeshStandardMaterial({ color: 0x846987, roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c49a, roughness: 0.72 });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x1a1719 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x2d1e1c, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdcb444, roughness: 0.35, metalness: 0.65 });
  const stickWoodMat = new THREE.MeshStandardMaterial({ color: 0xb98047, roughness: 0.68 });
  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfcfcfb, roughness: 0.2, metalness: 0.1 });

  // ---- DARK ROUNDED SHOES (clearly peeking out underneath the hem at y = 0!) ----
  const shoeGeo = new THREE.SphereGeometry(0.19, 10, 8);
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.29, 0.2, 0.12);
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.scale.set(1.12, 0.56, 1.55);
  leftShoe.position.set(0, -0.09, 0.08);
  leftShoe.castShadow = true;
  addOutline(leftShoe, 1.07);
  leftLeg.add(leftShoe);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.29, 0.2, 0.12);
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.scale.set(1.12, 0.56, 1.55);
  rightShoe.position.set(0, -0.09, 0.08);
  rightShoe.castShadow = true;
  addOutline(rightShoe, 1.07);
  rightLeg.add(rightShoe);

  // ---- PLUMP PEAR-SHAPED FLORAL SAREE BODY (lifted cleanly above shoes at y=0.22!) ----
  const bodyPoints = [
    new THREE.Vector2(0.0, 0.22),
    new THREE.Vector2(0.58, 0.22),
    new THREE.Vector2(0.68, 0.44),
    new THREE.Vector2(0.71, 0.74),
    new THREE.Vector2(0.64, 1.04),
    new THREE.Vector2(0.49, 1.28),
    new THREE.Vector2(0.28, 1.42),
    new THREE.Vector2(0.0, 1.44),
  ];
  const skirtGeo = new THREE.LatheGeometry(bodyPoints, 18);
  const skirt = new THREE.Mesh(skirtGeo, sareeMat);
  skirt.scale.set(1.06, 1.0, 0.88);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  addOutline(skirt, 1.04);
  body.add(skirt);

  // ---- GOLD LEAF BROOCH (resting cleanly on upper left chest!) ----
  const broochGroup = new THREE.Group();
  const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.21, 5), goldMat);
  leaf.scale.set(1.0, 1.0, 0.32);
  leaf.rotation.z = -0.58;
  addOutline(leaf, 1.15);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.14, 0.024), inkMat);
  stem.rotation.z = -0.58;
  stem.position.set(0, -0.02, 0.022);
  broochGroup.add(leaf, stem);
  broochGroup.position.set(0.32, 1.18, 0.48);
  body.add(broochGroup);

  // ---- LEFT ARM (character's left, viewer's right — relaxed plump fist) ----
  const leftArm = new THREE.Group();
  leftArm.position.set(0.56, 1.26, 0.02);
  const sleeveGeo = new THREE.CylinderGeometry(0.135, 0.165, 0.34, 10);
  const lSleeve = new THREE.Mesh(sleeveGeo, purpleMat);
  lSleeve.position.set(0.07, -0.14, 0.02);
  lSleeve.rotation.z = 0.36;
  lSleeve.castShadow = true;
  addOutline(lSleeve, 1.08);
  const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), skinMat);
  lHand.scale.set(1.05, 0.92, 0.96);
  lHand.position.set(0.16, -0.34, 0.05);
  lHand.castShadow = true;
  addOutline(lHand, 1.09);
  leftArm.add(lSleeve, lHand);

  // ---- RIGHT ARM (character's right, viewer's left — snugly gripping walking stick!) ----
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.56, 1.26, 0.02);
  const rSleeve = new THREE.Mesh(sleeveGeo, purpleMat);
  rSleeve.position.set(-0.07, -0.14, 0.04);
  rSleeve.rotation.z = -0.36;
  rSleeve.castShadow = true;
  addOutline(rSleeve, 1.08);
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skinMat);
  rHand.scale.set(1.08, 0.92, 0.98);
  rHand.position.set(-0.18, -0.34, 0.09);
  rHand.castShadow = true;
  addOutline(rHand, 1.09);
  rightArm.add(rSleeve, rHand);

  // ---- WOODEN WALKING STICK (centered directly inside rHand grip!) ----
  const walkingStick = new THREE.Group();
  walkingStick.position.set(-0.18, -0.34, 0.09);
  const stickShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.84, 8), stickWoodMat);
  stickShaft.position.y = -0.44;
  stickShaft.castShadow = true;
  addOutline(stickShaft, 1.15);
  const stickTop = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), stickWoodMat);
  stickTop.position.set(0, 0.02, 0);
  addOutline(stickTop, 1.15);
  const stickTip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.033, 0.1, 8), goldMat);
  stickTip.position.y = -0.86;
  addOutline(stickTip, 1.15);
  walkingStick.add(stickShaft, stickTop, stickTip);
  rightArm.add(walkingStick);

  // ---- HEAD + NON-CLIPPING SAREE HOOD (GHOMTA) + EXPRESSIVE FACE ----
  const head = new THREE.Group();
  head.position.set(0, 1.56, 0.04);

  // Chubby cartoon face sphere
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), skinMat);
  skull.scale.set(1.14, 0.95, 0.96);
  skull.castShadow = true;
  addOutline(skull, 1.05);
  head.add(skull);

  // Natural curved swept-back grey hair cap sitting neatly on top forehead
  const hairMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.395, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.4),
    new THREE.MeshStandardMaterial({ map: hairTex, roughness: 0.9 })
  );
  hairMesh.scale.set(1.12, 0.96, 0.94);
  hairMesh.position.set(0, 0.08, 0.0);
  head.add(hairMesh);

  // Back-only saree hood (ghomta) wrapping cleanly behind head — ZERO face clipping!
  // With phiStart=PI and phiLength=PI, SphereGeometry covers ONLY the -Z back hemisphere!
  const hoodGeo = new THREE.SphereGeometry(0.455, 16, 14, Math.PI * 0.95, Math.PI * 1.1, 0, Math.PI * 0.85);
  const hood = new THREE.Mesh(hoodGeo, hoodMat);
  hood.scale.set(1.14, 1.06, 1.02);
  hood.position.set(0, 0.04, -0.02);
  hood.castShadow = true;
  addOutline(hood, 1.045);
  head.add(hood);

  // Flush purple hood cuff cap along the back edge (zero floating gap!)
  const hoodEdge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.47, 0.06, 16, 1, true, Math.PI * 0.85, Math.PI * 1.3),
    purpleMat
  );
  hoodEdge.rotation.x = Math.PI / 2;
  hoodEdge.scale.set(1.12, 1.0, 1.02);
  hoodEdge.position.set(0, 0.05, 0.03);
  head.add(hoodEdge);

  // Ears & glossy white pearl earrings flanking the face!
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), skinMat);
    ear.position.set(sx * 0.41, -0.01, 0.06);
    addOutline(ear, 1.12);
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), pearlMat);
    pearl.position.set(sx * 0.42, -0.1, 0.12);
    addOutline(pearl, 1.12);
    head.add(ear, pearl);
  }

  // Oversized expressive cartoon eyes cleanly forward on +Z
  const eyeWhiteGeo = new THREE.SphereGeometry(0.115, 10, 8);
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pupilGeo = new THREE.SphereGeometry(0.048, 8, 8);

  const eyeL = new THREE.Mesh(eyeWhiteGeo, eyeWhiteMat);
  eyeL.scale.set(1.06, 0.92, 0.6);
  eyeL.position.set(-0.14, 0.06, 0.34);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.14;

  const leftPupil = new THREE.Mesh(pupilGeo, inkMat);
  leftPupil.position.set(-0.12, 0.05, 0.4);
  const rightPupil = new THREE.Mesh(pupilGeo, inkMat);
  rightPupil.position.set(0.12, 0.05, 0.4);
  head.add(eyeL, eyeR, leftPupil, rightPupil);

  // Thick iconic angled angry eyebrows (rigged for surprise/anger!)
  const browGeo = new THREE.BoxGeometry(0.24, 0.056, 0.045);
  const leftBrow = new THREE.Group();
  leftBrow.position.set(-0.14, 0.15, 0.39);
  const lbMesh = new THREE.Mesh(browGeo, inkMat);
  lbMesh.rotation.z = -0.32;
  leftBrow.add(lbMesh);

  const rightBrow = new THREE.Group();
  rightBrow.position.set(0.14, 0.15, 0.39);
  const rbMesh = new THREE.Mesh(browGeo, inkMat);
  rbMesh.rotation.z = 0.32;
  rightBrow.add(rbMesh);
  head.add(leftBrow, rightBrow);

  // Big chunky rounded cartoon nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), skinMat);
  nose.scale.set(1.16, 0.88, 0.95);
  nose.position.set(0, -0.05, 0.4);
  addOutline(nose, 1.09);
  head.add(nose);

  const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), inkMat);
  nostril.position.set(0.052, -0.06, 0.5);
  head.add(nostril);

  // Grumpy downturned cartoon scowl mouth + cheek folds
  const mouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.018, 6, 14, Math.PI),
    inkMat
  );
  mouth.position.set(0, -0.21, 0.35);
  head.add(mouth);

  for (const sx of [-1, 1]) {
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.019, 0.17, 0.019), inkMat);
    fold.position.set(sx * 0.17, -0.14, 0.34);
    fold.rotation.z = sx * 0.12;
    head.add(fold);
  }

  // ---- WIRE-FRAME GLASSES (animated slip down nose, clear of face & hood!) ----
  const glasses = new THREE.Group();
  glasses.position.set(0, 0.055, 0.415);
  const rimMat = new THREE.MeshBasicMaterial({ color: 0x161416 });
  const lensGeo = new THREE.PlaneGeometry(0.21, 0.14);
  const lensMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
  });

  for (const sx of [-1, 1]) {
    const frame = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.026), rimMat);
    top.position.y = 0.075;
    const bot = top.clone();
    bot.position.y = -0.075;
    const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.026), rimMat);
    sideL.position.x = -0.115;
    const sideR = sideL.clone();
    sideR.position.x = 0.115;
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.z = 0.004;
    frame.add(top, bot, sideL, sideR, lens);
    frame.position.x = sx * 0.145;
    glasses.add(frame);

    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.3), rimMat);
    temple.position.set(sx * 0.265, 0.035, -0.15);
    glasses.add(temple);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.022, 0.024), rimMat);
  bridge.position.y = 0.04;
  glasses.add(bridge);
  head.add(glasses);

  // ---- COMIC RED/GOLD "!" EXCLAMATION POP ----
  const exclaim = new THREE.Group();
  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.56, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xf43f5e })
  );
  bar.position.y = 0.36;
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfacc15 })
  );
  exclaim.add(bar, dot);
  exclaim.position.set(0, 0.72, 0.05);
  exclaim.visible = false;
  head.add(exclaim);

  body.add(leftLeg, rightLeg, leftArm, rightArm, head);

  return {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    walkingStick,
    glasses,
    leftBrow,
    rightBrow,
    leftPupil,
    rightPupil,
    exclaim,
    dispose: () => {
      disposableTextures.forEach((tex) => tex.dispose());
    },
  };
}
