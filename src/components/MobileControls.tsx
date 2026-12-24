import { ChevronLeft, ChevronRight, Flame, Volume2 } from 'lucide-react';
import type { PointerEvent } from 'react';
type Button = 'left' | 'right' | 'throttle' | 'brake' | 'drift' | 'nitro';
interface Props {
  onTouch: (state: Partial<Record<Button, boolean>>) => void;
  onHorn: () => void;
}
export function MobileControls({ onTouch, onHorn }: Props) {
  const bind = (key: Button) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      onTouch({ [key]: true });
    },
    onLostPointerCapture: () => onTouch({ [key]: false }),
  });
  return (
    <div className="mobile-controls">
      <div>
        <button {...bind('left')} aria-label="Steer left">
          <ChevronLeft />
        </button>
        <button {...bind('right')} aria-label="Steer right">
          <ChevronRight />
        </button>
        <button onPointerDown={onHorn} aria-label="Horn">
          <Volume2 />
        </button>
      </div>
      <div>
        <button {...bind('drift')}>Drift</button>
        <button {...bind('nitro')} aria-label="Nitro">
          <Flame />
        </button>
        <button {...bind('brake')}>Brk</button>
        <button {...bind('throttle')}>Gas</button>
      </div>
    </div>
  );
}
