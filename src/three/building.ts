import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { DESKS, ROOMS, WALL_SEGMENTS } from '../architecture/floorplan';
import { TextureLibrary } from './textures';

export interface BuildingSceneResult {
  root: THREE.Group;
  dispose: () => void;
}

// Curved 3D arched pinnate palm frond geometry (deformed cleanly along parabolic arc)
function createArchedFrondGeometry(width: number, length: number, droop: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 2, 7);
  geo.translate(0, length / 2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / length));
    const x = pos.getX(i);
    // Gentle forward arch + slight V-fold across leaflet width
    const zArch = Math.pow(t, 1.55) * droop;
    const yLift = y * (1 - 0.16 * t * t);
    const vFold = Math.abs(x) * 0.18;
    pos.setY(i, yLift - vFold * 0.4);
    pos.setZ(i, zArch + vFold);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBotanicalPalm(
  height: number,
  potMat: THREE.Material,
  soilMat: THREE.Material,
  frondMatA: THREE.Material,
  frondMatB: THREE.Material,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const plant = new THREE.Group();

  // Sleek glossy white tapered architectural ceramic planter
  const potH = height * 0.35;
  const botR = height * 0.086;
  const topR = height * 0.132;
  const potPoints = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(botR, 0),
    new THREE.Vector2(botR * 1.14, potH * 0.45),
    new THREE.Vector2(topR, potH * 0.96),
    new THREE.Vector2(topR * 0.95, potH),
    new THREE.Vector2(topR * 0.86, potH * 0.94),
    new THREE.Vector2(0, potH * 0.94),
  ];
  const potGeo = new THREE.LatheGeometry(potPoints, 18);
  disposables.push(potGeo);
  const pot = new THREE.Mesh(potGeo, potMat);
  pot.castShadow = true;
  pot.receiveShadow = true;
  plant.add(pot);

  const soilGeo = new THREE.CircleGeometry(topR * 0.86, 16);
  disposables.push(soilGeo);
  const soil = new THREE.Mesh(soilGeo, soilMat);
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = potH * 0.945;
  plant.add(soil);

  // Two tiers of multi-angled pinnate fronds with realistic alpha-cutout blades
  const innerLen = height * 0.68;
  const outerLen = height * 0.56;
  const innerGeo = createArchedFrondGeometry(innerLen * 0.52, innerLen, innerLen * 0.28);
  const outerGeo = createArchedFrondGeometry(outerLen * 0.56, outerLen, outerLen * 0.48);
  disposables.push(innerGeo, outerGeo);

  // Inner upright fountain fronds (6)
  for (let i = 0; i < 6; i++) {
    const yaw = (i / 6) * Math.PI * 2 + 0.2;
    const frond = new THREE.Mesh(innerGeo, i % 2 === 0 ? frondMatA : frondMatB);
    frond.position.set(Math.cos(yaw) * topR * 0.18, potH * 0.9, Math.sin(yaw) * topR * 0.18);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = yaw;
    frond.rotation.x = 0.16 + (i % 2) * 0.08;
    plant.add(frond);
  }

  // Outer gracefully arching canopy fronds (10)
  for (let i = 0; i < 10; i++) {
    const yaw = (i / 10) * Math.PI * 2 + 0.11;
    const frond = new THREE.Mesh(outerGeo, i % 2 === 0 ? frondMatB : frondMatA);
    frond.position.set(Math.cos(yaw) * topR * 0.34, potH * 0.88, Math.sin(yaw) * topR * 0.34);
    frond.rotation.order = 'YXZ';
    frond.rotation.y = yaw;
    frond.rotation.x = 0.44 + (i % 3) * 0.11;
    plant.add(frond);
  }

  return plant;
}

function createTrailingIvyCluster(
  potMat: THREE.Material,
  ivyMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.13, 12), potMat);
  pot.position.y = 0.065;
  g.add(pot);

  // Two cascading draped ivy curtains + top crown foliage
  const topCrown = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.24), ivyMat);
  topCrown.position.set(0, 0.16, 0.04);
  topCrown.rotation.x = -0.35;
  g.add(topCrown);

  for (const [ox, rotY] of [
    [-0.03, -0.18],
    [0.03, 0.18],
  ]) {
    const drape = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.36), ivyMat);
    drape.position.set(ox, -0.02, 0.095);
    drape.rotation.set(-0.08, rotY, 0);
    g.add(drape);
  }
  return g;
}

function createArmchair(fabricMat: THREE.Material, woodMat: THREE.Material): THREE.Group {
  const chair = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.12, 0.82), woodMat);
  base.position.y = 0.1;
  chair.add(base);

  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.74), fabricMat);
  cushion.position.set(0, 0.27, 0.02);
  cushion.castShadow = true;
  chair.add(cushion);

  const back = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.18), fabricMat);
  back.position.set(0, 0.52, -0.32);
  back.castShadow = true;
  chair.add(back);

  for (const sx of [-0.36, 0.36]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.74), fabricMat);
    arm.position.set(sx, 0.42, 0);
    chair.add(arm);
  }
  return chair;
}

// Sleek Frameless Tempered Glass Door Leaf with Vertical Bronze Pull Handles (Zero Chunky Bars)
function createGlassDoorLeaf(
  width: number,
  height: number,
  glassMat: THREE.Material,
  bronzeMat: THREE.Material,
  swingAngle: number,
  hingeRight = false
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.rotation.y = swingAngle;

  const dir = hingeRight ? -1 : 1;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.06, 0.018), glassMat);
  leaf.position.set((dir * width) / 2, height / 2, 0);
  leaf.renderOrder = 3;
  pivot.add(leaf);

  // Subtle corner patch hinges only (no full-width dark steel bars)
  for (const py of [0.03, height - 0.03]) {
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.045, 0.028), bronzeMat);
    patch.position.set(dir * 0.04, py, 0);
    pivot.add(patch);
  }

  const handleX = dir * (width - 0.13);
  for (const hz of [0.042, -0.042]) {
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.02, 8), bronzeMat);
    handle.position.set(handleX, 1.15, hz);
    pivot.add(handle);
  }

  return pivot;
}

function createBinderRow(
  count: number,
  binderMat: THREE.Material,
  labelMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const bx = (i - (count - 1) / 2) * 0.082;
    const binder = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.27, 0.21), binderMat);
    binder.position.set(bx, 0.135, 0);
    g.add(binder);
    const spineLabel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.062, 0.01), labelMat);
    spineLabel.position.set(bx, 0.195, 0.107);
    g.add(spineLabel);
  }
  return g;
}

function createGoldTrophy(goldMat: THREE.Material, baseMat: THREE.Material): THREE.Group {
  const t = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.048, 0.086), baseMat);
  base.position.y = 0.024;
  t.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.085, 10), goldMat);
  stem.position.y = 0.086;
  t.add(stem);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.01, 8, 20), goldMat);
  ring.position.y = 0.185;
  t.add(ring);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.02, 0.085, 12), goldMat);
  cup.position.y = 0.175;
  t.add(cup);
  return t;
}

