import type { ZoneId } from '../data/organization';

export interface RectBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface RoomPlacement {
  id: ZoneId;
  bounds: RectBounds;
  hasWallScreen?: boolean;
  hasLoungeCorner?: boolean;
  isExecutive?: boolean;
  managerSplitX?: number;
  hasPrivacyCubicles?: boolean;
  hasTechCircuitWall?: boolean;
  hasQualityPosters?: boolean;
  hasWallSignCenter?: boolean;
  labelPos: { x: number; z: number };
  signPos: { x: number; z: number };
  cameraView: {
    pos: { x: number; y: number; z: number };
    lookAt: { x: number; y: number; z: number };
  };
}

export interface DeskPlacement {
  employeeId: string;
  departmentId: ZoneId;
  x: number;
  z: number;
  rotationY: number;
  isExecutiveDesk?: boolean;
}

export interface WallSegment {
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  height: number;
  kind: 'curtain_glass' | 'pavilion_glass' | 'pavilion_back' | 'cubicle_divider';
  thickness: number;
}

export interface DroneKeyframe {
  id: string;
  zoneId: ZoneId;
  title: string;
  subtitle: string;
  pos: { x: number; y: number; z: number };
  lookAt: { x: number; y: number; z: number };
}

// Grand sunlit marble atrium enclosing the 3x3 glass pavilions
export const ATRIUM_BOUNDS: RectBounds = {
  minX: -25.5,
  maxX: 25.5,
  minZ: -21.5,
  maxZ: 23.0,
};

