import { ChevronLeft, ChevronRight, Compass, Flame } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { SteeringMode } from '../types/game';

type Button = 'left' | 'right' | 'throttle' | 'brake' | 'drift' | 'nitro';

interface Props {
  mode: SteeringMode;
  onTouch: (state: Partial<Record<Button, boolean>> & { joystickSteer?: number }) => void;
  onHorn?: () => void;
  onCalibrate?: () => boolean;
}

const JOY_RADIUS = 48;

export function MobileControls({ mode, onTouch, onCalibrate }: Props) {
  const held = useRef(new Map<number, Button>());
  const nitroHeld = useRef<number | null>(null);
  const joyPointer = useRef<number | null>(null);
  const [joyOrigin, setJoyOrigin] = useState<{ x: number; y: number } | null>(null);
  const [joyOffset, setJoyOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [nitroActive, setNitroActive] = useState(false);
  const [calToast, setCalToast] = useState(false);

  const resetAll = () => {
    for (const key of held.current.values()) onTouch({ [key]: false });
    held.current.clear();
    joyPointer.current = null;
    nitroHeld.current = null;
    setJoyOrigin(null);
    setJoyOffset({ x: 0, y: 0 });
    setNitroActive(false);
    onTouch({ joystickSteer: 0, throttle: false, brake: false, left: false, right: false, nitro: false });
  };

  useEffect(() => {
    window.addEventListener('blur', resetAll);
    window.addEventListener('pagehide', resetAll);
    document.addEventListener('visibilitychange', resetAll);
    return () => {
      window.removeEventListener('blur', resetAll);
      window.removeEventListener('pagehide', resetAll);
      document.removeEventListener('visibilitychange', resetAll);
      resetAll();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const releaseBtn = (e: PointerEvent<HTMLButtonElement>) => {
    const key = held.current.get(e.pointerId);
    if (!key) return;
    held.current.delete(e.pointerId);
    if (Array.from(held.current.values()).includes(key)) return;
    delete e.currentTarget.dataset.held;
    onTouch({ [key]: false });
  };

  const bindBtn = (key: Button) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        return;
      }
      held.current.set(e.pointerId, key);
      e.currentTarget.dataset.held = 'true';
      onTouch({ [key]: true });
    },
    onPointerUp: releaseBtn,
    onPointerCancel: releaseBtn,
    onLostPointerCapture: releaseBtn,
  });

  const applyJoy = (clientX: number, clientY: number, origin: { x: number; y: number }) => {
    const rawX = clientX - origin.x;
    const rawY = clientY - origin.y;
    const dist = Math.hypot(rawX, rawY);
    const clampedDist = Math.min(dist, JOY_RADIUS);
    const angle = Math.atan2(rawY, rawX);
    const x = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const y = dist > 0 ? Math.sin(angle) * clampedDist : 0;
    setJoyOffset({ x, y });

    const normX = Math.max(-1, Math.min(1, x / JOY_RADIUS));
    const normY = y / JOY_RADIUS; // negative = UP (gas), positive = DOWN (brake)
    onTouch({
      joystickSteer: normX,
      throttle: normY < -0.18,
      brake: normY > 0.22,
    });
  };

  const onLeftDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || joyPointer.current !== null) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      return;
    }
    joyPointer.current = e.pointerId;
    const origin = { x: e.clientX, y: e.clientY };
    setJoyOrigin(origin);
    setJoyOffset({ x: 0, y: 0 });
    onTouch({ joystickSteer: 0, throttle: true, brake: false });
  };

  const onLeftMove = (e: PointerEvent<HTMLDivElement>) => {
    if (joyPointer.current !== e.pointerId || !joyOrigin) return;
    applyJoy(e.clientX, e.clientY, joyOrigin);
  };

  const onLeftUp = (e: PointerEvent<HTMLDivElement>) => {
    if (joyPointer.current !== e.pointerId) return;
    joyPointer.current = null;
    setJoyOrigin(null);
    setJoyOffset({ x: 0, y: 0 });
    onTouch({ joystickSteer: 0, throttle: false, brake: false });
  };

  const onNitroDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      return;
    }
    nitroHeld.current = e.pointerId;
    setNitroActive(true);
    onTouch({ nitro: true });
  };

  const onNitroUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (nitroHeld.current !== e.pointerId) return;
    nitroHeld.current = null;
    setNitroActive(false);
    onTouch({ nitro: false });
  };

  const triggerCalibrate = () => {
    onCalibrate?.();
    setCalToast(true);
    window.setTimeout(() => setCalToast(false), 1400);
  };

  // Mode 1: Dynamic Floating Joystick (appears anywhere touched on left side)
  if (mode === 'joystick') {
    return (
      <div className="mobile-controls-minimal" onContextMenu={(e) => e.preventDefault()}>
        <div
          className="floating-joy-zone"
          onPointerDown={onLeftDown}
          onPointerMove={onLeftMove}
          onPointerUp={onLeftUp}
          onPointerCancel={onLeftUp}
          onLostPointerCapture={onLeftUp}
          aria-label="ভার্চুয়াল জয়স্টিক"
        />
        {joyOrigin && (
          <div className="floating-joy-base" style={{ left: joyOrigin.x, top: joyOrigin.y }}>
            <div
              className="floating-joy-knob"
              style={{ transform: `translate(${joyOffset.x}px, ${joyOffset.y}px)` }}
            />
          </div>
        )}
        <button
          type="button"
          className={'minimal-nitro-btn' + (nitroActive ? ' active' : '')}
          aria-label="নাইট্রো"
          onPointerDown={onNitroDown}
          onPointerUp={onNitroUp}
          onPointerCancel={onNitroUp}
          onLostPointerCapture={onNitroUp}
        >
          <Flame />
        </button>
      </div>
    );
  }

  // Mode 2 & 3: Classic Minimal Touch Buttons or Gyroscope Tilt + Pedals
  return (
    <div className="mobile-controls" onContextMenu={(e) => e.preventDefault()}>
      <div className="steer-zone" data-mode={mode}>
        {mode === 'touch' && (
          <>
            <button {...bindBtn('left')} className="steer-btn" aria-label="বাঁয়ে">
              <ChevronLeft />
            </button>
            <button {...bindBtn('right')} className="steer-btn" aria-label="ডানে">
              <ChevronRight />
            </button>
          </>
        )}
        {mode === 'tilt' && (
          <button
            type="button"
            className="calibrate-btn"
            onPointerDown={(e) => {
              e.preventDefault();
              triggerCalibrate();
            }}
            aria-label="স্টিয়ারিং ক্যালিব্রেট করুন"
          >
            <Compass />
            <span>{calToast ? 'ঠিক!' : 'ক্যালিব্রেট'}</span>
          </button>
        )}
      </div>

      <div className="pedal-zone">
        <button {...bindBtn('nitro')} className="nitro-btn" aria-label="নাইট্রো">
          <Flame />
        </button>
        <button {...bindBtn('brake')}>ব্রেক</button>
        <button className="throttle-btn" {...bindBtn('throttle')}>গ্যাস</button>
      </div>
    </div>
  );
}
