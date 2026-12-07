import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Film,
  Layers,
  MessageSquare,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Users,
} from 'lucide-react';
import { DRONE_KEYFRAMES } from './architecture/floorplan';
import { DepartmentPhotoModal } from './components/DepartmentPhotoModal';
import { EmployeeDialogueDrawer } from './components/EmployeeDialogueDrawer';
import { NavigatorDrawer } from './components/NavigatorDrawer';
import { WalkMousePad } from './components/WalkMousePad';
import {
  ORGANIZATION_NAME,
  TOTAL_EMPLOYEES,
  type EmployeeSpec,
  type ZoneId,
} from './data/organization';
import {
  OfficeSceneCanvas,
  type CameraTargetRequest,
  type MovementIntent,
  type ViewMode,
} from './three/OfficeSceneCanvas';

export default function App() {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [enteredBuilding, setEnteredBuilding] = useState<boolean>(isAutostart);
  const [viewMode, setViewMode] = useState<ViewMode>('walk');
  const [dronePlaying, setDronePlaying] = useState<boolean>(false);
  const [droneIndex, setDroneIndex] = useState<number>(0);
  const [activeZoneId, setActiveZoneId] = useState<ZoneId>('atrium');
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeSpec | null>(null);
  const [nearbyEmployee, setNearbyEmployee] = useState<EmployeeSpec | null>(null);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<'departments' | 'employees' | 'floorplan'>('departments');
  const [photoModalOpen, setPhotoModalOpen] = useState<boolean>(false);
  const [photoModalZoneId, setPhotoModalZoneId] = useState<ZoneId>('atrium');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [targetRequest, setTargetRequest] = useState<CameraTargetRequest | null>(null);

  const movementIntentRef = useRef<MovementIntent>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    analogX: 0,
    analogY: 0,
  });

  const issueTarget = useCallback(
    (req: Omit<CameraTargetRequest, 'id'>) => {
      setTargetRequest({ ...req, id: Date.now() + Math.random() });
    },
    []
  );

  // Sync autostart inside main marble corridor if requested
  useEffect(() => {
    if (isAutostart) {
      issueTarget({ kind: 'corridor' });
    }
  }, [isAutostart, issueTarget]);

  const handleEnterCorridors = () => {
    setEnteredBuilding(true);
    setViewMode('walk');
    setDronePlaying(false);
    issueTarget({ kind: 'corridor' });
  };

  const handleStartDrone = () => {
    setEnteredBuilding(true);
    setSelectedEmployee(null);
    setDrawerOpen(false);
    setPhotoModalOpen(false);
    setViewMode('drone');
    setDroneIndex(0);
    setDronePlaying(true);
  };

  const handleSelectZone = (zoneId: ZoneId) => {
    setEnteredBuilding(true);
    setSelectedEmployee(null);
    setDronePlaying(false);
    setViewMode('walk');
    setActiveZoneId(zoneId);
    issueTarget({ kind: 'zone', zoneId });
    setDrawerOpen(false);
  };

  const handleSelectEmployee = useCallback(
    (emp: EmployeeSpec) => {
      setEnteredBuilding(true);
      setDronePlaying(false);
      setViewMode('walk');
      setSelectedEmployee(emp);
      setActiveZoneId(emp.departmentId);
      setDrawerOpen(false);
      setPhotoModalOpen(false);
      issueTarget({ kind: 'employee', employeeId: emp.id });
    },
    [issueTarget]
  );

  const handleOpenPhoto = (zoneId: ZoneId) => {
    setPhotoModalZoneId(zoneId);
    setPhotoModalOpen(true);
  };

  const openDrawerTab = (tab: 'departments' | 'employees' | 'floorplan') => {
    if (drawerOpen && drawerTab === tab) {
      setDrawerOpen(false);
    } else {
      setDrawerTab(tab);
      setDrawerOpen(true);
    }
  };

  return (
    <main
      className="relative w-screen h-screen overflow-hidden bg-[#cddae6] text-stone-100"
      data-zone={activeZoneId}
      data-mode={viewMode}
    >
      {/* Full-Viewport 3D Architectural Canvas */}
      <OfficeSceneCanvas
        viewMode={viewMode}
        dronePlaying={dronePlaying}
        droneIndex={droneIndex}
        selectedEmployeeId={selectedEmployee?.id ?? null}
        targetRequest={targetRequest}
        movementIntentRef={movementIntentRef}
        onZoneChange={setActiveZoneId}
        onEmployeeSelect={handleSelectEmployee}
        onDroneKeyframeChange={setDroneIndex}
        onNearbyEmployeeChange={setNearbyEmployee}
      />

      <h1 className="sr-only">{ORGANIZATION_NAME}</h1>

      <h1 className="sr-only">{ORGANIZATION_NAME}</h1>

      {/* Desktop Floorplan Shortcut once inside */}
      {enteredBuilding && (
        <header className="fixed top-0 inset-x-0 z-20 px-4 py-2.5 hidden sm:flex items-center justify-end pointer-events-none">
          <button
            type="button"
            onClick={() => openDrawerTab('floorplan')}
            className="pointer-events-auto px-3.5 py-2 rounded-xl bg-white/75 hover:bg-white/95 text-stone-900 border border-white/80 text-xs font-semibold shadow-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            مخطط المبنى
          </button>
        </header>
      )}

      {/* Proximity Prompt when near an employee desk */}
      {nearbyEmployee && !selectedEmployee && viewMode === 'walk' && enteredBuilding && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={() => handleSelectEmployee(nearbyEmployee)}
            className="px-4 py-2 rounded-xl bg-stone-950/95 border border-amber-500/70 text-stone-100 shadow-2xl hover:bg-stone-900 transition-colors cursor-pointer flex items-center gap-2 text-xs whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4 text-amber-400" />
            <span>
              مقابلة <strong className="text-amber-300">{nearbyEmployee.firstName}</strong> ({nearbyEmployee.title}) · اضغط E
            </span>
          </button>
        </div>
      )}

      {/* Circular Translucent Mouse Movement Pad at Bottom-Right in Free-Walk Mode */}
      {viewMode === 'walk' && !drawerOpen && !photoModalOpen && !selectedEmployee && (
        <WalkMousePad
          movementIntentRef={movementIntentRef}
          enteredBuilding={enteredBuilding}
          dockCollapsed={dockCollapsed}
          onEnterIfNeeded={handleEnterCorridors}
        />
      )}

      {/* Drawers & Realistic Design Gallery Modal */}
      <NavigatorDrawer
        open={drawerOpen}
        initialTab={drawerTab}
        activeZoneId={activeZoneId}
        onClose={() => setDrawerOpen(false)}
        onSelectZone={handleSelectZone}
        onSelectEmployee={handleSelectEmployee}
        onOpenPhoto={handleOpenPhoto}
      />

      <EmployeeDialogueDrawer
        employee={selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
      />

      <DepartmentPhotoModal
        open={photoModalOpen}
        zoneId={photoModalZoneId}
        onClose={() => setPhotoModalOpen(false)}
        onSelectZoneIn3D={handleSelectZone}
      />

      {/* Unified Collapsible Bottom Control Dock */}
      <div
        className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(940px,95vw)] transition-transform duration-300 ${
          dockCollapsed ? 'translate-y-[calc(100%-2.25rem)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse Toggle Tab */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setDockCollapsed((c) => !c)}
            aria-label={dockCollapsed ? 'إظهار شريط التحكم' : 'إخفاء شريط التحكم'}
            className="px-3 py-1 rounded-lg bg-white/75 hover:bg-white/95 border border-white/80 text-[11px] font-medium text-stone-800 flex items-center gap-1 cursor-pointer shadow-md transition-colors"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'إظهار الأدوات' : 'إخفاء الأدوات'}</span>
          </button>
        </div>

        {/* Main Dock Surface (Translucent White) */}
        <nav
          aria-label="أدوات التنقل والجولة الافتراضية"
          className="bg-white/70 border border-white/80 rounded-xl px-3 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2 text-stone-900"
        >
          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-900/5 border border-stone-300/70">
            <button
              type="button"
              onClick={() => {
                setDronePlaying(false);
                setViewMode('walk');
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'walk'
                  ? 'bg-amber-500 text-stone-950 font-semibold shadow-sm'
                  : 'text-stone-800 hover:bg-white/75 hover:text-stone-950'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>تجول حر</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEnteredBuilding(true);
                setSelectedEmployee(null);
                setViewMode('drone');
                setDronePlaying(true);
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'drone'
                  ? 'bg-amber-500 text-stone-950 font-semibold shadow-sm'
                  : 'text-stone-800 hover:bg-white/75 hover:text-stone-950'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>جولة الدرون</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEnteredBuilding(true);
                setDronePlaying(false);
                setSelectedEmployee(null);
                setViewMode('isometric');
              }}
              className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'isometric'
                  ? 'bg-amber-500 text-stone-950 font-semibold shadow-sm'
                  : 'text-stone-800 hover:bg-white/75 hover:text-stone-950'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>منظور إيزومتري</span>
            </button>
          </div>

          {/* Drone Walkthrough Playback Controls OR Quick Location Jump */}
          {viewMode === 'drone' ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="المشهد السابق"
                onClick={() =>
                  setDroneIndex(
                    (i) => (i - 1 + DRONE_KEYFRAMES.length) % DRONE_KEYFRAMES.length
                  )
                }
                className="p-2 rounded-lg bg-white/75 hover:bg-white border border-stone-300/80 text-stone-800 cursor-pointer"
              >
                <SkipForward className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label={dronePlaying ? 'إيقاف الجولة' : 'تشغيل الجولة'}
                onClick={() => setDronePlaying((p) => !p)}
                className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
              >
                {dronePlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{dronePlaying ? 'إيقاف مؤقت' : 'استئناف'}</span>
              </button>
              <button
                type="button"
                aria-label="المشهد التالي"
                onClick={() => setDroneIndex((i) => (i + 1) % DRONE_KEYFRAMES.length)}
                className="p-2 rounded-lg bg-white/75 hover:bg-white border border-stone-300/80 text-stone-800 cursor-pointer"
              >
                <SkipBack className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs text-stone-700 font-semibold tabular-nums px-1.5">
                {droneIndex + 1} / {DRONE_KEYFRAMES.length}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEnteredBuilding(true);
                  setDronePlaying(false);
                  setViewMode('walk');
                  issueTarget({ kind: 'overview' });
                }}
                className="px-2.5 py-1.5 rounded-lg bg-white/70 hover:bg-white border border-stone-300/80 text-xs font-medium text-stone-800 cursor-pointer whitespace-nowrap"
              >
                إطلالة علوية
              </button>
              <button
                type="button"
                onClick={handleEnterCorridors}
                className="px-2.5 py-1.5 rounded-lg bg-white/70 hover:bg-white border border-stone-300/80 text-xs font-medium text-stone-800 cursor-pointer whitespace-nowrap"
              >
                الممرات
              </button>
              <button
                type="button"
                onClick={() => handleSelectZone('ceo')}
                className="px-2.5 py-1.5 rounded-lg bg-white/70 hover:bg-white border border-stone-300/80 text-xs font-medium text-stone-800 cursor-pointer whitespace-nowrap"
              >
                المدير التنفيذي
              </button>
            </div>
          )}

          {/* Directory Triggers */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openDrawerTab('departments')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                drawerOpen && drawerTab === 'departments'
                  ? 'bg-amber-500/90 border-amber-600 text-stone-950 font-semibold'
                  : 'bg-white/70 border-stone-300/80 text-stone-800 hover:bg-white'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>الإدارات (8)</span>
            </button>

            <button
              type="button"
              onClick={() => openDrawerTab('employees')}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                drawerOpen && drawerTab === 'employees'
                  ? 'bg-amber-500/90 border-amber-600 text-stone-950 font-semibold'
                  : 'bg-white/70 border-stone-300/80 text-stone-800 hover:bg-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span className="tabular-nums">الموظفون ({TOTAL_EMPLOYEES})</span>
            </button>
          </div>
        </nav>
      </div>
    </main>
  );
}
