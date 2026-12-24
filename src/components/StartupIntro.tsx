import { useEffect, useRef, useState, type ReactNode } from 'react';
import { SkipForward } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { createStreetShot } from './startupStreet';

const reduceMotion = '(prefers-reduced-motion: reduce)';

// A one-shot wrapper outside the game's screen state and cinematic engine.
export function StartupIntro({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<'shot' | 'handoff' | 'done'>('shot');
  const [still, setStill] = useState(() => window.matchMedia(reduceMotion).matches);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [startedAt] = useState(() => performance.now());
  const done = phase === 'done';
  const skip = () => setPhase('done');

  useEffect(() => {
    if (done) return;
    const motion = window.matchMedia(reduceMotion);
    const stopMotion = () => {
      if (motion.matches) skip();
    };
    const key = (e: KeyboardEvent) => {
      if (['Escape', 'Enter', 'Space'].includes(e.code) && !e.repeat) {
        e.preventDefault();
        e.stopImmediatePropagation();
        skip();
      }
    };
    const onHide = () => {
      if (document.hidden) skip();
    };
    motion.addEventListener('change', stopMotion);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('keydown', key, true);
    return () => {
      motion.removeEventListener('change', stopMotion);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('keydown', key, true);
    };
  }, [done]);

  useEffect(() => {
    if (done) return;
    // Keep the menu unmounted until the last half second. Its normal entrance
    // plays under the fading logo, and no controls can fire during the shot.
    const elapsed = performance.now() - startedAt;
    const handoff = window.setTimeout(() => setPhase('handoff'), (still ? 850 : 4500) - elapsed);
    const finish = window.setTimeout(skip, (still ? 1050 : 5000) - elapsed);
    return () => {
      clearTimeout(handoff);
      clearTimeout(finish);
    };
  }, [done, still, startedAt]);

  useEffect(() => {
    if (done || still || !canvas.current) return;
    const { muted, masterVolume, sfxVolume } = useGameStore.getState().settings;
    const volume = masterVolume * sfxVolume;
    const engine = !muted && volume > 0 ? new Audio('/assets/audio/sfx/engine-putt.wav') : null;
    const start = startedAt;
    const ignition = window.setTimeout(
      () => {
        if (!engine || document.hidden || performance.now() - start > 1000) return;
        engine.volume = Math.min(1, volume);
        // A blocked play request stays silent. Never retry on a later gesture.
        void engine.play().catch(() => {});
      },
      530 - (performance.now() - startedAt),
    );
    const quiet = window.setTimeout(() => engine?.pause(), 1500 - (performance.now() - startedAt));
    let frame = 0;
    let last = -Infinity;
    const lite =
      navigator.hardwareConcurrency <= 4 ||
      ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 2;
    try {
      const draw = createStreetShot(canvas.current, lite);
      const tick = (now: number) => {
        const elapsed = now - start;
        if (elapsed > 3100) return;
        if (now - last >= (lite ? 40 : 15)) {
          last = now;
          try {
            draw(Math.max(0, elapsed) / 1000);
          } catch {
            setStill(true);
            return;
          }
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    } catch {
      // A static Bengali title works even without a 2D canvas.
      setStill(true);
    }
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(ignition);
      clearTimeout(quiet);
      engine?.pause();
    };
  }, [done, still, startedAt]);

  return (
    <>
      {phase !== 'shot' && children}
      {!done && (
        <div
          className={
            'startup' + (still ? ' startup-still' : '') + (phase === 'handoff' ? ' startup-out' : '')
          }
          lang="bn"
        >
          {!still && <canvas ref={canvas} aria-hidden="true" />}
          <div className="startup-mark">
            <h1>
              <span>আপা</span> <span>আসছে?</span>
            </h1>
            <div className="startup-tag">মহাপলায়ন</div>
          </div>
          {phase === 'shot' && (
            <button className="startup-skip" onClick={skip}>
              এড়িয়ে যান
              <SkipForward size={17} />
            </button>
          )}
        </div>
      )}
    </>
  );
}
