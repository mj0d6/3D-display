import * as THREE from 'three';
import { DESKS } from '../architecture/floorplan';
import type { DeskPlacement } from '../architecture/floorplan';
import { EmployeeSpec, EMPLOYEES } from '../data/organization';
import { TextureLibrary } from './textures';

type Employee = EmployeeSpec;

export interface EmployeeActor {
  employee: Employee;
  desk: DeskPlacement;
  group: THREE.Group;
  headWorldPos: THREE.Vector3;
  deskWorldPos: THREE.Vector3;
  approachCameraPos: THREE.Vector3;
  approachLookAt: THREE.Vector3;
  headPivot: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
  phase: number;
}

export interface EmployeesBuildResult {
  root: THREE.Group;
  actors: EmployeeActor[];
  hitProxies: THREE.Mesh[];
  updateAnimations: (elapsedSec: number) => void;
  dispose: () => void;
}

function createNameplateTexture(firstName: string, title: string, isExecutive: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 144);
  grad.addColorStop(0, isExecutive ? '#211912' : '#14171c');
  grad.addColorStop(1, isExecutive ? '#0f0c09' : '#0a0c0f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 144);

  ctx.strokeStyle = isExecutive ? '#ebb65d' : '#c99749';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 136);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 42px "Cairo", "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(firstName, 256, 52);

  ctx.fillStyle = '#e7e5e4';
  ctx.font = '600 24px "Cairo", "Segoe UI", Tahoma, sans-serif';
  ctx.fillText(title, 256, 102);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createRoundedDesktopGeometry(w: number, d: number, r: number, thickness: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hd = d / 2;
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

function buildSculptedChair(
  isExecutive: boolean,
  leatherMat: THREE.Material,
  meshFabricMat: THREE.Material,
  chromeMat: THREE.Material
): THREE.Group {
  const chair = new THREE.Group();

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.055, 12), chromeMat);
  hub.position.y = 0.055;
  chair.add(hub);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.025, 0.26), chromeMat);
    spoke.position.set(Math.sin(a) * 0.13, 0.048, Math.cos(a) * 0.13);
    spoke.rotation.y = a;
    chair.add(spoke);

    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10), meshFabricMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(Math.sin(a) * 0.25, 0.022, Math.cos(a) * 0.25);
    chair.add(wheel);
  }

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.34, 12), chromeMat);
  stem.position.y = 0.23;
  chair.add(stem);

  const seatMat = isExecutive ? leatherMat : meshFabricMat;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.075, 0.48), seatMat);
  seat.position.set(0, 0.42, 0);
  seat.castShadow = true;
  chair.add(seat);

  const backH = isExecutive ? 0.68 : 0.52;
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.48, backH, 0.07), seatMat);
  back.position.set(0, 0.42 + backH / 2 + 0.02, -0.21);
  back.rotation.x = -0.07;
  back.castShadow = true;
  chair.add(back);

  if (isExecutive) {
    for (let rib = 0; rib < 4; rib++) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.11, 0.032), leatherMat);
      cushion.position.set(0, 0.54 + rib * 0.14, -0.17);
      cushion.rotation.x = -0.07;
      chair.add(cushion);
    }
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.13, 0.075), leatherMat);
    headrest.position.set(0, 1.19, -0.24);
    chair.add(headrest);
  }

  for (const sx of [-0.26, 0.26]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.18, 0.036), chromeMat);
    post.position.set(sx, 0.5, -0.02);
    chair.add(post);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.026, 0.22), seatMat);
    pad.position.set(sx, 0.6, 0.01);
    chair.add(pad);
  }

  return chair;
}

interface HumanMaterialPack {
  skinMat: THREE.Material;
  faceMaleBeardMat: THREE.Material;
  faceMaleCleanMat: THREE.Material;
  faceFemaleMat: THREE.Material;
  shemaghMat: THREE.Material;
  iqalMat: THREE.Material;
  hairDarkMat: THREE.Material;
  suitDarkMat: THREE.Material;
  suitNavyMat: THREE.Material;
  suitCreamMat: THREE.Material;
  thobeMat: THREE.Material;
  hijabDarkMat: THREE.Material;
  hijabSlateMat: THREE.Material;
  shirtWhiteMat: THREE.Material;
  tieMat: THREE.Material;
  trouserMat: THREE.Material;
}