// 3x3 Grid of freestanding glass-walled office pavilions separated by 3.5m marble corridors
export const ROOMS: RoomPlacement[] = [
  {
    id: 'atrium',
    bounds: ATRIUM_BOUNDS,
    labelPos: { x: 0, z: 18.8 },
    signPos: { x: 0, z: 21.5 },
    cameraView: {
      pos: { x: 7.25, y: 2.35, z: 19.5 },
      lookAt: { x: 7.25, y: 1.5, z: -8.0 },
    },
  },
  // --- BACK ROW (z: -15.5 to -7.5) ---
  {
    id: 'ceo',
    bounds: { minX: -20.0, maxX: -9.0, minZ: -15.5, maxZ: -7.5 },
    isExecutive: true,
    hasLoungeCorner: true,
    labelPos: { x: -14.5, z: -11.5 },
    signPos: { x: -14.5, z: -7.5 },
    cameraView: {
      pos: { x: -14.5, y: 1.72, z: -7.65 },
      lookAt: { x: -13.6, y: 1.25, z: -12.6 },
    },
  },
  {
    id: 'planning',
    bounds: { minX: -5.5, maxX: 5.5, minZ: -15.5, maxZ: -7.5 },
    hasWallScreen: true,
    managerSplitX: -1.15,
    labelPos: { x: 0, z: -11.5 },
    signPos: { x: 0, z: -7.5 },
    cameraView: {
      pos: { x: 0, y: 1.72, z: -7.65 },
      lookAt: { x: 0, y: 1.22, z: -12.6 },
    },
  },
  {
    id: 'financial',
    bounds: { minX: 9.0, maxX: 20.0, minZ: -15.5, maxZ: -7.5 },
    managerSplitX: 13.05,
    hasPrivacyCubicles: true,
    labelPos: { x: 14.5, z: -11.5 },
    signPos: { x: 14.5, z: -7.5 },
    cameraView: {
      pos: { x: 14.5, y: 1.72, z: -7.65 },
      lookAt: { x: 14.5, y: 1.22, z: -12.6 },
    },
  },

  // --- MIDDLE ROW (z: -4.0 to +4.0) ---
  {
    id: 'quality',
    bounds: { minX: -20.0, maxX: -9.0, minZ: -4.0, maxZ: 4.0 },
    managerSplitX: -15.3,
    hasPrivacyCubicles: true,
    hasQualityPosters: true,
    hasWallSignCenter: true,
    labelPos: { x: -14.5, z: 0 },
    signPos: { x: -14.5, z: 4.0 },
    cameraView: {
      pos: { x: -14.3, y: 1.72, z: 3.85 },
      lookAt: { x: -14.5, y: 1.22, z: -1.2 },
    },
  },
  {
    id: 'legal',
    bounds: { minX: -5.5, maxX: 5.5, minZ: -4.0, maxZ: 4.0 },
    managerSplitX: -1.1,
    hasPrivacyCubicles: true,
    labelPos: { x: 0, z: 0 },
    signPos: { x: 0, z: 4.0 },
    cameraView: {
      pos: { x: 0, y: 1.72, z: 3.85 },
      lookAt: { x: 0, y: 1.22, z: -1.2 },
    },
  },
  {
    id: 'cx',
    bounds: { minX: 9.0, maxX: 20.0, minZ: -4.0, maxZ: 4.0 },
    managerSplitX: 12.85,
    hasPrivacyCubicles: true,
    hasWallSignCenter: true,
    labelPos: { x: 14.5, z: 0 },
    signPos: { x: 14.5, z: 4.0 },
    cameraView: {
      pos: { x: 14.5, y: 1.72, z: 3.85 },
      lookAt: { x: 14.5, y: 1.22, z: -1.2 },
    },
  },

  // --- FRONT ROW (z: +7.5 to +15.5) ---
  {
    id: 'analytics',
    bounds: { minX: -20.0, maxX: -9.0, minZ: 7.5, maxZ: 15.5 },
    hasWallScreen: true,
    managerSplitX: -15.6,
    labelPos: { x: -14.5, z: 11.5 },
    signPos: { x: -14.5, z: 15.5 },
    cameraView: {
      pos: { x: -14.5, y: 1.72, z: 15.35 },
      lookAt: { x: -14.5, y: 1.22, z: 10.6 },
    },
  },
  {
    id: 'tech_ai',
    bounds: { minX: -5.5, maxX: 5.5, minZ: 7.5, maxZ: 15.5 },
    managerSplitX: -1.55,
    hasPrivacyCubicles: true,
    hasTechCircuitWall: true,
    hasWallSignCenter: true,
    labelPos: { x: 0, z: 11.5 },
    signPos: { x: 0, z: 15.5 },
    cameraView: {
      pos: { x: 0, y: 1.72, z: 15.35 },
      lookAt: { x: 0, y: 1.22, z: 10.6 },
    },
  },
  {
    id: 'collections',
    bounds: { minX: 9.0, maxX: 20.0, minZ: 7.5, maxZ: 15.5 },
    hasPrivacyCubicles: true,
    hasWallSignCenter: true,
    labelPos: { x: 14.5, z: 11.5 },
    signPos: { x: 14.5, z: 15.5 },
    cameraView: {
      pos: { x: 13.0, y: 1.72, z: 15.35 },
      lookAt: { x: 13.6, y: 1.22, z: 10.6 },
    },
  },
];