function createAiRobotFigurine(whiteMat: THREE.Material, darkMat: THREE.Material, glowMat: THREE.Material): THREE.Group {
  const bot = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.068, 0.12, 12), whiteMat);
  body.position.y = 0.06;
  bot.add(body);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.085), whiteMat);
  head.position.y = 0.165;
  bot.add(head);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.042, 0.015), darkMat);
  visor.position.set(0, 0.168, 0.042);
  bot.add(visor);
  for (const ex of [-0.02, 0.02]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), glowMat);
    eye.position.set(ex, 0.17, 0.05);
    bot.add(eye);
  }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.032, 6), darkMat);
  ant.position.y = 0.224;
  bot.add(ant);
  return bot;
}

function createDeskGlobe(goldMat: THREE.Material, globeMat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.025, 14), goldMat);
  base.position.y = 0.012;
  g.add(base);
  const arc = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.008, 8, 20, Math.PI), goldMat);
  arc.position.y = 0.13;
  arc.rotation.z = -Math.PI / 2;
  g.add(arc);
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), globeMat);
  sphere.position.y = 0.13;
  g.add(sphere);
  return g;
}

// Normal-Blended Amber Wall Halo (creates authentic golden backlit glow even on bright marble!)
function createAmberWallHalo(
  width: number,
  height: number,
  amberHaloTexture: THREE.Texture,
  opacity = 0.85
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: amberHaloTexture,
    transparent: true,
    opacity,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.renderOrder = 3;
  return mesh;
}

function createWarmAdditiveHalo(
  width: number,
  height: number,
  haloTexture: THREE.Texture,
  opacity = 0.48
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: haloTexture,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.renderOrder = 4;
  return mesh;
}

