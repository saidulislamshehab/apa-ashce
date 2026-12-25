import { ChevronLeft, ChevronRight, Flame, Volume2 } from 'lucide-react';
import { useEffect, useRef, type PointerEvent } from 'react';
type Button = 'left' | 'right' | 'throttle' | 'brake' | 'drift' | 'nitro';
interface Props {
  onTouch: (state: Partial<Record<Button, boolean>>) => void;
  onHorn: () => void;
}
export function MobileControls({ onTouch, onHorn }: Props) {
  const controls = useRef<HTMLDivElement>(null);
  const held = useRef(new Map<number, Button>());
  useEffect(() => {
    const root = controls.current;
    const reset = () => {
      for (const key of held.current.values()) onTouch({ [key]: false });
      held.current.clear();
      root?.querySelectorAll('[data-held]').forEach(el => el.removeAttribute('data-held'));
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
  }, [onTouch]);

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
      // A system gesture can cancel the contact before WebKit grants capture.
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
        try { e.currentTarget.setPointerCapture(e.pointerId); } catch { return; }
      }
      held.current.set(e.pointerId, key);
      e.currentTarget.dataset.held = 'true';
      onTouch({ [key]: true });
    },
    onPointerUp: release,
    onPointerCancel: release,
    onLostPointerCapture: release,
  });
  return (
    <div ref={controls} className="mobile-controls" onContextMenu={e=>e.preventDefault()}>
      <div className="left-controls">
        <button {...bind('nitro')} className="nitro-btn" aria-label="নাইট্রো">
          <Flame />
        </button>
        <div className="steering-row">
          <button {...bind('left')} aria-label="বাঁয়ে">
            <ChevronLeft />
          </button>
          <button {...bind('right')} aria-label="ডানে">
            <ChevronRight />
          </button>
          <button onPointerDown={onHorn} aria-label="হর্ন">
            <Volume2 />
          </button>
        </div>
      </div>
      <div>
        <button {...bind('drift')}>ড্রিফট</button>
        <button {...bind('brake')}>ব্রেক</button>
        <button {...bind('throttle')}>গ্যাস</button>
      </div>
    </div>
  );
}