function buildRealisticHumanFigure(
  emp: Employee,
  mats: HumanMaterialPack
): {
  group: THREE.Group;
  headPivot: THREE.Group;
  rightArm: THREE.Group;
  leftArm: THREE.Group;
} {
  const root = new THREE.Group();
  const isExec = emp.isManager;

  let upperMat = mats.suitDarkMat;
  if (emp.attire === 'thobe_shemagh') {
    upperMat = mats.thobeMat;
  } else if (emp.attire === 'suit_navy') {
    upperMat = mats.suitNavyMat;
  } else if (emp.attire === 'blazer_cream') {
    upperMat = mats.suitCreamMat;
  }

  // Seated tailored trousers/thobe lower lap
  const pelvis = new THREE.Mesh(
    new THREE.SphereGeometry(0.175, 14, 10),
    emp.attire === 'thobe_shemagh' ? mats.thobeMat : mats.trouserMat
  );
  pelvis.scale.set(1.06, 0.52, 0.92);
  pelvis.position.set(0, 0.47, 0.02);
  root.add(pelvis);

  for (const sx of [-0.092, 0.092]) {
    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.062, 0.22, 6, 10),
      emp.attire === 'thobe_shemagh' ? mats.thobeMat : mats.trouserMat
    );
    thigh.rotation.x = Math.PI / 2;
    thigh.position.set(sx, 0.47, 0.16);
    root.add(thigh);
  }

  // Sculpted adult anatomical torso via LatheGeometry
  const torsoPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.132, 0),
    new THREE.Vector2(0.138, 0.16),
    new THREE.Vector2(0.162, 0.34),
    new THREE.Vector2(0.156, 0.44),
    new THREE.Vector2(0.058, 0.48),
    new THREE.Vector2(0, 0.48),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.scale(1.16, 1.0, 0.68);
  const torso = new THREE.Mesh(torsoGeo, upperMat);
  torso.position.set(0, 0.47, -0.02);
  torso.castShadow = true;
  root.add(torso);

  // Subtle tailored shirt collar & tie or modest executive blouse
  if (emp.attire !== 'thobe_shemagh' && emp.gender === 'male') {
    const shirt = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.036, 0.19, 10), mats.shirtWhiteMat);
    shirt.position.set(0, 0.85, 0.084);
    shirt.scale.set(1.0, 1.0, 0.36);
    root.add(shirt);

    const tie = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.15, 6), mats.tieMat);
    tie.rotation.x = Math.PI;
    tie.position.set(0, 0.82, 0.106);
    tie.scale.set(1.0, 1.0, 0.42);
    root.add(tie);
  } else if (emp.gender === 'female') {
    const blouse = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.04, 0.14, 10), mats.shirtWhiteMat);
    blouse.position.set(0, 0.86, 0.082);
    blouse.scale.set(1.0, 1.0, 0.36);
    root.add(blouse);
  }

  // Adult Neck + Tailored Collar Band + Proportional UV-Mapped Realistic Head (radius 0.082m)
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.052, 0.013, 8, 18),
    emp.attire === 'thobe_shemagh' ? mats.thobeMat : mats.shirtWhiteMat
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, 0.942, 0.004);
  root.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.092, 14), mats.skinMat);
  neck.position.set(0, 0.985, 0.0);
  root.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.1, 0.012);
  root.add(headPivot);

  const faceMat =
    emp.gender === 'female'
      ? mats.faceFemaleMat
      : isExec || emp.attire === 'thobe_shemagh'
      ? mats.faceMaleBeardMat
      : mats.faceMaleCleanMat;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.082, 24, 20), faceMat);
  // Rotate -90 deg around Y so UV center (u=0.5) faces directly +Z toward visitor
  head.rotation.y = -Math.PI / 2;
  head.scale.set(0.92, 1.09, 0.85);
  head.castShadow = true;
  headPivot.add(head);

  // Subtle side ears for realistic profile depth
  for (const ex of [-0.072, 0.072]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), mats.skinMat);
    ear.scale.set(0.45, 1.25, 0.75);
    ear.position.set(ex, -0.004, -0.005);
    headPivot.add(ear);
  }

  // Authentic Woven Saudi Shemagh + Braided Iqal / Tailored Hijab / Groomed Hair
  if (emp.gender === 'male' && emp.attire === 'thobe_shemagh') {
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      mats.shemaghMat
    );
    hood.scale.set(0.95, 1.04, 1.04);
    hood.rotation.x = -0.08;
    hood.position.set(0, 0.014, -0.006);
    headPivot.add(hood);

    // Classic braided black Iqal double-cord ring
    const iqal = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.011, 10, 24), mats.iqalMat);
    iqal.rotation.x = Math.PI / 2 + 0.08;
    iqal.position.set(0, 0.056, 0.004);
    headPivot.add(iqal);

    // Smoothly draped woven Shemagh side & shoulder mantle (no red torus ring!)
    for (const sx of [-0.068, 0, 0.068]) {
      const drapeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx * 0.9, 0.025, -0.028),
        new THREE.Vector3(sx * 1.15, -0.065, -0.055),
        new THREE.Vector3(sx * 1.32, -0.18, -0.032),
      ]);
      const drape = new THREE.Mesh(new THREE.TubeGeometry(drapeCurve, 8, 0.036, 8, false), mats.shemaghMat);
      headPivot.add(drape);
    }
  } else if (emp.gender === 'female') {
    const hMat =
      emp.departmentId === 'cx' || emp.departmentId === 'planning'
        ? mats.hijabSlateMat
        : mats.hijabDarkMat;

    // Back & crown wrap rotated back so the front face (+Z) stays cleanly open
    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
      hMat
    );
    crown.scale.set(0.95, 1.08, 1.02);
    crown.rotation.x = -0.58;
    crown.position.set(0, 0.012, -0.022);
    headPivot.add(crown);

    // Side cheek-framing hijab drapes leaving front face completely clear
    for (const sx of [-0.068, 0.068]) {
      const sideDrape = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), hMat);
      sideDrape.scale.set(0.55, 1.85, 1.25);
      sideDrape.position.set(sx, -0.025, -0.018);
      headPivot.add(sideDrape);
    }

    const neckWrap = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.02, 10, 20), hMat);
    neckWrap.rotation.x = Math.PI / 2 + 0.16;
    neckWrap.position.set(0, -0.086, -0.008);
    headPivot.add(neckWrap);

    const shawl = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.21, 16), hMat);
    shawl.position.set(0, -0.155, -0.024);
    headPivot.add(shawl);
  } else {
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.0835, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mats.hairDarkMat
    );
    hairCrown.scale.set(0.91, 1.03, 0.92);
    hairCrown.rotation.x = -0.26;
    hairCrown.position.set(0, 0.015, -0.008);
    headPivot.add(hairCrown);
  }

  // Smooth Curved Arms Resting Toward Keyboard/Mouse
  const buildCurvedArm = (side: -1 | 1): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.18, 0.89, -0.01);

    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.032, -0.14, 0.075),
      new THREE.Vector3(side * 0.015, -0.195, 0.23),
      new THREE.Vector3(-side * 0.028, -0.195, 0.34),
    ]);
    const sleeve = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 12, 0.036, 10, false), upperMat);
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), mats.skinMat);
    hand.scale.set(0.85, 0.65, 1.25);
    hand.position.set(-side * 0.028, -0.195, 0.355);
    armGroup.add(hand);

    return armGroup;
  };

  const rightArm = buildCurvedArm(1);
  const leftArm = buildCurvedArm(-1);
  root.add(rightArm, leftArm);

  return { group: root, headPivot, rightArm, leftArm };
}