// Exact 34 desks placed identically to the reference visual layout inside each 11m x 8m glass pavilion
export const DESKS: DeskPlacement[] = [
  // 01. CEO Office (1 desk) — Back Left (lounge corner on left, grand curved desk center-right)
  { employeeId: 'emp-majed', departmentId: 'ceo', x: -13.0, z: -12.6, rotationY: 0, isExecutiveDesk: true },

  // 09. Planning & KPIs (3 desks) — Back Center (1 manager desk left, 2 cubicles right)
  { employeeId: 'emp-ahmed', departmentId: 'planning', x: -3.2, z: -12.6, rotationY: 0, isExecutiveDesk: true },
  { employeeId: 'emp-mona', departmentId: 'planning', x: 0.6, z: -12.5, rotationY: 0 },
  { employeeId: 'emp-talal', departmentId: 'planning', x: 3.4, z: -12.5, rotationY: 0 },

  // 04. Financial Treatments (4 desks) — Back Right (1 manager desk left, 3 workstations in clean row right)
  { employeeId: 'emp-maha', departmentId: 'financial', x: 11.05, z: -12.4, rotationY: 0, isExecutiveDesk: true },
  { employeeId: 'emp-rakan', departmentId: 'financial', x: 14.3, z: -11.8, rotationY: 0 },
  { employeeId: 'emp-bader', departmentId: 'financial', x: 16.5, z: -11.8, rotationY: 0 },
  { employeeId: 'emp-dana', departmentId: 'financial', x: 18.7, z: -11.8, rotationY: 0 },

  // 06. Quality & Internal Control (3 desks) — Middle Left (1 manager desk left, 2 cubicles right)
  { employeeId: 'emp-mohammed', departmentId: 'quality', x: -17.4, z: -1.2, rotationY: 0, isExecutiveDesk: true },
  { employeeId: 'emp-amal', departmentId: 'quality', x: -13.5, z: -1.1, rotationY: 0 },
  { employeeId: 'emp-sami', departmentId: 'quality', x: -10.8, z: -1.1, rotationY: 0 },

  // 08. Legal Review (3 desks) — Middle Center (1 manager desk left, 2 cubicles right)
  { employeeId: 'emp-yousef', departmentId: 'legal', x: -3.2, z: -1.2, rotationY: 0, isExecutiveDesk: true },
  { employeeId: 'emp-ghaida', departmentId: 'legal', x: 0.8, z: -1.1, rotationY: 0 },
  { employeeId: 'emp-ibrahim', departmentId: 'legal', x: 3.5, z: -1.1, rotationY: 0 },

  // 05. Customer Experience & Complaints (4 desks) — Middle Right (1 manager desk left, 3 cubicles right)
  { employeeId: 'emp-haya', departmentId: 'cx', x: 11.2, z: -1.2, rotationY: 0, isExecutiveDesk: true },
  { employeeId: 'emp-ghada', departmentId: 'cx', x: 14.2, z: -1.1, rotationY: 0 },
  { employeeId: 'emp-mashael', departmentId: 'cx', x: 16.5, z: -1.1, rotationY: 0 },
  { employeeId: 'emp-lamia', departmentId: 'cx', x: 18.7, z: -1.1, rotationY: 0 },

  // 03. Portfolio Analytics & Data Quality (4 desks) — Front Left
  { employeeId: 'emp-abdulaziz', departmentId: 'analytics', x: -17.4, z: 10.3, rotationY: 0, isExecutiveDesk: true },
  { employeeId: 'emp-layan', departmentId: 'analytics', x: -11.8, z: 9.8, rotationY: 0 },
  { employeeId: 'emp-faisal', departmentId: 'analytics', x: -14.2, z: 13.0, rotationY: 0 },
  { employeeId: 'emp-omar', departmentId: 'analytics', x: -10.8, z: 13.0, rotationY: 0 },

  // 07. Tech & AI (4 desks) — Front Center (1 manager desk left, 3 cubicles right)
  { employeeId: 'emp-arwa', departmentId: 'tech_ai', x: -3.2, z: 10.3, rotationY: 0, isExecutiveDesk: true },
  { employeeId: 'emp-mansour', departmentId: 'tech_ai', x: -0.2, z: 10.4, rotationY: 0 },
  { employeeId: 'emp-ziyad', departmentId: 'tech_ai', x: 2.0, z: 10.4, rotationY: 0 },
  { employeeId: 'emp-abdulrahman', departmentId: 'tech_ai', x: 4.1, z: 10.4, rotationY: 0 },

  // 02. Collections (8 desks) — Front Right (6 open workstations left 2x3 + 2 enclosed offices right)
  { employeeId: 'emp-khalid', departmentId: 'collections', x: 17.8, z: 9.4, rotationY: -Math.PI / 2, isExecutiveDesk: true },
  { employeeId: 'emp-nawaf', departmentId: 'collections', x: 17.8, z: 13.4, rotationY: -Math.PI / 2, isExecutiveDesk: true },
  { employeeId: 'emp-fahad', departmentId: 'collections', x: 10.8, z: 9.3, rotationY: 0 },
  { employeeId: 'emp-turki', departmentId: 'collections', x: 13.8, z: 9.3, rotationY: 0 },
  { employeeId: 'emp-sara', departmentId: 'collections', x: 10.8, z: 11.6, rotationY: 0 },
  { employeeId: 'emp-noura', departmentId: 'collections', x: 13.8, z: 11.6, rotationY: 0 },
  { employeeId: 'emp-reem', departmentId: 'collections', x: 10.8, z: 13.9, rotationY: 0 },
  { employeeId: 'emp-joud', departmentId: 'collections', x: 13.8, z: 13.9, rotationY: 0 },
];

