import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DRONE_KEYFRAMES,
  ROOMS,
  getRoomById,
  getZoneAtPosition,
  resolveMovementCollision,
} from '../architecture/floorplan';
import { getDepartmentById, type EmployeeSpec, type ZoneId } from '../data/organization';
import { buildArchitecturalBuilding } from './building';
import { buildEmployeesAndDesks, type EmployeeActor } from './employees';
import { createTextureLibrary } from './textures';

export type ViewMode = 'walk' | 'drone' | 'isometric';

export interface CameraTargetRequest {
  id: number;
  kind: 'zone' | 'employee' | 'overview' | 'corridor';
  zoneId?: ZoneId;
  employeeId?: string;
}

export interface MovementIntent {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  analogX?: number;
  analogY?: number;
}

interface OfficeSceneCanvasProps {
  viewMode: ViewMode;
  dronePlaying: boolean;
  droneIndex: number;
  selectedEmployeeId: string | null;
  targetRequest: CameraTargetRequest | null;
  movementIntentRef: React.MutableRefObject<MovementIntent>;
  onZoneChange: (zoneId: ZoneId) => void;
  onEmployeeSelect: (employee: EmployeeSpec) => void;
  onDroneKeyframeChange: (index: number) => void;
  onNearbyEmployeeChange: (employee: EmployeeSpec | null) => void;
}

const _vec3 = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _splinePos = new THREE.Vector3();
const _splineLook = new THREE.Vector3();

