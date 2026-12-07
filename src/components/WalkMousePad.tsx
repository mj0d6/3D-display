import { useRef, useState } from 'react';
import type { MovementIntent } from '../three/OfficeSceneCanvas';

interface WalkMousePadProps {
  movementIntentRef: React.MutableRefObject<MovementIntent>;
  enteredBuilding: boolean;
  dockCollapsed: boolean;
  onEnterIfNeeded: () => void;
}

const MAX_PUCK_OFFSET_PX = 24;

export function WalkMousePad({
  movementIntentRef,
  enteredBuilding,
  dockCollapsed,
  onEnterIfNeeded,
}: WalkMousePadProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [puckOffset, setPuckOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState<boolean>(false);

  const updateVectorFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;

    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);

    // Gentle deadzone right at exact center before mouse movement starts
    if (dist < 4) {
      movementIntentRef.current.analogX = 0;
      movementIntentRef.current.analogY = 0;
      setPuckOffset({ x: 0, y: 0 });
      return;
    }

    const clamped = Math.min(dist, maxR);
    const scale = clamped / maxR;
    const nx = rawDx / dist;
    const ny = rawDy / dist;

    movementIntentRef.current.analogX = nx * scale;
    movementIntentRef.current.analogY = -ny * scale;
    setPuckOffset({
      x: nx * scale * MAX_PUCK_OFFSET_PX,
      y: ny * scale * MAX_PUCK_OFFSET_PX,
    });
  };

  const resetVector = () => {
    activePointerIdRef.current = null;
    movementIntentRef.current.analogX = 0;
    movementIntentRef.current.analogY = 0;
    setPuckOffset({ x: 0, y: 0 });
    setDragging(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!enteredBuilding) {
      onEnterIfNeeded();
    }
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateVectorFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateVectorFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetVector();
  };

  // Place cleanly in the bottom-right corner on desktop, and clearly above the dock on narrow screens
  const bottomPositionClass = dockCollapsed
    ? 'bottom-14 right-3 sm:right-5'
    : 'bottom-44 sm:bottom-28 xl:bottom-5 right-3 sm:right-5';

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="ماوس الحركة للتجول الحر"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      className={`fixed ${bottomPositionClass} z-20 w-24 h-24 sm:w-28 sm:h-28 rounded-full overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing shadow-xl transition-opacity duration-150 ${
        dragging ? 'opacity-90 scale-[1.03]' : 'opacity-65 hover:opacity-85'
      }`}
    >
      <img
        src="/assets/aistudio/0D56F23A-5B58-4086-A245-7FB564679657_655b2087.png"
        alt="أسهم التحرك للتجول الحر"
        draggable={false}
        className="w-full h-full object-cover scale-[1.06] pointer-events-none"
      />
      <div
        aria-hidden="true"
        style={{
          transform: `translate(calc(-50% + ${puckOffset.x}px), calc(-50% + ${puckOffset.y}px))`,
        }}
        className={`absolute left-1/2 top-1/2 w-5 h-5 rounded-full border pointer-events-none transition-opacity ${
          dragging
            ? 'bg-amber-600/75 border-stone-900/60 opacity-100'
            : 'bg-stone-900/15 border-stone-800/30 opacity-60'
        }`}
      />
    </div>
  );
}