// Build glass pavilion walls + grand atrium curtain walls dynamically from the 9 pavilions
function generateWalls(): WallSegment[] {
  const walls: WallSegment[] = [
    // Grand Sunlit Atrium Curtain Walls (Left, Right, Rear, Front)
    { x1: -25.5, z1: -21.5, x2: -25.5, z2: 23.0, height: 8.5, kind: 'curtain_glass', thickness: 0.28 },
    { x1: 25.5, z1: -21.5, x2: 25.5, z2: 23.0, height: 8.5, kind: 'curtain_glass', thickness: 0.28 },
    { x1: -25.5, z1: -21.5, x2: 25.5, z2: -21.5, height: 8.5, kind: 'curtain_glass', thickness: 0.28 },
    // Front entrance curtain wall with wide 8m open portal (x: -4..+4)
    { x1: -25.5, z1: 23.0, x2: -4.0, z2: 23.0, height: 8.5, kind: 'curtain_glass', thickness: 0.28 },
    { x1: 4.0, z1: 23.0, x2: 25.5, z2: 23.0, height: 8.5, kind: 'curtain_glass', thickness: 0.28 },
  ];

  for (const room of ROOMS) {
    if (room.id === 'atrium') continue;
    const { minX, maxX, minZ, maxZ } = room.bounds;
    const cx = (minX + maxX) / 2;
    const doorHalf = 1.35; // 2.7m wide open doorway in front of every pavilion

    // Back solid architectural wood-slat & backlit shelving wall (-Z edge)
    walls.push({
      x1: minX,
      z1: minZ,
      x2: maxX,
      z2: minZ,
      height: 3.35,
      kind: 'pavilion_back',
      thickness: 0.18,
    });

    // Left & Right full clear glass walls
    walls.push({
      x1: minX,
      z1: minZ,
      x2: minX,
      z2: maxZ,
      height: 3.35,
      kind: 'pavilion_glass',
      thickness: 0.1,
    });
    walls.push({
      x1: maxX,
      z1: minZ,
      x2: maxX,
      z2: maxZ,
      height: 3.35,
      kind: 'pavilion_glass',
      thickness: 0.1,
    });

    // Front glass wall (+Z edge) with centered 2.7m open doorway (Planning also opens right office)
    const doorCenterX = room.id === 'collections' ? cx - 1.5 : cx;
    if (room.id === 'planning') {
      walls.push({
        x1: minX,
        z1: maxZ,
        x2: doorCenterX - doorHalf,
        z2: maxZ,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.1,
      });
      walls.push({
        x1: doorCenterX + doorHalf,
        z1: maxZ,
        x2: 2.75,
        z2: maxZ,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.1,
      });
      walls.push({
        x1: 4.35,
        z1: maxZ,
        x2: maxX,
        z2: maxZ,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.1,
      });
      // Glass divider between Mona (left) and Talal (right) cubicles
      walls.push({
        x1: 2.0,
        z1: minZ,
        x2: 2.0,
        z2: maxZ,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.07,
      });
    } else {
      walls.push({
        x1: minX,
        z1: maxZ,
        x2: doorCenterX - doorHalf,
        z2: maxZ,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.1,
      });
      walls.push({
        x1: doorCenterX + doorHalf,
        z1: maxZ,
        x2: maxX,
        z2: maxZ,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.1,
      });
    }

    // Internal glass manager office partition (left bay of each operational department)
    if (room.managerSplitX !== undefined) {
      const mx = room.managerSplitX;
      walls.push({
        x1: mx,
        z1: minZ,
        x2: mx,
        z2: minZ + 4.3,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.07,
      });
      // 1.55m doorway gap between z = minZ+4.3 and minZ+5.85
      walls.push({
        x1: mx,
        z1: minZ + 5.85,
        x2: mx,
        z2: maxZ,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.07,
      });
    }

    // Collections internal glass divider separating the 2 right-side enclosed manager offices
    if (room.id === 'collections') {
      const splitX = 15.8;
      // Vertical glass divider with doorways for Khalid (back) and Nawaf (front)
      walls.push({
        x1: splitX,
        z1: minZ,
        x2: splitX,
        z2: minZ + 1.0,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.08,
      });
      walls.push({
        x1: splitX,
        z1: minZ + 2.6,
        x2: splitX,
        z2: minZ + 5.2,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.08,
      });
      walls.push({
        x1: splitX,
        z1: minZ + 6.8,
        x2: splitX,
        z2: maxZ,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.08,
      });
      // Horizontal glass divider between Khalid and Nawaf offices
      walls.push({
        x1: splitX,
        z1: (minZ + maxZ) / 2,
        x2: maxX,
        z2: (minZ + maxZ) / 2,
        height: 3.35,
        kind: 'pavilion_glass',
        thickness: 0.08,
      });
    }
  }

  return walls;
}

