import { ChevronLeft, ChevronRight, Compass, Flame, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { SteeringMode } from '../types/game';

type Button = 'left' | 'right' | 'throttle' | 'brake' | 'drift' | 'nitro';

interface Props {
  mode: SteeringMode;
  onTouch: (state: Partial<Record<Button, boolean>> & { joystickSteer?: number }) => void;
  onHorn: () => void;
  onCalibrate: () => boolean;
}

export function MobileControls({ mode, onTouch, onHorn, onCalibrate }: Props) {
  const controls = useRef<HTMLDivElement>(null);
  const held = useRef(new Map<number, Button>());
  const joyPointer = useRef<number | null>(null);
  const joyBase = useRef<HTMLDivElement>(null);
  const [joyX, setJoyX] = useState(0);
  const [calToast, setCalToast] = useState(false);

  useEffect(() => {
    const root = controls.current;
    const reset = () => {
      for (const key of held.current.values()) onTouch({ [key]: false });
      held.current.clear();
      joyPointer.current = null;
      setJoyX(0);
      onTouch({ joystickSteer: 0 });
      root?.querySelectorAll('[data-held]').forEach((el) => el.removeAttribute('data-held'));
    };
    window.addEventListener('blur', reset);
    window.addEventListener('pagehide', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.removeEventListener('blur', reset);
      window.removeEventListener('pagehide', reset);
      document.removeEventListener('visibilitychange', reset);
      reset();
    };
  }, [onTouch, mode]);

  const release = (e: PointerEvent<HTMLButtonElement>) => {
    const key = held.current.get(e.pointerId);
    if (!key) return;
    held.current.delete(e.pointerId);
    if (Array.from(held.current.values()).includes(key)) return;
    delete e.currentTarget.dataset.held;
    onTouch({ [key]: false });
  };

  const bind = (key: Button) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          return;
        }
      }
      held.current.set(e.pointerId, key);
      e.currentTarget.dataset.held = 'true';
      onTouch({ [key]: true });
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  });

  const updateJoystick = (clientX: number) => {
    const rect = joyBase.current?.getBoundingClientRect();
    if (!rect) return;
    const center = rect.left + rect.width / 2;
    const maxRadius = rect.width * 0.42;
    const norm = Math.max(-1, Math.min(1, (clientX - center) / Math.max(1, maxRadius)));
    setJoyX(norm);
    onTouch({ joystickSteer: norm });
  };

  const joyDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    joyPointer.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      return;
    }
    updateJoystick(e.clientX);
  };

  const joyMove = (e: PointerEvent<HTMLDivElement>) => {
    if (joyPointer.current !== e.pointerId) return;
    updateJoystick(e.clientX);
  };

  const joyUp = (e: PointerEvent<HTMLDivElement>) => {
    if (joyPointer.current !== e.pointerId) return;
    joyPointer.current = null;
    setJoyX(0);
    onTouch({ joystickSteer: 0 });
  };

  const triggerCalibrate = () => {
    onCalibrate();
    setCalToast(true);
    window.setTimeout(() => setCalToast(false), 1600);
  };

  return (
    <div ref={controls} className="mobile-controls" onContextMenu={(e) => e.preventDefault()}>
      {/* Bottom-left steering zone */}
      <div className="steer-zone" data-mode={mode}>
        {mode === 'touch' && (
          <>
            <button {...bind('left')} className="steer-btn" aria-label="বাঁয়ে">
              <ChevronLeft />
            </button>
            <button {...bind('right')} className="steer-btn" aria-label="ডানে">
              <ChevronRight />
            </button>
          </>
        )}

        {mode === 'joystick' && (
          <div
            ref={joyBase}
            className="joystick-base"
            role="slider"
            aria-label="স্টিয়ারিং জয়স্টিক"
            aria-valuemin={-1}
            aria-valuemax={1}
            aria-valuenow={Number(joyX.toFixed(2))}
            onPointerDown={joyDown}
            onPointerMove={joyMove}
            onPointerUp={joyUp}
            onPointerCancel={joyUp}
            onLostPointerCapture={joyUp}
          >
            <div
              className="joystick-knob"
              style={{ transform: `translate(${joyX * 26}px, 0)` }}
            />
          </div>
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

        <button className="horn-btn" onPointerDown={onHorn} aria-label="হর্ন">
          <Volume2 />
        </button>
        <button {...bind('nitro')} className="nitro-btn" aria-label="নাইট্রো">
          <Flame />
        </button>
      </div>

      {/* Bottom-right pedals zone */}
      <div className="pedal-zone">
        <button {...bind('drift')}>ড্রিফট</button>
        <button {...bind('brake')}>ব্রেক</button>
        <button className="throttle-btn" {...bind('throttle')}>গ্যাস</button>
      </div>
    </div>
  );
}