export function OfficeSceneCanvas({
  viewMode,
  dronePlaying,
  droneIndex,
  selectedEmployeeId,
  targetRequest,
  movementIntentRef,
  onZoneChange,
  onEmployeeSelect,
  onDroneKeyframeChange,
  onNearbyEmployeeChange,
}: OfficeSceneCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelsContainerRef = useRef<HTMLDivElement | null>(null);

  const viewModeRef = useRef<ViewMode>(viewMode);
  const dronePlayingRef = useRef<boolean>(dronePlaying);
  const droneIndexRef = useRef<number>(droneIndex);
  const selectedEmpRef = useRef<string | null>(selectedEmployeeId);
  const callbacksRef = useRef({
    onZoneChange,
    onEmployeeSelect,
    onDroneKeyframeChange,
    onNearbyEmployeeChange,
  });

  viewModeRef.current = viewMode;
  dronePlayingRef.current = dronePlaying;
  droneIndexRef.current = droneIndex;
  selectedEmpRef.current = selectedEmployeeId;
  callbacksRef.current = {
    onZoneChange,
    onEmployeeSelect,
    onDroneKeyframeChange,
    onNearbyEmployeeChange,
  };

  const flightRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
    isIsometric: boolean;
  }>({
    active: false,
    targetPos: new THREE.Vector3(0, 20.6, 31.8),
    targetLook: new THREE.Vector3(0, 0.8, -1.5),
    isIsometric: false,
  });

  const actorsRef = useRef<EmployeeActor[]>([]);
  const droneProgressRef = useRef<number>(0);
  const lastDroneReportedIdxRef = useRef<number>(-1);
  const droneJustEnteredRef = useRef<boolean>(false);

  // Sync camera flights when viewMode or droneIndex jumps manually
  useEffect(() => {
    if (viewMode === 'isometric') {
      flightRef.current = {
        active: true,
        targetPos: new THREE.Vector3(0, 21.8, 32.5),
        targetLook: new THREE.Vector3(0, 0.6, -1.5),
        isIsometric: true,
      };
    } else if (viewMode === 'drone') {
      const totalSegments = DRONE_KEYFRAMES.length;
      if (droneIndex !== lastDroneReportedIdxRef.current) {
        droneProgressRef.current = (droneIndex % totalSegments) / totalSegments;
        lastDroneReportedIdxRef.current = droneIndex;
      }
      droneJustEnteredRef.current = true;
      flightRef.current.active = false;
      flightRef.current.isIsometric = false;
    } else {
      lastDroneReportedIdxRef.current = -1;
      if (flightRef.current.isIsometric) {
        flightRef.current = {
          active: true,
          targetPos: new THREE.Vector3(7.25, 2.0, 19.5),
          targetLook: new THREE.Vector3(7.25, 1.55, -8.0),
          isIsometric: false,
        };
      }
    }
  }, [viewMode, droneIndex]);

  useEffect(() => {
    if (!targetRequest) return;
    if (targetRequest.kind === 'overview') {
      flightRef.current = {
        active: true,
        targetPos: new THREE.Vector3(0, 20.6, 31.8),
        targetLook: new THREE.Vector3(0, 0.8, -1.5),
        isIsometric: false,
      };
    } else if (targetRequest.kind === 'corridor') {
      flightRef.current = {
        active: true,
        targetPos: new THREE.Vector3(7.25, 2.0, 19.5),
        targetLook: new THREE.Vector3(7.25, 1.55, -8.0),
        isIsometric: false,
      };
    } else if (targetRequest.kind === 'zone' && targetRequest.zoneId) {
      const room = getRoomById(targetRequest.zoneId);
      flightRef.current = {
        active: true,
        targetPos: new THREE.Vector3(room.cameraView.pos.x, room.cameraView.pos.y, room.cameraView.pos.z),
        targetLook: new THREE.Vector3(room.cameraView.lookAt.x, room.cameraView.lookAt.y, room.cameraView.lookAt.z),
        isIsometric: false,
      };
    } else if (targetRequest.kind === 'employee' && targetRequest.employeeId) {
      const actor = actorsRef.current.find((a) => a.employee.id === targetRequest.employeeId);
      if (actor) {
        flightRef.current = {
          active: true,
          targetPos: actor.approachCameraPos.clone(),
          targetLook: actor.approachLookAt.clone(),
          isIsometric: false,
        };
      }
    }
  }, [targetRequest]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcddae6);
    scene.fog = new THREE.FogExp2(0xd5e0e8, 0.0038);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.15, 240);
    // Start at the exact elevated architectural vantage matching IMG_8835 (all 9 pavilions + slanted windows)
    camera.position.set(0, 20.6, 31.8);
    const lookTarget = new THREE.Vector3(0, 0.8, -1.5);
    camera.lookAt(lookTarget);

    // Studio PBR Reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Calibrated Architectural Contrast: Cool Skylight vs Warm Interior Tungsten Glow
    const hemiLight = new THREE.HemisphereLight(0xf0f6fc, 0x766450, 0.42);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffeed4, 0.95);
    sunLight.position.set(18, 34, 24);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 100;
    const d = 32;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xcce2f8, 0.44);
    rimLight.position.set(-22, 18, -24);
    scene.add(rimLight);

    // Warm golden tungsten interior fill lights along glass pavilions & corridors
    const warmFills: Array<[number, number, number]> = [
      [-14.5, 3.05, -11.5],
      [0, 3.05, -11.5],
      [14.5, 3.05, -11.5],
      [7.25, 3.25, 0],
      [-7.25, 3.25, 0],
      [0, 3.05, 11.5],
    ];
    for (const [lx, ly, lz] of warmFills) {
      const pt = new THREE.PointLight(0xffc773, 1.55, 22, 1.45);
      pt.position.set(lx, ly, lz);
      scene.add(pt);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createTextureLibrary(maxAniso);
    const building = buildArchitecturalBuilding(textures, isSoftwareGl);
    scene.add(building.root);

    const employeesRig = buildEmployeesAndDesks(textures);
    scene.add(employeesRig.root);
    actorsRef.current = employeesRig.actors;

    // Continuous Catmull-Rom 3D Spline for Smooth Aerial Drone Walkthrough
    const posPoints = DRONE_KEYFRAMES.map((k) => new THREE.Vector3(k.pos.x, k.pos.y, k.pos.z));
    const lookPoints = DRONE_KEYFRAMES.map((k) => new THREE.Vector3(k.lookAt.x, k.lookAt.y, k.lookAt.z));
    const dronePosCurve = new THREE.CatmullRomCurve3(posPoints, true, 'centripetal', 0.5);
    const droneLookCurve = new THREE.CatmullRomCurve3(lookPoints, true, 'centripetal', 0.5);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // DOM Overlay Labels Pool
    const labelContainer = labelsContainerRef.current;
    const empLabels: Array<{ actor: EmployeeActor; el: HTMLButtonElement }> = [];
    const zoneLabels: Array<{ zoneId: ZoneId; pos: THREE.Vector3; el: HTMLButtonElement }> = [];

    if (labelContainer) {
      labelContainer.innerHTML = '';

      for (const actor of employeesRig.actors) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'absolute top-0 left-0 px-2.5 py-1 rounded-md bg-stone-950/90 text-stone-100 border border-amber-400/45 shadow-lg text-xs pointer-events-auto cursor-pointer transition-opacity duration-150 hover:bg-stone-900 hover:border-amber-300';
        btn.style.display = 'none';
        btn.style.transform = 'translate(-50%, -100%)';
        btn.setAttribute('aria-label', `مقابلة ${actor.employee.firstName} - ${actor.employee.title}`);
        btn.innerHTML = `<span class="font-bold text-amber-300">${actor.employee.firstName}</span> <span class="text-stone-300">· ${actor.employee.title}</span>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          callbacksRef.current.onEmployeeSelect(actor.employee);
        });
        labelContainer.appendChild(btn);
        empLabels.push({ actor, el: btn });
      }

      for (const room of ROOMS) {
        if (room.id === 'atrium') continue;
        const dept = getDepartmentById(room.id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className =
          'absolute top-0 left-0 px-3 py-1.5 rounded-lg bg-stone-950/92 text-stone-50 border border-amber-500/45 shadow-xl text-xs pointer-events-auto cursor-pointer hover:border-amber-400 hover:bg-stone-900 whitespace-nowrap';
        btn.style.display = 'none';
        btn.style.transform = 'translate(-50%, -50%)';
        btn.setAttribute('aria-label', `الانتقال إلى ${dept.name}`);
        btn.innerHTML = `<span class="font-bold">${dept.name}</span> <span class="text-amber-300 tabular-nums">(${dept.deskCount})</span>`;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          flightRef.current = {
            active: true,
            targetPos: new THREE.Vector3(room.cameraView.pos.x, room.cameraView.pos.y, room.cameraView.pos.z),
            targetLook: new THREE.Vector3(room.cameraView.lookAt.x, room.cameraView.lookAt.y, room.cameraView.lookAt.z),
            isIsometric: false,
          };
          callbacksRef.current.onZoneChange(room.id);
        });
        labelContainer.appendChild(btn);
        zoneLabels.push({
          zoneId: room.id,
          pos: new THREE.Vector3(room.labelPos.x, 2.2, room.labelPos.z),
          el: btn,
        });
      }
    }

    let yaw = 0;
    let pitch = -0.35;
    let isoOrbitAngle = 0;
    let isoRadius = 26;
    let isoHeight = 16.5;

    const syncAnglesFromLookTarget = () => {
      _vec3.subVectors(lookTarget, camera.position).normalize();
      yaw = Math.atan2(-_vec3.x, -_vec3.z);
      pitch = Math.asin(THREE.MathUtils.clamp(_vec3.y, -0.85, 0.85));
    };
    syncAnglesFromLookTarget();

    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      keys[e.code] = true;

      if (e.code === 'KeyE' && viewModeRef.current === 'walk') {
        let closest: EmployeeActor | null = null;
        let bestDist = 4.2;
        for (const actor of employeesRig.actors) {
          const d = actor.deskWorldPos.distanceTo(camera.position);
          if (d < bestDist) {
            bestDist = d;
            closest = actor;
          }
        }
        if (closest) {
          callbacksRef.current.onEmployeeSelect(closest.employee);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let isDragging = false;
    let dragDistance = 0;
    let lastX = 0;
    let lastY = 0;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragDistance = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      dragDistance += Math.abs(dx) + Math.abs(dy);
      lastX = e.clientX;
      lastY = e.clientY;

      if (dragDistance > 4) {
        flightRef.current.active = false;
      }

      if (viewModeRef.current === 'isometric') {
        isoOrbitAngle -= dx * 0.006;
        isoHeight = THREE.MathUtils.clamp(isoHeight + dy * 0.1, 10, 42);
      } else if (viewModeRef.current === 'walk') {
        yaw -= dx * 0.0042;
        pitch = THREE.MathUtils.clamp(pitch - dy * 0.0032, -0.78, 0.75);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;

      if (dragDistance < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(employeesRig.hitProxies, false);
        if (hits.length > 0) {
          const empId = hits[0].object.userData.employeeId as string | undefined;
          const actor = employeesRig.actors.find((a) => a.employee.id === empId);
          if (actor) {
            callbacksRef.current.onEmployeeSelect(actor.employee);
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (viewModeRef.current === 'isometric') {
        isoRadius = THREE.MathUtils.clamp(isoRadius + e.deltaY * 0.03, 18, 56);
        isoHeight = THREE.MathUtils.clamp(isoHeight + e.deltaY * 0.02, 10, 42);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastReportedZone: ZoneId = 'atrium';
    let lastNearbyId: string | null = null;
    let lastHudPoll = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const updateProjectedLabels = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const isIso = viewModeRef.current === 'isometric';

      for (const item of zoneLabels) {
        if (!isIso) {
          item.el.style.display = 'none';
          continue;
        }
        _proj.copy(item.pos).project(camera);
        if (_proj.z > 1) {
          item.el.style.display = 'none';
          continue;
        }
        const sx = (_proj.x * 0.5 + 0.5) * w;
        const sy = (-_proj.y * 0.5 + 0.5) * h;
        item.el.style.display = 'block';
        item.el.style.left = `${sx}px`;
        item.el.style.top = `${sy}px`;
      }

      for (const item of empLabels) {
        if (isIso) {
          item.el.style.display = 'none';
          continue;
        }
        const dist = camera.position.distanceTo(item.actor.headWorldPos);
        const isSelected = selectedEmpRef.current === item.actor.employee.id;
        if (dist > 10.5 && !isSelected) {
          item.el.style.display = 'none';
          continue;
        }
        _proj
          .set(item.actor.headWorldPos.x, item.actor.headWorldPos.y + 0.42, item.actor.headWorldPos.z)
          .project(camera);

        if (_proj.z > 1 || _proj.z < -1) {
          item.el.style.display = 'none';
          continue;
        }
        const sx = (_proj.x * 0.5 + 0.5) * w;
        const sy = (-_proj.y * 0.5 + 0.5) * h;
        if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) {
          item.el.style.display = 'none';
          continue;
        }
        item.el.style.display = 'block';
        item.el.style.left = `${sx}px`;
        item.el.style.top = `${sy}px`;
        item.el.style.opacity = isSelected
          ? '1'
          : String(THREE.MathUtils.clamp(1.25 - dist / 10.5, 0.45, 1));
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = Math.max(0.016, (now - lastTime) / 1000);
      const dt = Math.min(rawDt, 0.1);
      lastTime = now;
      elapsed += dt;

      employeesRig.updateAnimations(elapsed);

      if (flightRef.current.active) {
        const alpha = isSoftwareGl ? 0.94 : 1 - Math.exp(-7.2 * dt);
        camera.position.lerp(flightRef.current.targetPos, alpha);
        lookTarget.lerp(flightRef.current.targetLook, alpha);
        camera.lookAt(lookTarget);
        syncAnglesFromLookTarget();

        if (
          isSoftwareGl ||
          (camera.position.distanceTo(flightRef.current.targetPos) < 0.22 &&
            lookTarget.distanceTo(flightRef.current.targetLook) < 0.22)
        ) {
          camera.position.copy(flightRef.current.targetPos);
          lookTarget.copy(flightRef.current.targetLook);
          camera.lookAt(lookTarget);
          syncAnglesFromLookTarget();
          flightRef.current.active = false;
        }
      } else if (viewModeRef.current === 'drone') {
        // Smooth, steady 10s-style architectural drone walkthrough along Catmull-Rom marble corridor spline
        const splineDt = isSoftwareGl ? Math.min(rawDt, 0.45) : dt;
        if (droneJustEnteredRef.current) {
          droneJustEnteredRef.current = false;
          const t0 = droneProgressRef.current;
          dronePosCurve.getPointAt(t0, _splinePos);
          droneLookCurve.getPointAt(t0, _splineLook);
          if (camera.position.y > 6.5 || isSoftwareGl) {
            camera.position.copy(_splinePos);
            lookTarget.copy(_splineLook);
          }
        } else if (dronePlayingRef.current) {
          const cycleDurationSec = 28;
          droneProgressRef.current = (droneProgressRef.current + splineDt / cycleDurationSec) % 1;
        }
        const t = droneProgressRef.current;
        dronePosCurve.getPointAt(t, _splinePos);
        droneLookCurve.getPointAt(t, _splineLook);

        const smoothAlpha = isSoftwareGl ? 0.9 : 1 - Math.exp(-6.2 * splineDt);
        camera.position.lerp(_splinePos, smoothAlpha);
        lookTarget.lerp(_splineLook, smoothAlpha);
        camera.lookAt(lookTarget);
        syncAnglesFromLookTarget();

        const kfIdx = Math.floor(t * DRONE_KEYFRAMES.length) % DRONE_KEYFRAMES.length;
        if (kfIdx !== lastDroneReportedIdxRef.current) {
          lastDroneReportedIdxRef.current = kfIdx;
          callbacksRef.current.onDroneKeyframeChange(kfIdx);
        }
      } else if (viewModeRef.current === 'isometric') {
        const centerZ = -1.5;
        const targetX = Math.sin(isoOrbitAngle) * isoRadius;
        const targetZ = centerZ + Math.cos(isoOrbitAngle) * isoRadius;
        const alpha = 1 - Math.exp(-6 * dt);
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, alpha);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, isoHeight, alpha);
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, alpha);
        lookTarget.set(0, 0.6, centerZ);
        camera.lookAt(lookTarget);
      } else {
        // Walk mode
        const intent = movementIntentRef.current;
        const keyFwd =
          (keys['KeyW'] || keys['ArrowUp'] || intent.forward ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] || intent.backward ? 1 : 0);
        const keyStrafe =
          (keys['KeyD'] || keys['ArrowRight'] || intent.right ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] || intent.left ? 1 : 0);
        const moveFwd = THREE.MathUtils.clamp(keyFwd + (intent.analogY ?? 0), -1, 1);
        const moveStrafe = THREE.MathUtils.clamp(keyStrafe + (intent.analogX ?? 0), -1, 1);

        if (Math.abs(moveFwd) > 0.01 || Math.abs(moveStrafe) > 0.01) {
          _forward.set(-Math.sin(yaw), 0, -Math.cos(yaw)).normalize();
          _right.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

          const speed = 5.4 * dt;
          const nextX =
            camera.position.x + (_forward.x * moveFwd + _right.x * moveStrafe) * speed;
          const nextZ =
            camera.position.z + (_forward.z * moveFwd + _right.z * moveStrafe) * speed;

          const resolved = resolveMovementCollision(
            camera.position.x,
            camera.position.z,
            nextX,
            nextZ
          );
          camera.position.x = resolved.x;
          camera.position.z = resolved.z;
        }

        // Only damp down to eye level if we didn't intentionally spawn at the aerial overview
        if (camera.position.y < 6.0) {
          camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.75, 1 - Math.exp(-8 * dt));
        }

        lookTarget.set(
          camera.position.x - Math.sin(yaw) * Math.cos(pitch) * 4,
          camera.position.y + Math.sin(pitch) * 4,
          camera.position.z - Math.cos(yaw) * Math.cos(pitch) * 4
        );
        camera.lookAt(lookTarget);
      }

      // Throttled HUD updates
      if (now - lastHudPoll > 140) {
        lastHudPoll = now;
        const zId = getZoneAtPosition(camera.position.x, camera.position.z);
        if (zId !== lastReportedZone) {
          lastReportedZone = zId;
          callbacksRef.current.onZoneChange(zId);
        }

        if (viewModeRef.current === 'walk' && camera.position.y < 5) {
          let nearest: EmployeeActor | null = null;
          let minD = 3.8;
          for (const actor of employeesRig.actors) {
            const d = actor.deskWorldPos.distanceTo(camera.position);
            if (d < minD) {
              minD = d;
              nearest = actor;
            }
          }
          const nearId = nearest ? nearest.employee.id : null;
          if (nearId !== lastNearbyId) {
            lastNearbyId = nearId;
            callbacksRef.current.onNearbyEmployeeChange(nearest ? nearest.employee : null);
          }
        } else if (lastNearbyId !== null) {
          lastNearbyId = null;
          callbacksRef.current.onNearbyEmployeeChange(null);
        }
      }

      updateProjectedLabels();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      employeesRig.dispose();
      building.dispose();
      textures.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [movementIntentRef]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#cddae6]" data-testid="office-3d-viewport">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      <div
        ref={labelsContainerRef}
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        aria-hidden="false"
      />
    </div>
  );
}