export const WALL_SEGMENTS: WallSegment[] = generateWalls();

// Smooth 10s-style forward marble corridor drone flythrough matching the reference walkthrough video
export const DRONE_KEYFRAMES: DroneKeyframe[] = [
  {
    id: 'drone-corridor-start',
    zoneId: 'atrium',
    title: 'جولة الممر الرخامي — منظومة التحصيل الرقمي',
    subtitle: 'انطلاق سلس بين الواجهات الزجاجية المضاءة وانعكاسات الرخام',
    pos: { x: 7.25, y: 3.15, z: 22.0 },
    lookAt: { x: 7.25, y: 1.72, z: -20.2 },
  },
  {
    id: 'drone-corridor-front',
    zoneId: 'collections',
    title: 'إدارة التحصيل وإدارة التقنية والذكاء الاصطناعي',
    subtitle: 'تحليق مستقر بمحاذاة المكاتب الزجاجية على جانبي الممر',
    pos: { x: 7.25, y: 1.95, z: 12.8 },
    lookAt: { x: 7.25, y: 1.65, z: -20.2 },
  },
  {
    id: 'drone-corridor-mid',
    zoneId: 'cx',
    title: 'إدارة تجربة العملاء وإدارة المراجعة القانونية',
    subtitle: 'استعراض انسيابي لبيئة العمل الرقمية والإضاءة الخطية',
    pos: { x: 7.25, y: 1.88, z: 2.0 },
    lookAt: { x: 7.25, y: 1.62, z: -20.2 },
  },
  {
    id: 'drone-corridor-far',
    zoneId: 'financial',
    title: 'إدارة المعالجات المالية وإدارة التخطيط ومؤشرات الأداء',
    subtitle: 'الوصول إلى صدر الممر الرخامي واللوحات التفاعلية',
    pos: { x: 7.25, y: 2.0, z: -5.75 },
    lookAt: { x: -1.5, y: 1.45, z: -11.5 },
  },
  {
    id: 'drone-rear-ceo',
    zoneId: 'ceo',
    title: 'مكتب الرئيس التنفيذي الرقمي — ماجد',
    subtitle: 'الصف الخلفي يسار · المقر القيادي للمنظومة',
    pos: { x: -7.25, y: 2.1, z: -5.75 },
    lookAt: { x: -13.5, y: 1.35, z: -11.8 },
  },
  {
    id: 'drone-left-mid',
    zoneId: 'quality',
    title: 'الممر الأيسر — الجودة والرقابة والمراجعة القانونية',
    subtitle: 'جولة هادئة بمحاذاة أجنحة الجودة والرقابة الداخلية',
    pos: { x: -7.25, y: 1.95, z: 1.2 },
    lookAt: { x: -7.25, y: 1.52, z: 15.0 },
  },
  {
    id: 'drone-left-front',
    zoneId: 'analytics',
    title: 'إدارة تحليل المحافظ وجودة البيانات',
    subtitle: 'الصف الأمامي يسار · 4 مكاتب تحليلية متخصصة',
    pos: { x: -7.25, y: 2.2, z: 12.2 },
    lookAt: { x: -12.0, y: 1.35, z: 11.2 },
  },
  {
    id: 'drone-ascent',
    zoneId: 'atrium',
    title: 'إطلالة جوية شاملة — منظومة التحصيل الرقمي',
    subtitle: 'المبنى الزجاجي المتكامل — 9 وحدات إدارية و34 مكتبًا',
    pos: { x: 0, y: 18.8, z: 29.8 },
    lookAt: { x: 0, y: 0.8, z: -1.5 },
  },
];