export function buildEmployeesAndDesks(textures: TextureLibrary): EmployeesBuildResult {
  const root = new THREE.Group();
  const actors: EmployeeActor[] = [];
  const hitProxies: THREE.Mesh[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const walnutMat = new THREE.MeshStandardMaterial({
    map: textures.woodWalnut,
    color: 0xf2dfc9,
    roughness: 0.42,
    metalness: 0.05,
  });
  const warmOakMat = new THREE.MeshStandardMaterial({
    map: textures.woodWalnut,
    color: 0xf9e7cf,
    roughness: 0.4,
    metalness: 0.04,
  });
  const whiteDeskMat = new THREE.MeshStandardMaterial({ color: 0xf2eee8, roughness: 0.36 });
  const marbleFrontMat = new THREE.MeshStandardMaterial({
    map: textures.marbleWall,
    color: 0xf6f0e8,
    roughness: 0.22,
  });
  const bronzeMetalMat = new THREE.MeshStandardMaterial({
    color: 0x26201a,
    roughness: 0.28,
    metalness: 0.78,
  });
  const warmLedMat = new THREE.MeshStandardMaterial({
    color: 0xfff5db,
    emissive: 0xffc46b,
    emissiveIntensity: 2.6,
    roughness: 0.16,
  });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.46 });
  const meshFabricMat = new THREE.MeshStandardMaterial({ color: 0x1e2128, roughness: 0.78 });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd0d4db,
    roughness: 0.16,
    metalness: 0.94,
  });
  const monitorBackMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.34 });
  const blotterMat = new THREE.MeshStandardMaterial({ color: 0x191b20, roughness: 0.74 });
  const execScreenMat = new THREE.MeshStandardMaterial({
    map: textures.screenDashboard,
    emissive: 0x2563eb,
    emissiveMap: textures.screenDashboard,
    emissiveIntensity: 0.74,
    roughness: 0.12,
  });
  const staffScreenMat = new THREE.MeshStandardMaterial({
    map: textures.blueWaveScreen,
    emissive: 0x1d4ed8,
    emissiveMap: textures.blueWaveScreen,
    emissiveIntensity: 0.8,
    roughness: 0.12,
  });
  const plantPotMat = new THREE.MeshStandardMaterial({ color: 0x28292b, roughness: 0.48 });
  const deskFoliageMat = new THREE.MeshStandardMaterial({
    map: textures.palmFrondAlpha,
    color: 0xeaf6de,
    alphaTest: 0.34,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });
  const orchidWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf8f5, roughness: 0.38 });
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });

  const humanMats: HumanMaterialPack = {
    skinMat: new THREE.MeshStandardMaterial({ color: 0xc68e68, roughness: 0.64 }),
    faceMaleBeardMat: new THREE.MeshStandardMaterial({
      map: textures.faceMaleBeard,
      color: 0xffffff,
      roughness: 0.62,
    }),
    faceMaleCleanMat: new THREE.MeshStandardMaterial({
      map: textures.faceMaleClean,
      color: 0xffffff,
      roughness: 0.62,
    }),
    faceFemaleMat: new THREE.MeshStandardMaterial({
      map: textures.faceFemale,
      color: 0xffffff,
      roughness: 0.6,
    }),
    shemaghMat: new THREE.MeshStandardMaterial({
      map: textures.shemaghWeave,
      color: 0xffffff,
      roughness: 0.88,
    }),
    iqalMat: new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.5 }),
    hairDarkMat: new THREE.MeshStandardMaterial({ color: 0x1f1916, roughness: 0.78 }),
    suitDarkMat: new THREE.MeshStandardMaterial({
      map: textures.suitDarkTwill,
      color: 0xffffff,
      roughness: 0.84,
    }),
    suitNavyMat: new THREE.MeshStandardMaterial({
      map: textures.suitNavyTwill,
      color: 0xffffff,
      roughness: 0.84,
    }),
    suitCreamMat: new THREE.MeshStandardMaterial({
      map: textures.suitCreamTwill,
      color: 0xffffff,
      roughness: 0.86,
    }),
    thobeMat: new THREE.MeshStandardMaterial({
      map: textures.suitCreamTwill,
      color: 0xf6f2ec,
      roughness: 0.84,
    }),
    hijabDarkMat: new THREE.MeshStandardMaterial({
      map: textures.suitDarkTwill,
      color: 0xc8cbd2,
      roughness: 0.84,
    }),
    hijabSlateMat: new THREE.MeshStandardMaterial({
      map: textures.suitNavyTwill,
      color: 0xd0d4de,
      roughness: 0.84,
    }),
    shirtWhiteMat: new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.72 }),
    tieMat: new THREE.MeshStandardMaterial({ color: 0x7a3123, roughness: 0.56 }),
    trouserMat: new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.86 }),
  };

  const deskMap = new Map(DESKS.map((d) => [d.employeeId, d]));
  const roundedExecTopGeo = createRoundedDesktopGeometry(2.08, 0.96, 0.12, 0.055);
  const miniLeafGeo = new THREE.PlaneGeometry(0.14, 0.18);
  miniLeafGeo.translate(0, 0.09, 0);
  const shadowCircleGeo = new THREE.CircleGeometry(0.75, 18);
  disposables.push(roundedExecTopGeo, miniLeafGeo, shadowCircleGeo);

  for (let idx = 0; idx < EMPLOYEES.length; idx++) {
    const emp = EMPLOYEES[idx];
    const desk = deskMap.get(emp.id);
    if (!desk) continue;

    const unit = new THREE.Group();
    unit.position.set(desk.x, 0, desk.z);
    unit.rotation.y = desk.rotationY;

    // Grounded Contact Shadow beneath desk & chair
    const deskShadow = new THREE.Mesh(shadowCircleGeo, contactShadowMat);
    deskShadow.rotation.x = -Math.PI / 2;
    deskShadow.scale.set(desk.isExecutiveDesk ? 1.55 : 1.1, 0.95, 1);
    deskShadow.position.set(0, 0.021, -0.15);
    unit.add(deskShadow);

    const isCollectionsBoss = emp.departmentId === 'collections' && Boolean(desk.isExecutiveDesk);

    if (desk.isExecutiveDesk && isCollectionsBoss) {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.06, 0.9), warmOakMat);
      top.position.set(0, 0.75, 0);
      top.castShadow = true;
      unit.add(top);

      const frontMod = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.66, 0.08), warmOakMat);
      frontMod.position.set(0, 0.38, 0.36);
      unit.add(frontMod);

      const sideReturn = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 1.15), warmOakMat);
      sideReturn.position.set(0.75, 0.36, -0.15);
      unit.add(sideReturn);

      // Angled office monitor + visitor chair facing the desk (matching Collections render 979aac2e)
      const cStand = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.045), chromeMat);
      cStand.position.set(-0.46, 0.84, 0.12);
      unit.add(cStand);
      const cBody = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.28, 0.022), monitorBackMat);
      cBody.position.set(-0.46, 1.0, 0.12);
      cBody.rotation.y = 0.45;
      unit.add(cBody);
      const cScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.25), execScreenMat);
      cScreen.rotation.y = Math.PI + 0.45;
      cScreen.position.set(-0.465, 1.0, 0.105);
      unit.add(cScreen);

      const visitorChair = buildSculptedChair(false, leatherMat, meshFabricMat, chromeMat);
      visitorChair.position.set(0, 0, 0.92);
      visitorChair.rotation.y = Math.PI;
      unit.add(visitorChair);
    } else if (desk.isExecutiveDesk) {
      const top = new THREE.Mesh(roundedExecTopGeo, walnutMat);
      top.position.set(0, 0.77, 0);
      top.castShadow = true;
      top.receiveShadow = true;
      unit.add(top);

      const coreApron = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.64, 0.68), walnutMat);
      coreApron.position.set(0, 0.39, 0.04);
      coreApron.castShadow = true;
      unit.add(coreApron);

      const marbleInlay = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.56, 0.055), marbleFrontMat);
      marbleInlay.position.set(0.06, 0.39, 0.38);
      unit.add(marbleInlay);

      const diagAccent = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.64, 0.06), warmLedMat);
      diagAccent.rotation.z = -0.44;
      diagAccent.position.set(0.42, 0.39, 0.4);
      unit.add(diagAccent);

      for (let f = 0; f < 6; f++) {
        const flute = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.56, 0.05), walnutMat);
        flute.position.set(-0.82 + f * 0.085, 0.39, 0.38);
        unit.add(flute);
      }

      const plinthLed = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.042, 0.042), warmLedMat);
      plinthLed.position.set(0, 0.042, 0.39);
      unit.add(plinthLed);

      const topLipLed = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.022, 0.04), warmLedMat);
      topLipLed.position.set(0, 0.715, 0.4);
      unit.add(topLipLed);

      const floorGlow = new THREE.Mesh(
        new THREE.PlaneGeometry(2.35, 1.1),
        new THREE.MeshBasicMaterial({
          map: textures.floorLightStreak,
          transparent: true,
          opacity: 0.44,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      floorGlow.rotation.x = -Math.PI / 2;
      floorGlow.position.set(0, 0.022, 0.85);
      unit.add(floorGlow);

      const blotter = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.01, 0.36), blotterMat);
      blotter.position.set(0, 0.778, -0.08);
      unit.add(blotter);

      // Dual angled executive monitors spaced wide so executive face remains clearly visible
      for (const [mx, rotY] of [
        [-0.5, 0.32],
        [0.5, -0.32],
      ] as const) {
        const mGroup = new THREE.Group();
        mGroup.position.set(mx, 0.78, 0.14);
        mGroup.rotation.y = rotY;
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.12, 0.046), chromeMat);
        stand.position.y = 0.06;
        mGroup.add(stand);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.27, 0.022), monitorBackMat);
        body.position.set(0, 0.22, 0);
        mGroup.add(body);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.43, 0.24), execScreenMat);
        screen.rotation.y = Math.PI;
        screen.position.set(0, 0.22, -0.014);
        mGroup.add(screen);
        unit.add(mGroup);
      }

      // Alpha-cutout desktop foliage pot
      const deskPlant = new THREE.Group();
      deskPlant.position.set(-0.78, 0.78, 0.16);
      const dPot = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.042, 0.085, 12), plantPotMat);
      dPot.position.y = 0.042;
      deskPlant.add(dPot);
      for (let li = 0; li < 5; li++) {
        const lf = new THREE.Mesh(miniLeafGeo, deskFoliageMat);
        lf.position.y = 0.08;
        lf.rotation.set(0.32, (li / 5) * Math.PI * 2, 0);
        deskPlant.add(lf);
      }
      unit.add(deskPlant);

      if (emp.id === 'emp-mohammed' || emp.id === 'emp-maha' || emp.id === 'emp-ahmed') {
        const stemCount = emp.id === 'emp-ahmed' ? 2 : 1;
        for (let si = 0; si < stemCount; si++) {
          const orchid = new THREE.Group();
          orchid.position.set(0.76 - si * 0.16, 0.78, 0.16);
          const oPot = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.078, 12), plantPotMat);
          oPot.position.y = 0.039;
          orchid.add(oPot);
          const oStem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.32, 6), bronzeMetalMat);
          oStem.position.y = 0.21;
          oStem.rotation.z = -0.18;
          orchid.add(oStem);
          for (let bi = 0; bi < 4; bi++) {
            const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), orchidWhiteMat);
            bloom.scale.set(1.2, 0.9, 0.45);
            bloom.position.set(0.032 + bi * 0.011, 0.24 + bi * 0.045, 0.01);
            orchid.add(bloom);
          }
          unit.add(orchid);
        }
      }
    } else {
      const useWoodTop = ['quality', 'cx', 'tech_ai', 'collections'].includes(emp.departmentId);
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.045, 0.72),
        useWoodTop ? warmOakMat : whiteDeskMat
      );
      top.position.set(0, 0.73, 0);
      top.castShadow = true;
      top.receiveShadow = true;
      unit.add(top);

      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.69, 0.62), whiteDeskMat);
      pedestal.position.set(0.5, 0.345, 0);
      pedestal.castShadow = true;
      unit.add(pedestal);
      for (let d = 0; d < 3; d++) {
        const seam = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.012, 0.01), bronzeMetalMat);
        seam.position.set(0.5, 0.22 + d * 0.2, -0.312);
        unit.add(seam);
      }

      const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.71, 0.62), whiteDeskMat);
      leftLeg.position.set(-0.68, 0.355, 0);
      unit.add(leftLeg);

      // Sleek staff widescreen monitor angled cleanly outward/left with metallic chrome stand
      const mStandBase = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.12), chromeMat);
      mStandBase.position.set(-0.46, 0.758, 0.14);
      mStandBase.rotation.y = 0.62;
      unit.add(mStandBase);
      const mStand = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.12, 0.036), chromeMat);
      mStand.position.set(-0.46, 0.81, 0.14);
      mStand.rotation.y = 0.62;
      unit.add(mStand);
      const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.29, 0.022), monitorBackMat);
      mBody.position.set(-0.46, 0.96, 0.14);
      mBody.rotation.y = 0.62;
      unit.add(mBody);
      const mScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.26), staffScreenMat);
      mScreen.rotation.y = Math.PI + 0.62;
      mScreen.position.set(-0.468, 0.96, 0.126);
      unit.add(mScreen);

      const miniPot = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.07, 10), plantPotMat);
      miniPot.position.set(-0.62, 0.785, 0.17);
      unit.add(miniPot);
      for (let li = 0; li < 4; li++) {
        const lf = new THREE.Mesh(miniLeafGeo, deskFoliageMat);
        lf.position.set(-0.62, 0.815, 0.17);
        lf.scale.set(0.75, 0.75, 0.75);
        lf.rotation.set(0.35, (li / 4) * Math.PI * 2, 0);
        unit.add(lf);
      }
    }

    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.015, 0.13), monitorBackMat);
    kb.position.set(-0.04, desk.isExecutiveDesk ? 0.785 : 0.758, -0.1);
    unit.add(kb);
    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.088), monitorBackMat);
    mouse.position.set(0.22, desk.isExecutiveDesk ? 0.785 : 0.758, -0.1);
    unit.add(mouse);

    const isExecDesk = Boolean(desk.isExecutiveDesk);
    const npTex = createNameplateTexture(emp.firstName, emp.title, isExecDesk);
    disposables.push(npTex);
    const npGroup = new THREE.Group();
    npGroup.position.set(isExecDesk ? 0.66 : 0.44, isExecDesk ? 0.85 : 0.81, 0.28);
    const npBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.13, 0.045), bronzeMetalMat);
    npGroup.add(npBody);
    const npFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.44, 0.115),
      new THREE.MeshBasicMaterial({ map: npTex })
    );
    npFace.position.z = 0.024;
    npGroup.add(npFace);
    unit.add(npGroup);

    const chair = buildSculptedChair(isExecDesk, leatherMat, meshFabricMat, chromeMat);
    chair.position.set(0, 0, -0.54);
    unit.add(chair);

    const { group: person, headPivot, rightArm, leftArm } = buildRealisticHumanFigure(emp, humanMats);
    person.position.set(0, 0, -0.48);
    unit.add(person);

    const hitProxy = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.5, 0.95),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.set(0, 0.75, -0.45);
    hitProxy.userData.employeeId = emp.id;
    unit.add(hitProxy);
    hitProxies.push(hitProxy);

    const localHead = new THREE.Vector3(0, 1.24, -0.48).applyAxisAngle(new THREE.Vector3(0, 1, 0), desk.rotationY);
    const headWorldPos = new THREE.Vector3(desk.x + localHead.x, localHead.y, desk.z + localHead.z);
    const deskWorldPos = new THREE.Vector3(desk.x, 0.9, desk.z);

    const localCam = isExecDesk
      ? new THREE.Vector3(-0.74, 1.62, 1.65)
      : new THREE.Vector3(-0.48, 1.48, 1.44);
    localCam.applyAxisAngle(new THREE.Vector3(0, 1, 0), desk.rotationY);
    const approachCameraPos = new THREE.Vector3(desk.x + localCam.x, localCam.y, desk.z + localCam.z);

    const localLook = new THREE.Vector3(0, 1.15, -0.35).applyAxisAngle(new THREE.Vector3(0, 1, 0), desk.rotationY);
    const approachLookAt = new THREE.Vector3(desk.x + localLook.x, localLook.y, desk.z + localLook.z);

    root.add(unit);
    actors.push({
      employee: emp,
      desk,
      group: unit,
      headWorldPos,
      deskWorldPos,
      approachCameraPos,
      approachLookAt,
      headPivot,
      rightArm,
      leftArm,
      phase: idx * 0.73,
    });
  }

  const updateAnimations = (elapsedSec: number) => {
    for (const actor of actors) {
      const t = elapsedSec + actor.phase;
      actor.headPivot.rotation.y = Math.sin(t * 0.72) * 0.11;
      actor.headPivot.rotation.x = Math.sin(t * 1.05) * 0.035;
      actor.rightArm.rotation.x = Math.sin(t * 4.0) * 0.03;
      actor.leftArm.rotation.x = Math.cos(t * 3.6) * 0.025;
    }
  };

  return {
    root,
    actors,
    hitProxies,
    updateAnimations,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