export function buildArchitecturalBuilding(
  textures: TextureLibrary,
  isSoftwareGl: boolean
): BuildingSceneResult {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // 1. Calibrated Architectural PBR Materials
  const marbleFloorMat = new THREE.MeshPhysicalMaterial({
    map: textures.marbleFloor,
    roughnessMap: textures.marbleRoughness,
    color: isSoftwareGl ? 0xefe6d8 : 0xe6dac9,
    roughness: isSoftwareGl ? 0.16 : 0.24,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.98,
    envMapIntensity: isSoftwareGl ? 1.25 : 1.0,
    transparent: !isSoftwareGl,
    opacity: isSoftwareGl ? 1.0 : 0.54, // Real-time mirror on GPU; instant opaque sheen on software WebGL
  });

  const marbleWallMat = new THREE.MeshStandardMaterial({
    map: textures.marbleWall,
    color: 0xefe7dc,
    roughness: 0.28,
    metalness: 0.03,
  });

  const marbleBackWallVrayMat = new THREE.MeshStandardMaterial({
    map: textures.marbleBackWallVray,
    color: 0xffffff, // Never darken pre-lit V-Ray wall lightmap!
    roughness: 0.34,
    metalness: 0.02,
  });

  const woodWalnutMat = new THREE.MeshStandardMaterial({
    map: textures.woodWalnut,
    color: 0xf2dfc9,
    roughness: 0.45,
    metalness: 0.05,
  });

  const woodSlatMat = new THREE.MeshStandardMaterial({
    map: textures.woodFlutedVertical,
    color: 0xe8d0b6,
    roughness: 0.42,
    metalness: 0.06,
  });

  const woodBackingMat = new THREE.MeshStandardMaterial({
    map: textures.woodFlutedVertical,
    color: 0xa48262,
    roughness: 0.56,
    metalness: 0.04,
  });

  const goldSlatMat = new THREE.MeshStandardMaterial({
    color: 0xd9a857,
    roughness: 0.22,
    metalness: 0.88,
  });

  // Sleek anodized warm architectural bronze (matches photos & video — never harsh flat black cage!)
  const bronzeFrameMat = new THREE.MeshStandardMaterial({
    color: 0x2c241d,
    roughness: 0.28,
    metalness: 0.72,
  });

  const blackSteelMat = new THREE.MeshStandardMaterial({
    color: 0x16171a,
    roughness: 0.3,
    metalness: 0.78,
  });

  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff5db,
    emissive: 0xffc66e,
    emissiveIntensity: 2.8,
    roughness: 0.14,
  });

  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xe3b458,
    emissive: 0x623d0d,
    emissiveIntensity: 0.48,
    roughness: 0.2,
    metalness: 0.92,
  });

  const rugMat = new THREE.MeshStandardMaterial({
    map: textures.rugWoven,
    color: 0xd8d1c7,
    roughness: 0.94,
    metalness: 0.0,
  });

  const pavilionGlassMat = new THREE.MeshPhysicalMaterial({
    map: textures.glassSheen,
    color: 0xeaf4fa,
    roughness: 0.04,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity: isSoftwareGl ? 0.2 : 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const curtainGlassMat = new THREE.MeshPhysicalMaterial({
    map: textures.glassSheen,
    color: 0xd2e6f2,
    roughness: 0.06,
    metalness: 0.1,
    transparent: true,
    opacity: isSoftwareGl ? 0.22 : 0.18,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const potMat = new THREE.MeshStandardMaterial({ color: 0xf4f1eb, roughness: 0.24 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x261e17, roughness: 0.94 });
  const frondMatA = new THREE.MeshStandardMaterial({
    map: textures.palmFrondAlpha,
    color: 0xf2faea,
    alphaTest: 0.34,
    roughness: 0.36,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const frondMatB = new THREE.MeshStandardMaterial({
    map: textures.palmFrondAlpha,
    color: 0xdcf0d4,
    alphaTest: 0.34,
    roughness: 0.4,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const ivyMat = new THREE.MeshStandardMaterial({
    map: textures.ivyLeafAlpha,
    color: 0xecf6e2,
    alphaTest: 0.34,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });

  const creamFabricMat = new THREE.MeshStandardMaterial({ color: 0xdbd1c4, roughness: 0.84 });
  const binderMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.52 });
  const labelMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.48 });
  const cubicleMat = new THREE.MeshStandardMaterial({ color: 0xdcd6cc, roughness: 0.78 });
  const ceilingMat = new THREE.MeshStandardMaterial({
    map: textures.ceilingVray,
    color: 0xffffff,
    roughness: 0.72,
    side: THREE.FrontSide,
  });
  const ceilingSoffitMat = new THREE.MeshStandardMaterial({
    color: 0xddd2c4,
    roughness: 0.74,
    side: THREE.FrontSide,
  });
  const shelfBackMat = new THREE.MeshStandardMaterial({
    map: textures.shelfBackGlow,
    color: 0xffffff,
    roughness: 0.58,
  });

  // 2. Real-Time Reflective Marble Atrium Floor (skip double-pass Reflector on software WebGL for instant first frame)
  if (!isSoftwareGl) {
    const mirror = new Reflector(new THREE.PlaneGeometry(54, 52), {
      clipBias: 0.003,
      textureWidth: 1024,
      textureHeight: 1024,
      color: 0xc2b39f,
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set(0, -0.004, 1.5);
    root.add(mirror);
    disposables.push(mirror);
  }

  const marbleFloor = new THREE.Mesh(new THREE.PlaneGeometry(54, 52), marbleFloorMat);
  marbleFloor.rotation.x = -Math.PI / 2;
  marbleFloor.position.set(0, 0.004, 1.5);
  marbleFloor.receiveShadow = true;
  root.add(marbleFloor);

  // Golden LED Perimeter Light Strips around all 9 Pavilions + Corridor Reflection Streaks (matches e921d60b!)
  const streakMat = new THREE.MeshBasicMaterial({
    map: textures.floorLightStreak,
    transparent: true,
    opacity: isSoftwareGl ? 0.16 : 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (const cx of [-7.25, 7.25]) {
    for (const lane of [-0.95, 0.95]) {
      const corrLine = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 40), streakMat);
      corrLine.rotation.x = -Math.PI / 2;
      corrLine.position.set(cx + lane, 0.011, 0.5);
      root.add(corrLine);
    }
  }
  const perimeterLedMat = new THREE.MeshBasicMaterial({
    color: 0xffe0a3,
    transparent: true,
    opacity: 0.88,
  });
  for (const room of ROOMS) {
    if (room.id === 'atrium') continue;
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const pad = 0.14;
    const rw = maxX - minX + pad * 2;
    const rd = maxZ - minZ + pad * 2;
    const rcx = (minX + maxX) / 2;
    const rcz = (minZ + maxZ) / 2;

    // 4 crisp golden LED floor strips framing every pavilion on the marble corridor floor
    for (const zEdge of [minZ - pad, maxZ + pad]) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(rw, 0.08), perimeterLedMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(rcx, 0.013, zEdge);
      root.add(bar);
    }
    for (const xEdge of [minX - pad, maxX + pad]) {
      const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.08, rd), perimeterLedMat);
      bar.rotation.x = -Math.PI / 2;
      bar.position.set(xEdge, 0.013, rcz);
      root.add(bar);
    }

    const thresholdGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(maxX - minX - 0.4, 1.8),
      streakMat
    );
    thresholdGlow.rotation.x = -Math.PI / 2;
    thresholdGlow.position.set(rcx, 0.012, maxZ + 0.85);
    root.add(thresholdGlow);
  }

  // 3. Exterior Architectural Sky Dome, Sunlit City Skyline & Terrace (clean airy daylight, no boxy slabs)
  const exteriorFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(220, 220),
    new THREE.MeshStandardMaterial({ color: 0xd7cfc4, roughness: 0.85 })
  );
  exteriorFloor.rotation.x = -Math.PI / 2;
  exteriorFloor.position.y = -0.06;
  root.add(exteriorFloor);

  const skyDome = new THREE.Mesh(
    new THREE.CylinderGeometry(96, 96, 64, 32, 1, true),
    new THREE.MeshBasicMaterial({ map: textures.skyBackdrop, side: THREE.BackSide, fog: false })
  );
  skyDome.position.set(0, 18, 0);
  root.add(skyDome);

  const skylineRing = new THREE.Mesh(
    new THREE.CylinderGeometry(84, 84, 28, 32, 1, true),
    new THREE.MeshBasicMaterial({
      map: textures.citySkyline,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.72,
      fog: false,
    })
  );
  skylineRing.position.set(0, 10, 0);
  root.add(skylineRing);

  for (const [colX, colZ] of [
    [-24.2, -20.5],
    [24.2, -20.5],
    [-24.2, 22.8],
    [24.2, 22.8],
  ]) {
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.95, 7.2, 0.95), marbleWallMat);
    pier.position.set(colX, 3.6, colZ);
    root.add(pier);
  }

  // 4. Single-Sided V-Sloped Coffered Corridor Ceiling (vid-2.jpg & vid-3.jpg match, FrontSide facing -Y)
  const atriumUpperCeiling = new THREE.Mesh(new THREE.PlaneGeometry(52, 46), ceilingMat);
  atriumUpperCeiling.rotation.x = Math.PI / 2;
  atriumUpperCeiling.position.set(0, 4.95, 1.0);
  root.add(atriumUpperCeiling);

  for (const [sx, sy, sz, sw, sd] of [
    [-14.5, 4.46, 0.75, 11.2, 43],
    [0, 4.46, 0.75, 11.2, 43],
    [14.5, 4.46, 0.75, 11.2, 43],
  ]) {
    const soffit = new THREE.Mesh(new THREE.PlaneGeometry(sw, sd), ceilingSoffitMat);
    soffit.rotation.x = Math.PI / 2;
    soffit.position.set(sx, sy, sz);
    root.add(soffit);
  }

  for (const cx of [-7.25, 7.25]) {
    // Angled V-cove sloped cheeks + twin continuous warm LED light ribbons
    for (const side of [-1, 1]) {
      const coveCheek = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 41), ceilingSoffitMat);
      coveCheek.rotation.order = 'XYZ';
      coveCheek.rotation.x = Math.PI / 2;
      coveCheek.rotation.y = side * -0.45;
      coveCheek.position.set(cx + side * 1.48, 4.66, 0.5);
      root.add(coveCheek);

      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 41), warmLedMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(cx + side * 1.12, 4.86, 0.5);
      root.add(strip);

      const halo = createWarmAdditiveHalo(0.85, 41, textures.glowHalo, 0.34);
      halo.rotation.x = Math.PI / 2;
      halo.position.set(cx + side * 1.12, 4.82, 0.5);
      root.add(halo);
    }

    // Smooth central corridor spine with recessed circular LED pot-lights
    const centerSpine = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 41), ceilingMat);
    centerSpine.rotation.x = Math.PI / 2;
    centerSpine.position.set(cx, 4.86, 0.5);
    root.add(centerSpine);

    for (let sz = -17; sz <= 21; sz += 3.6) {
      const trim = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.145, 16), bronzeFrameMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.set(cx, 4.845, sz);
      root.add(trim);

      const puck = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), warmLedMat);
      puck.rotation.x = Math.PI / 2;
      puck.position.set(cx, 4.848, sz);
      root.add(puck);

      const puckBloom = createWarmAdditiveHalo(0.9, 0.9, textures.glowHalo, 0.32);
      puckBloom.rotation.x = Math.PI / 2;
      puckBloom.position.set(cx, 4.835, sz);
      root.add(puckBloom);
    }
  }

  for (const tz of [-5.75, 5.75, 18.2]) {
    const tStrip = new THREE.Mesh(new THREE.PlaneGeometry(44, 0.16), warmLedMat);
    tStrip.rotation.x = Math.PI / 2;
    tStrip.position.set(0, 4.86, tz);
    root.add(tStrip);
  }

  // 5. Far Corridor Architectural Vista Bays (z = -20.2 at x = ±7.25 matching vid-2.jpg & vid-3.jpg)
  for (const vx of [-7.25, 7.25]) {
    const vistaGroup = new THREE.Group();
    vistaGroup.position.set(vx, 0, -20.2);

    for (const sx of [-1.42, 1.42]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.55, 0.16), woodSlatMat);
      pilaster.position.set(sx, 1.775, 0);
      vistaGroup.add(pilaster);
      const vLed = new THREE.Mesh(new THREE.BoxGeometry(0.035, 3.45, 0.04), warmLedMat);
      vLed.position.set(sx - Math.sign(sx) * 0.28, 1.75, 0.09);
      vistaGroup.add(vLed);
    }
    const vistaMarble = new THREE.Mesh(new THREE.BoxGeometry(2.3, 3.45, 0.12), marbleBackWallVrayMat);
    vistaMarble.position.set(0, 1.725, 0);
    vistaGroup.add(vistaMarble);

    const vistaHalo = createAmberWallHalo(2.9, 1.1, textures.amberWallHalo, 0.85);
    vistaHalo.position.set(0, 2.55, 0.075);
    vistaGroup.add(vistaHalo);

    const vistaSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.5, 0.06),
      new THREE.MeshStandardMaterial({
        map: textures.pavilionSigns.reception,
        emissive: 0xffd594,
        emissiveMap: textures.pavilionSigns.reception,
        emissiveIntensity: 0.82,
        roughness: 0.3,
      })
    );
    vistaSign.position.set(0, 2.55, 0.1);
    vistaGroup.add(vistaSign);

    const vistaDesk = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.8, 0.5), woodWalnutMat);
    vistaDesk.position.set(0, 0.4, 0.45);
    vistaGroup.add(vistaDesk);
    const vistaDeskMarble = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.68, 0.05), marbleWallMat);
    vistaDeskMarble.position.set(0, 0.38, 0.7);
    vistaGroup.add(vistaDeskMarble);
    const vistaDeskLed = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.035, 0.04), warmLedMat);
    vistaDeskLed.position.set(0, 0.03, 0.71);
    vistaGroup.add(vistaDeskLed);

    const vistaPalm = createBotanicalPalm(1.7, potMat, soilMat, frondMatA, frondMatB, disposables);
    vistaPalm.position.set(-1.35, 0, 0.55);
    vistaGroup.add(vistaPalm);
    const vistaPalm2 = createBotanicalPalm(1.7, potMat, soilMat, frondMatA, frondMatB, disposables);
    vistaPalm2.position.set(1.35, 0, 0.55);
    vistaGroup.add(vistaPalm2);

    root.add(vistaGroup);
  }

  // Front Entrance Reception Desk & Welcome Portal (z = +21.3)
  const receptionGroup = new THREE.Group();
  receptionGroup.position.set(0, 0, 21.3);
  const recDesk = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.02, 0.78), woodWalnutMat);
  recDesk.position.set(0, 0.51, 0);
  recDesk.castShadow = true;
  receptionGroup.add(recDesk);
  const recMarbleFront = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.86, 0.05), marbleWallMat);
  recMarbleFront.position.set(0, 0.48, 0.4);
  receptionGroup.add(recMarbleFront);
  const recLed = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.045, 0.05), warmLedMat);
  recLed.position.set(0, 0.03, 0.41);
  receptionGroup.add(recLed);
  const recSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.62, 0.06),
    new THREE.MeshStandardMaterial({
      map: textures.pavilionSigns.reception,
      emissive: 0xffd594,
      emissiveMap: textures.pavilionSigns.reception,
      emissiveIntensity: 0.78,
      roughness: 0.32,
    })
  );
  recSign.position.set(0, 3.05, 1.25);
  receptionGroup.add(recSign);

  // Architectural Master 3x3 Directory Totem displaying the actual attached overview photo
  const texLoader = new THREE.TextureLoader();
  const masterPhotoTex = texLoader.load('/assets/aistudio/e921d60b-e265-47eb-97d9-22b7bab0f305_e4c3bb2f.jpeg');
  masterPhotoTex.colorSpace = THREE.SRGBColorSpace;
  disposables.push(masterPhotoTex);
  const totemFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.65, 0.08), bronzeFrameMat);
  totemFrame.position.set(3.45, 1.35, -0.35);
  totemFrame.rotation.y = -0.35;
  receptionGroup.add(totemFrame);
  const totemPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.35), woodWalnutMat);
  totemPedestal.position.set(3.45, 0.275, -0.35);
  totemPedestal.rotation.y = -0.35;
  receptionGroup.add(totemPedestal);
  const totemPhoto = new THREE.Mesh(
    new THREE.PlaneGeometry(2.22, 1.52),
    new THREE.MeshBasicMaterial({ map: masterPhotoTex })
  );
  totemPhoto.position.set(3.45 - Math.sin(0.35) * 0.045, 1.35, -0.35 + Math.cos(0.35) * 0.045);
  totemPhoto.rotation.y = -0.35;
  receptionGroup.add(totemPhoto);

  for (const px of [-2.2, 2.2]) {
    const p = createBotanicalPalm(1.75, potMat, soilMat, frondMatA, frondMatB, disposables);
    p.position.set(px, 0, 0.25);
    receptionGroup.add(p);
  }
  root.add(receptionGroup);

  // 6. Perimeter Curtain Walls & Ultra-Sleek Dark-Bronze Glass Pavilion Partitions
  for (const seg of WALL_SEGMENTS) {
    const dx = seg.x2 - seg.x1;
    const dz = seg.z2 - seg.z1;
    const length = Math.hypot(dx, dz);
    if (length < 0.05) continue;
    const cx = (seg.x1 + seg.x2) / 2;
    const cz = (seg.z1 + seg.z2) / 2;
    const angle = Math.atan2(dx, dz);

    const wallGroup = new THREE.Group();
    wallGroup.position.set(cx, 0, cz);
    wallGroup.rotation.y = angle;

    if (seg.kind === 'pavilion_back') {
      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(seg.thickness, seg.height, length),
        marbleBackWallVrayMat
      );
      backing.position.y = seg.height / 2;
      backing.castShadow = true;
      backing.receiveShadow = true;
      wallGroup.add(backing);

      // Rich walnut fluted vertical bands flanking the marble center wall + golden edge LEDs
      for (const side of [-1, 1]) {
        const bandCenter = side * (length * 0.365);
        const slatBacking = new THREE.Mesh(
          new THREE.BoxGeometry(seg.thickness + 0.02, seg.height - 0.06, 1.85),
          woodBackingMat
        );
        slatBacking.position.set(0, seg.height / 2, bandCenter);
        wallGroup.add(slatBacking);

        for (let s = -4; s <= 4; s++) {
          const slat = new THREE.Mesh(
            new THREE.BoxGeometry(seg.thickness + 0.055, seg.height - 0.06, 0.085),
            woodSlatMat
          );
          slat.position.set(0, seg.height / 2, bandCenter + s * 0.195);
          wallGroup.add(slat);
        }
        const vLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.032, seg.height - 0.12, 0.032),
          warmLedMat
        );
        vLed.position.set(seg.thickness * 0.56, seg.height / 2, side * (length * 0.25));
        wallGroup.add(vLed);

        const vAmber = createAmberWallHalo(0.55, seg.height - 0.1, textures.amberWallHalo, 0.55);
        vAmber.rotation.y = Math.PI / 2;
        vAmber.position.set(seg.thickness * 0.55, seg.height / 2, side * (length * 0.25));
        wallGroup.add(vAmber);
      }

      const coveTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.038, length - 0.16),
        warmLedMat
      );
      coveTop.position.set(seg.thickness * 0.56, seg.height - 0.08, 0);
      wallGroup.add(coveTop);
    } else {
      const isCurtain = seg.kind === 'curtain_glass';
      const panelMat = isCurtain ? curtainGlassMat : pavilionGlassMat;

      if (isCurtain && Math.abs(cx) > 22) {
        wallGroup.rotation.z = cx < 0 ? 0.075 : -0.075;
      }

      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, seg.height - 0.08, length - 0.02),
        panelMat
      );
      glass.position.y = seg.height / 2;
      glass.renderOrder = 2;
      wallGroup.add(glass);

      // Hairline dark-bronze perimeter channels (NO heavy black cage grid!)
      const bottomRail = new THREE.Mesh(
        new THREE.BoxGeometry(isCurtain ? 0.12 : 0.038, 0.032, length),
        bronzeFrameMat
      );
      bottomRail.position.y = 0.016;
      wallGroup.add(bottomRail);

      const topRail = new THREE.Mesh(
        new THREE.BoxGeometry(isCurtain ? 0.14 : 0.044, 0.042, length + 0.02),
        bronzeFrameMat
      );
      topRail.position.y = seg.height - 0.021;
      wallGroup.add(topRail);

      // Warm golden jewel-box floor rim light along pavilion glass edges (matches IMG_8835!)
      if (!isCurtain) {
        const floorLed = new THREE.Mesh(
          new THREE.BoxGeometry(0.022, 0.018, length - 0.08),
          warmLedMat
        );
        floorLed.position.set(0, 0.038, 0);
        wallGroup.add(floorLed);
      }

      // Slender warm-bronze mullions for curtain wall; clean end-posts only for interior glass pavilions
      if (isCurtain) {
        const postCount = Math.max(2, Math.round(length / 3.4) + 1);
        for (let i = 0; i < postCount; i++) {
          const t = i / (postCount - 1) - 0.5;
          const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.08, seg.height, 0.05),
            bronzeFrameMat
          );
          post.position.set(0, seg.height / 2, t * length);
          wallGroup.add(post);
        }
      } else {
        for (const endZ of [-length / 2, length / 2]) {
          const cornerPost = new THREE.Mesh(
            new THREE.BoxGeometry(0.042, seg.height, 0.042),
            bronzeFrameMat
          );
          cornerPost.position.set(0, seg.height / 2, endZ);
          wallGroup.add(cornerPost);
        }
      }
    }

    root.add(wallGroup);
  }

  // 7. Interior Details per Glass Pavilion (Exact Photo Fidelity)
  for (const room of ROOMS) {
    if (room.id === 'atrium') continue;

    const { minX, maxX, minZ, maxZ } = room.bounds;
    const roomW = maxX - minX;
    const roomD = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const interiorH = 3.35;

    // 7A. Interior Pavilion Plaster Ceiling & Perimeter Warm LED Cove (FrontSide facing -Y!)
    const roomCeil = new THREE.Mesh(new THREE.PlaneGeometry(roomW - 0.14, roomD - 0.14), ceilingMat);
    roomCeil.rotation.x = Math.PI / 2;
    roomCeil.position.set(cx, 3.33, cz);
    root.add(roomCeil);

    for (const [lw, ld, lx, lz] of [
      [roomW - 0.75, 0.06, cx, minZ + 0.38],
      [roomW - 0.75, 0.06, cx, maxZ - 0.38],
      [0.06, roomD - 0.75, minX + 0.38, cz],
      [0.06, roomD - 0.75, maxX - 0.38, cz],
    ]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(lw, ld), warmLedMat);
      strip.rotation.x = Math.PI / 2;
      strip.position.set(lx, 3.318, lz);
      root.add(strip);
    }

    // Subtle interior recessed ceiling spotlight pucks
    for (const px of [minX + roomW * 0.25, cx, maxX - roomW * 0.25]) {
      for (const pz of [minZ + 1.8, maxZ - 1.8]) {
        const puck = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), warmLedMat);
        puck.rotation.x = Math.PI / 2;
        puck.position.set(px, 3.315, pz);
        root.add(puck);
      }
    }

    // Luxury woven charcoal-taupe area rugs
    if (room.managerSplitX !== undefined) {
      const leftW = room.managerSplitX - minX - 0.55;
      const leftCx = (minX + room.managerSplitX) / 2;
      const mgrRug = new THREE.Mesh(new THREE.PlaneGeometry(leftW, roomD - 0.9), rugMat);
      mgrRug.rotation.x = -Math.PI / 2;
      mgrRug.position.set(leftCx, 0.018, cz + 0.05);
      mgrRug.receiveShadow = true;
      root.add(mgrRug);

      const rightW = maxX - room.managerSplitX - 0.7;
      const rightCx = (room.managerSplitX + maxX) / 2;
      const staffRug = new THREE.Mesh(new THREE.PlaneGeometry(rightW, roomD - 1.15), rugMat);
      staffRug.rotation.x = -Math.PI / 2;
      staffRug.position.set(rightCx, 0.018, cz + 0.1);
      staffRug.receiveShadow = true;
      root.add(staffRug);
    } else {
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(roomW - 0.85, roomD - 1.05), rugMat);
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(cx, 0.018, cz + 0.08);
      rug.receiveShadow = true;
      root.add(rug);
    }

    // Frameless tempered glass swinging doors angled outward toward corridor (zero occlusion inside doorway)
    const doorW = 0.9;
    const doorH = 2.66;
    const doorX = room.id === 'collections' ? cx - 1.5 : cx;
    const leftLeaf = createGlassDoorLeaf(doorW, doorH, pavilionGlassMat, bronzeFrameMat, -0.68, false);
    leftLeaf.position.set(doorX - doorW, 0, maxZ);
    root.add(leftLeaf);

    const rightLeaf = createGlassDoorLeaf(doorW, doorH, pavilionGlassMat, bronzeFrameMat, 0.68, true);
    rightLeaf.position.set(doorX + doorW, 0, maxZ);
    root.add(rightLeaf);

    if (room.managerSplitX !== undefined) {
      const splitLeaf = createGlassDoorLeaf(0.82, doorH, pavilionGlassMat, bronzeFrameMat, -0.28, false);
      splitLeaf.rotation.y = Math.PI / 2 - 0.28;
      splitLeaf.position.set(room.managerSplitX, 0, minZ + 4.3);
      root.add(splitLeaf);
    }

    // 7B. Exact Department Signage Placement (Single clean architectural sign per pavilion matching e921d60b)
    const signTex = textures.pavilionSigns[room.id];
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      emissive: 0xffd594,
      emissiveMap: signTex,
      emissiveIntensity: 0.78,
      roughness: 0.3,
      metalness: 0.12,
    });

    const isTransomSign = ['ceo', 'planning', 'financial', 'legal', 'analytics', 'tech_ai', 'collections'].includes(room.id);
    if (isTransomSign) {
      const signW = room.id === 'tech_ai' || room.id === 'planning' ? 5.2 : room.id === 'collections' ? 4.8 : 4.65;
      const signH = 0.56;
      const signY = 3.04;
      const signZ = maxZ + 0.03;
      const signX =
        (room.id === 'tech_ai' || room.id === 'planning') && room.managerSplitX !== undefined
          ? (room.managerSplitX + maxX) / 2
          : cx;

      const board = new THREE.Mesh(new THREE.BoxGeometry(signW, signH, 0.05), bronzeFrameMat);
      board.position.set(signX, signY, signZ);
      root.add(board);

      const face = new THREE.Mesh(new THREE.PlaneGeometry(signW - 0.06, signH - 0.06), signMat);
      face.position.set(signX, signY, signZ + 0.028);
      root.add(face);

      if (room.id === 'ceo') {
        for (const side of [-1, 1]) {
          for (let f = 0; f < 5; f++) {
            const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, signH, 0.055), goldSlatMat);
            slat.position.set(signX + side * (signW / 2 + 0.11 + f * 0.095), signY, signZ);
            root.add(slat);
          }
        }
      }
    }

    // Interior back-wall glowing sign for wall-sign departments & Collections feature wall
    if (['quality', 'cx', 'collections', 'financial'].includes(room.id)) {
      const boardW = room.id === 'collections' ? 4.4 : 4.25;
      const boardH = 0.62;
      const wallSignX =
        room.id === 'collections'
          ? cx - 1.15
          : room.managerSplitX !== undefined
          ? (room.managerSplitX + maxX) / 2
          : cx;
      const wallSignY = 2.66;
      const wallSignZ = minZ + 0.17;

      const amberHalo = createAmberWallHalo(boardW + 1.4, boardH + 0.85, textures.amberWallHalo, 0.88);
      amberHalo.position.set(wallSignX, wallSignY, wallSignZ - 0.015);
      root.add(amberHalo);

      const board = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, 0.05), blackSteelMat);
      board.position.set(wallSignX, wallSignY, wallSignZ);
      root.add(board);

      const face = new THREE.Mesh(new THREE.PlaneGeometry(boardW - 0.06, boardH - 0.06), signMat);
      face.position.set(wallSignX, wallSignY, wallSignZ + 0.028);
      root.add(face);
    }

    // Distinctive chamfered upper corner struts for CX pavilion (matching 50bc6340 & 870a4c1e)
    if (room.id === 'cx') {
      for (const side of [-1, 1]) {
        const chamfer = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), bronzeFrameMat);
        chamfer.position.set(side === -1 ? minX + 0.34 : maxX - 0.34, 3.05, maxZ);
        chamfer.rotation.z = side * 0.78;
        root.add(chamfer);
      }
    }

    // 7C. Open-Front Backlit Walnut Bookshelves + Warm Cubby Wash + Trailing Ivy
    const addOpenBookshelf = (bx: number, bz: number, shelfW: number, hasTrailingIvy = false) => {
      const shelfGroup = new THREE.Group();
      shelfGroup.position.set(bx, 0, bz);

      const shelfH = 2.95;
      const shelfD = 0.36;

      const backPanel = new THREE.Mesh(new THREE.BoxGeometry(shelfW, shelfH, 0.04), shelfBackMat);
      backPanel.position.set(0, shelfH / 2, -shelfD / 2 + 0.02);
      shelfGroup.add(backPanel);

      for (const sx of [-shelfW / 2 + 0.025, shelfW / 2 - 0.025]) {
        const upright = new THREE.Mesh(new THREE.BoxGeometry(0.05, shelfH, shelfD), woodWalnutMat);
        upright.position.set(sx, shelfH / 2, 0);
        shelfGroup.add(upright);
      }
      const topCrown = new THREE.Mesh(new THREE.BoxGeometry(shelfW, 0.05, shelfD), woodWalnutMat);
      topCrown.position.set(0, shelfH - 0.025, 0);
      shelfGroup.add(topCrown);

      const lowerCredenza = new THREE.Mesh(new THREE.BoxGeometry(shelfW - 0.08, 0.58, shelfD), woodWalnutMat);
      lowerCredenza.position.set(0, 0.29, 0);
      shelfGroup.add(lowerCredenza);

      const tierHeights = [0.62, 1.24, 1.86, 2.48];
      for (let ti = 0; ti < tierHeights.length; ti++) {
        const sy = tierHeights[ti];
        const plank = new THREE.Mesh(new THREE.BoxGeometry(shelfW - 0.08, 0.04, shelfD), woodWalnutMat);
        plank.position.set(0, sy, 0);
        shelfGroup.add(plank);

        const strip = new THREE.Mesh(new THREE.BoxGeometry(shelfW - 0.14, 0.022, 0.03), warmLedMat);
        strip.position.set(0, sy - 0.025, 0.12);
        shelfGroup.add(strip);

        if (ti < 3) {
          const binders = createBinderRow(4, binderMat, labelMat);
          binders.position.set(ti % 2 === 0 ? -shelfW * 0.22 : shelfW * 0.22, sy + 0.02, 0.02);
          shelfGroup.add(binders);

          if (hasTrailingIvy && ti === 2) {
            const ivy = createTrailingIvyCluster(potMat, ivyMat);
            ivy.position.set(shelfW * 0.24, sy + 0.02, 0.04);
            shelfGroup.add(ivy);
          } else {
            const trophy = createGoldTrophy(goldAccentMat, blackSteelMat);
            trophy.position.set(ti % 2 === 0 ? shelfW * 0.24 : -shelfW * 0.24, sy + 0.02, 0.04);
            shelfGroup.add(trophy);
          }
        }
      }

      root.add(shelfGroup);
    };

    const mgrCx = room.managerSplitX !== undefined ? (minX + room.managerSplitX) / 2 : cx;
    if (room.id === 'ceo') {
      addOpenBookshelf(minX + 2.0, minZ + 0.34, 1.35);
      addOpenBookshelf(maxX - 2.0, minZ + 0.34, 1.35);
    } else if (['planning', 'financial', 'legal', 'quality', 'cx', 'analytics', 'tech_ai'].includes(room.id)) {
      addOpenBookshelf(mgrCx + 1.15, minZ + 0.34, 1.15, room.id === 'quality' || room.id === 'cx');
      if (room.id === 'quality') {
        addOpenBookshelf(mgrCx - 0.55, minZ + 0.34, 1.05, false);
      }
      if (room.id === 'planning') {
        addOpenBookshelf(1.62, minZ + 0.34, 0.56, false);
        addOpenBookshelf(4.78, minZ + 0.34, 0.56, false);
      }
    }

    // 7D. Glowing Square Bronze-Walnut Wall Icon Plaques + Fluted Walnut Backing Panels
    const wallIconTex = textures.wallIcons[room.id];
    const iconPlaqueMat = new THREE.MeshStandardMaterial({
      map: wallIconTex,
      emissive: 0xffd082,
      emissiveMap: wallIconTex,
      emissiveIntensity: 0.78,
      roughness: 0.32,
    });
    const addWallIcon = (ix: number, iy: number, iz: number, size = 0.76, addWalnutPanel = false) => {
      if (addWalnutPanel) {
        const panelW = size * 1.9;
        const panelH = 1.95;
        const panel = new THREE.Mesh(new THREE.BoxGeometry(panelW, panelH, 0.03), woodSlatMat);
        panel.position.set(ix, 2.15, iz - 0.03);
        root.add(panel);
        for (const side of [-1, 1]) {
          const vLed = new THREE.Mesh(new THREE.BoxGeometry(0.025, panelH - 0.04, 0.035), warmLedMat);
          vLed.position.set(ix + side * (panelW / 2 + 0.02), 2.15, iz - 0.02);
          root.add(vLed);
        }
      }

      const amberHalo = createAmberWallHalo(size * 1.95, size * 1.95, textures.amberWallHalo, 0.78);
      amberHalo.position.set(ix, iy, iz - 0.008);
      root.add(amberHalo);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(size + 0.05, size + 0.05, 0.042), woodSlatMat);
      frame.position.set(ix, iy, iz);
      root.add(frame);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(size, size), iconPlaqueMat);
      face.position.set(ix, iy, iz + 0.024);
      root.add(face);
    };

    if (room.id === 'ceo') {
      addWallIcon(cx, 1.95, minZ + 0.17, 0.88, false);
    } else if (['financial', 'legal', 'tech_ai'].includes(room.id)) {
      addWallIcon(mgrCx - 0.28, 1.95, minZ + 0.17, 0.78, true);
    }
    if (['planning', 'financial', 'legal', 'analytics'].includes(room.id) && room.managerSplitX !== undefined) {
      const staffStart = room.managerSplitX + 0.35;
      const staffSpan = maxX - 0.35 - staffStart;
      const count = room.id === 'planning' ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const wx = staffStart + ((i + 0.5) / count) * staffSpan;
        addWallIcon(wx, 2.04, minZ + 0.17, 0.62, true);
      }
    }

    // 7E. Wall Dashboards, Floating Shelves, AI Cloud+Circuit Traces & Framed Art
    if (room.hasWallScreen) {
      const tvX = room.id === 'ceo' ? cx : mgrCx - 0.25;
      const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.32, 0.05), blackSteelMat);
      tvFrame.position.set(tvX, 1.94, minZ + 0.17);
      root.add(tvFrame);

      const tvScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(2.22, 1.2),
        new THREE.MeshStandardMaterial({
          map: textures.meetingScreen,
          emissive: 0x3b82f6,
          emissiveMap: textures.meetingScreen,
          emissiveIntensity: 0.75,
          roughness: 0.15,
        })
      );
      tvScreen.position.set(tvX, 1.94, minZ + 0.2);
      root.add(tvScreen);
    }

    if (room.id === 'tech_ai' && room.managerSplitX !== undefined) {
      // Backlit walnut slat & marble niches with AI robot figurines + desk globe (Image 1 & Image 5)
      const aiBot = createAiRobotFigurine(potMat, blackSteelMat, warmLedMat);
      aiBot.position.set(mgrCx + 1.15, 1.88, minZ + 0.34);
      root.add(aiBot);
      const globe = createDeskGlobe(goldAccentMat, blackSteelMat);
      globe.position.set(mgrCx + 1.15, 0.64, minZ + 0.34);
      root.add(globe);
    }

    if (room.hasTechCircuitWall && room.managerSplitX !== undefined) {
      const techCx = (room.managerSplitX + maxX) / 2;
      const cloudMat = new THREE.MeshBasicMaterial({
        map: textures.techCloudNeon,
        transparent: true,
        depthWrite: false,
      });
      const cloudEmblem = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.68), cloudMat);
      cloudEmblem.position.set(techCx, 2.02, minZ + 0.175);
      root.add(cloudEmblem);

      for (const dir of [-1, 1]) {
        const lineA = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.022, 0.02), warmLedMat);
        lineA.position.set(techCx + dir * 1.48, 2.26, minZ + 0.16);
        root.add(lineA);
        const diag = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.022, 0.02), warmLedMat);
        diag.rotation.z = dir * 0.55;
        diag.position.set(techCx + dir * 0.78, 2.1, minZ + 0.16);
        root.add(diag);
        const node = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 12), warmLedMat);
        node.rotation.x = Math.PI / 2;
        node.position.set(techCx + dir * 2.15, 2.26, minZ + 0.16);
        root.add(node);
      }
    }

    if (room.id === 'tech_ai' && room.managerSplitX !== undefined) {
      const techCx = (room.managerSplitX + maxX) / 2;
      for (const dir of [-1, 1]) {
        const sx = techCx + dir * 1.48;
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.045, 0.26), woodWalnutMat);
        ledge.position.set(sx, 1.72, minZ + 0.26);
        root.add(ledge);
        const led = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.022, 0.025), warmLedMat);
        led.position.set(sx, 1.695, minZ + 0.26);
        root.add(led);
        if (dir === -1) {
          const binders = createBinderRow(4, binderMat, labelMat);
          binders.position.set(sx - 0.18, 1.74, minZ + 0.26);
          root.add(binders);
          const bot = createAiRobotFigurine(potMat, blackSteelMat, warmLedMat);
          bot.position.set(sx + 0.3, 1.74, minZ + 0.26);
          root.add(bot);
        } else {
          const bot = createAiRobotFigurine(potMat, blackSteelMat, warmLedMat);
          bot.position.set(sx - 0.3, 1.74, minZ + 0.26);
          root.add(bot);
          const miniP = createBotanicalPalm(0.42, potMat, soilMat, frondMatA, frondMatB, disposables);
          miniP.position.set(sx + 0.26, 1.74, minZ + 0.26);
          root.add(miniP);
        }
      }
    } else if (room.id === 'quality' || room.id === 'cx' || room.id === 'financial') {
      const shelfStart = (room.managerSplitX ?? cx) + 0.35;
      const shelfMidX = (shelfStart + maxX - 0.35) / 2;
      const shelfW = room.id === 'financial' ? 2.35 : 2.85;
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(shelfW, 0.045, 0.26), woodWalnutMat);
      ledge.position.set(shelfMidX, 1.92, minZ + 0.26);
      root.add(ledge);
      const led = new THREE.Mesh(new THREE.BoxGeometry(shelfW - 0.1, 0.022, 0.025), warmLedMat);
      led.position.set(shelfMidX, 1.895, minZ + 0.26);
      root.add(led);

      const binders = createBinderRow(4, binderMat, labelMat);
      binders.position.set(shelfMidX + shelfW * 0.28, 1.94, minZ + 0.26);
      root.add(binders);
      const trophy = createGoldTrophy(goldAccentMat, blackSteelMat);
      trophy.position.set(shelfMidX, 1.94, minZ + 0.26);
      root.add(trophy);
      const miniPlant = createBotanicalPalm(0.46, potMat, soilMat, frondMatA, frondMatB, disposables);
      miniPlant.position.set(shelfMidX - shelfW * 0.28, 1.94, minZ + 0.26);
      root.add(miniPlant);
    }

    // Executive Linear & Ring Chandeliers above manager bays (matches 13d170f5 & vid-2.jpg)
    if (room.id === 'ceo' || room.id === 'planning' || room.id === 'analytics' || room.id === 'legal' || room.id === 'cx') {
      const pendX = room.id === 'ceo' ? cx : mgrCx;
      const pendZ = cz - 0.45;
      if (room.id === 'legal' || room.id === 'cx') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.018, 8, 28), warmLedMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(pendX, 2.75, pendZ);
        root.add(ring);
      } else {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.042, 0.05), bronzeFrameMat);
        bar.position.set(pendX, 2.75, pendZ);
        root.add(bar);
        const barLed = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.015, 0.036), warmLedMat);
        barLed.position.set(pendX, 2.724, pendZ);
        root.add(barLed);
        for (const px of [-0.65, 0.65]) {
          const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, interiorH - 2.75, 6), bronzeFrameMat);
          rod.position.set(pendX + px, (interiorH + 2.75) / 2, pendZ);
          root.add(rod);
        }
      }
    }

    if (room.hasQualityPosters) {
      for (let pi = 0; pi < 2; pi++) {
        const pz = cz - 0.8 + pi * 1.45;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.15, 0.86), blackSteelMat);
        frame.position.set(maxX - 0.12, 1.85, pz);
        root.add(frame);
        const art = new THREE.Mesh(
          new THREE.PlaneGeometry(0.78, 1.06),
          new THREE.MeshStandardMaterial({
            map: pi === 0 ? textures.qualityPoster2 : textures.qualityPoster1,
            roughness: 0.4,
          })
        );
        art.rotation.y = -Math.PI / 2;
        art.position.set(maxX - 0.145, 1.85, pz);
        root.add(art);
      }
    }

    if (room.id === 'ceo' || room.id === 'quality' || room.id === 'cx') {
      const artZ = cz - 0.4;
      const artX = room.id === 'ceo' ? maxX - 0.14 : minX + 0.14;
      const artRot = room.id === 'ceo' ? -Math.PI / 2 : Math.PI / 2;
      const artTex = room.id === 'ceo' ? textures.cityscapeArt : textures.abstractGoldArt;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.25, 1.75), goldSlatMat);
      frame.position.set(artX, 1.98, artZ);
      root.add(frame);
      const canvasMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.66, 1.16),
        new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.42 })
      );
      canvasMesh.rotation.y = artRot;
      canvasMesh.position.set(artX + (room.id === 'ceo' ? -0.025 : 0.025), 1.98, artZ);
      root.add(canvasMesh);
    }

    if (room.id === 'ceo') {
      // Sheer vertical pleated cream curtains on left glass wall (Images 10 & 18)
      const curtainMat = new THREE.MeshStandardMaterial({
        color: 0xf4efe8,
        roughness: 0.88,
        transparent: true,
        opacity: 0.72,
      });
      for (let ci = 0; ci < 9; ci++) {
        const pleat = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 3.15, 8), curtainMat);
        pleat.scale.set(0.45, 1, 1.1);
        pleat.position.set(minX + 0.16, 1.6, minZ + 1.1 + ci * 0.56);
        root.add(pleat);
      }

      const credenza = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.82, 2.6), woodWalnutMat);
      credenza.position.set(maxX - 0.42, 0.41, cz - 0.4);
      root.add(credenza);
      for (let ti = 0; ti < 4; ti++) {
        const trophy = createGoldTrophy(goldAccentMat, blackSteelMat);
        trophy.position.set(maxX - 0.42, 0.82, cz - 1.3 + ti * 0.6);
        root.add(trophy);
      }
      for (const az of [cz - 0.9, cz + 0.5]) {
        const arm = createArmchair(creamFabricMat, woodWalnutMat);
        arm.position.set(minX + 1.05, 0, az);
        arm.rotation.y = Math.PI / 2.6;
        root.add(arm);
      }
      const coffeeTbl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 20), marbleWallMat);
      coffeeTbl.position.set(minX + 1.85, 0.42, cz - 0.2);
      root.add(coffeeTbl);
      const tblPed = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.4, 16), bronzeFrameMat);
      tblPed.position.set(minX + 1.85, 0.2, cz - 0.2);
      root.add(tblPed);
      const tblPlant = createBotanicalPalm(0.36, potMat, soilMat, frondMatA, frondMatB, disposables);
      tblPlant.position.set(minX + 1.85, 0.45, cz - 0.2);
      root.add(tblPlant);
    }

    // Collections special layout: credenza + binders + trophies + boss office wall TVs & art (Images 4 & 17)
    if (room.id === 'collections') {
      const credenza = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.78, 0.5), woodWalnutMat);
      credenza.position.set(cx - 1.15, 0.39, minZ + 0.44);
      root.add(credenza);
      const binders = createBinderRow(6, binderMat, labelMat);
      binders.position.set(cx + 0.25, 0.78, minZ + 0.44);
      root.add(binders);
      for (let ti = 0; ti < 3; ti++) {
        const trophy = createGoldTrophy(goldAccentMat, blackSteelMat);
        trophy.position.set(cx - 2.4 + ti * 0.52, 0.78, minZ + 0.44);
        root.add(trophy);
      }

      // Wall-mounted monitors & framed art inside Khalid & Nawaf enclosed offices
      for (const tvZ of [minZ + 0.16, cz + 0.12]) {
        const tvBox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.65, 0.04), blackSteelMat);
        tvBox.position.set(maxX - 1.75, 1.88, tvZ);
        root.add(tvBox);
        const tvScr = new THREE.Mesh(
          new THREE.PlaneGeometry(1.06, 0.56),
          new THREE.MeshStandardMaterial({
            map: textures.screenDashboard,
            emissive: 0x2563eb,
            emissiveMap: textures.screenDashboard,
            emissiveIntensity: 0.55,
            roughness: 0.18,
          })
        );
        tvScr.position.set(maxX - 1.75, 1.88, tvZ + 0.025);
        root.add(tvScr);
      }

      for (const [labelKey, pz] of [
        ['manager', minZ + 0.24],
        ['supervisor', cz + 0.24],
      ] as const) {
        const pTex = textures.doorPlaques[labelKey];
        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(1.15, 0.3),
          new THREE.MeshStandardMaterial({
            map: pTex,
            emissive: 0xffd594,
            emissiveMap: pTex,
            emissiveIntensity: 0.7,
            roughness: 0.35,
          })
        );
        plaque.position.set(maxX - 1.65, 2.38, pz);
        root.add(plaque);
      }
    }

    // 7F. Acoustic Privacy Cubicle Wings Anchored Directly to Actual Staff DESKS (Zero Clipping!)
    if (room.hasPrivacyCubicles) {
      const staffDesks = DESKS.filter((d) => d.departmentId === room.id && !d.isExecutiveDesk);
      for (const sd of staffDesks) {
        // Side privacy wing dividers hugging each workstation
        for (const sx of [-0.78, 0.78]) {
          const wing = new THREE.Mesh(new THREE.BoxGeometry(0.036, 1.16, 0.78), cubicleMat);
          wing.position.set(sd.x + sx, 0.58, sd.z - 0.04);
          root.add(wing);
        }
        // Modesty / front panel on visitor side (+0.38m) with under-cabinet warm LED edge (5A9BC5DB / 6a0e9bff)
        if (room.id !== 'collections') {
          const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.72, 0.036), cubicleMat);
          frontPanel.position.set(sd.x, 0.38, sd.z + 0.37);
          root.add(frontPanel);

          const baseLed = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.022, 0.025), warmLedMat);
          baseLed.position.set(sd.x, 0.035, sd.z + 0.395);
          root.add(baseLed);
        }
      }
    }

    // 7G. Lush Feathered Potted Botanical Palms Framing Pavilion Corners
    for (const [px, pz, ph] of [
      [minX + 0.46, maxZ - 0.48, 1.85],
      [maxX - 0.46, maxZ - 0.48, 1.72],
      [minX + 0.48, minZ + 0.68, 1.55],
      [maxX - 0.48, minZ + 0.68, 1.55],
    ]) {
      const palm = createBotanicalPalm(ph, potMat, soilMat, frondMatA, frondMatB, disposables);
      palm.position.set(px, 0, pz);
      root.add(palm);
    }
  }

  return {
    root,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
