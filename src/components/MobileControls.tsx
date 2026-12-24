import { ChevronLeft, ChevronRight, Flame, Volume2 } from 'lucide-react';

interface Props {
  onTouch: (partial: {
    throttle?: boolean;
    brake?: boolean;
    left?: boolean;
    right?: boolean;
    drift?: boolean;
    nitro?: boolean;
  }) => void;
  onHorn: () => void;
}

export function MobileControls({ onTouch, onHorn }: Props) {
  const bind = (key: 'throttle' | 'brake' | 'left' | 'right' | 'drift' | 'nitro') => ({
    onPointerDown: () => onTouch({ [key]: true }),
    onPointerUp: () => onTouch({ [key]: false }),
    onPointerLeave: () => onTouch({ [key]: false }),
    onPointerCancel: () => onTouch({ [key]: false }),
  });

  return (
    <div className="mobile-controls">
      {/* Left steering */}
      <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'flex-end' }}>
        <button className="touch-btn" style={{ width: 64, height: 64 }} {...bind('left')} aria-label="Steer Left">
          <ChevronLeft size={30} />
        </button>
        <button className="touch-btn" style={{ width: 64, height: 64 }} {...bind('right')} aria-label="Steer Right">
          <ChevronRight size={30} />
        </button>
        <button
          className="touch-btn"
          style={{ width: 48, height: 48, fontSize: '0.7rem' }}
          onPointerDown={onHorn}
          aria-label="Horn"
        >
          <Volume2 size={18} />
        </button>
      </div>

      {/* Right pedals & nitro */}
      <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-end' }}>
        <button
          className="touch-btn"
          style={{ width: 58, height: 58, fontSize: '0.72rem', background: 'rgba(245,158,11,0.45)' }}
          {...bind('drift')}
        >
          DRIFT
        </button>
        <button
          className="touch-btn"
          style={{ width: 58, height: 58, background: 'rgba(6,182,212,0.5)' }}
          {...bind('nitro')}
        >
          <Flame size={24} />
        </button>
        <button
          className="touch-btn"
          style={{ width: 60, height: 60, fontSize: '0.72rem', background: 'rgba(225,29,72,0.5)' }}
          {...bind('brake')}
        >
          BRK
        </button>
        <button
          className="touch-btn"
          style={{ width: 72, height: 78, fontSize: '0.82rem', background: 'rgba(22,163,74,0.62)' }}
          {...bind('throttle')}
        >
          GAS
        </button>
      </div>
    </div>
  );
}