function pointToSegmentDistSq(
  px: number,
  pz: number,
  x1: number,
  z1: number,
  x2: number,
  z2: number
): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) {
    const ox = px - x1;
    const oz = pz - z1;
    return ox * ox + oz * oz;
  }
  let t = ((px - x1) * dx + (pz - z1) * dz) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  const projX = x1 + t * dx;
  const projZ = z1 + t * dz;
  const ox = px - projX;
  const oz = pz - projZ;
  return ox * ox + oz * oz;
}

export function isPointWalkable(x: number, z: number, radius = 0.42): boolean {
  if (x < -24.5 || x > 24.5 || z < -20.5 || z > 24.0) return false;

  for (const w of WALL_SEGMENTS) {
    const minDist = radius + w.thickness * 0.5;
    if (pointToSegmentDistSq(x, z, w.x1, w.z1, w.x2, w.z2) < minDist * minDist) {
      return false;
    }
  }

  for (const d of DESKS) {
    const halfW = d.isExecutiveDesk ? 1.0 : 0.72;
    const halfD = 0.45;
    if (Math.abs(x - d.x) < halfW + radius * 0.5 && Math.abs(z - d.z) < halfD + radius * 0.5) {
      return false;
    }
  }

  return true;
}

export function resolveMovementCollision(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
  radius = 0.42
): { x: number; z: number } {
  if (isPointWalkable(toX, toZ, radius)) {
    return { x: toX, z: toZ };
  }
  if (isPointWalkable(toX, fromZ, radius)) {
    return { x: toX, z: fromZ };
  }
  if (isPointWalkable(fromX, toZ, radius)) {
    return { x: fromX, z: toZ };
  }
  return { x: fromX, z: fromZ };
}

export function getZoneAtPosition(x: number, z: number): ZoneId {
  for (const room of ROOMS) {
    if (room.id === 'atrium') continue;
    const { minX, maxX, minZ, maxZ } = room.bounds;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return room.id;
    }
  }
  return 'atrium';
}

export function getRoomById(id: ZoneId): RoomPlacement {
  return ROOMS.find((r) => r.id === id) ?? ROOMS[0];
}
