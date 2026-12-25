import { useEffect, useRef, useState } from 'react';
import { checkWebGL } from './Renderer';
import { FastForward } from 'lucide-react';
import { IntroCutsceneEngine, type CutsceneFrameState } from '../game/cinematic/IntroCutsceneEngine';
import { useGameStore } from '../store/useGameStore';
import { LOCALES, toBnDigits } from '../data/locales';

const INITIAL_STATE: CutsceneFrameState = {
  timeSec: 0,
  progress: 0,
  sceneIndex: 1,
  fadeBlack: 1,
  letterbox: 1,
  showLocationTitle: false,
  binocularOpacity: 0,
  binocularBlurPx: 0,
  binocularZoomText: '',
  subtitle: null,
  shockFlash: 0,
  showMissionTitle: false,
  countdown: null,
};

export function IntroCutscene({ fail }: { fail: (error: unknown) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<IntroCutsceneEngine | null>(null);
  const [frame, setFrame] = useState<CutsceneFrameState>(INITIAL_STATE);
  const [isPortrait, setIsPortrait] = useState(
    () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth,
  );

  useEffect(() => {
    const onResize = () => setIsPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const settings = useGameStore((s) => s.settings);
  const selectedVehicleId = useGameStore((s) => s.selectedVehicleId);
  const finishIntro = useGameStore((s) => s.finishIntro);
  const introReplayOnly = useGameStore((s) => s.introReplayOnly);
  const t = LOCALES[settings.language];
  const isBn = settings.language === 'bn';

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let finishedCountdown = false;
    const lost = (e: Event) => {
      e.preventDefault();
      fail(Error('WebGL context lost'));
    };
    el.addEventListener('webglcontextlost', lost, true);
    const engine = new IntroCutsceneEngine(
      el,
      selectedVehicleId,
      {
        ...settings,
        muted: settings.muted || !settings.masterVolume,
        sfxVolume: settings.sfxVolume * settings.masterVolume,
        voiceVolume: settings.voiceVolume * settings.masterVolume,
      },
      (next) => {
        finishedCountdown = next.countdown === 'শুরু!';
        setFrame(next);
      },
      () => {
        if (!introReplayOnly) useGameStore.setState({ cinematicCountdown: finishedCountdown });
        finishIntro(!introReplayOnly);
      },
      fail,
    );
    engineRef.current = engine;
    try {
      // Defer the expensive world build until the mount survives StrictMode replay.
      queueMicrotask(() => {
        if (engineRef.current !== engine) return;
        try { checkWebGL(); void engine.init().catch(error => { if (engineRef.current === engine) fail(error); }); } catch (error) { fail(error); }
      });
      if (!introReplayOnly) void import('../game/engine/GameEngine').catch(() => {});
    } catch (error) {
      fail(error);
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        engine.skip();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      el.removeEventListener('webglcontextlost', lost, true);
      engine.dispose();
      el.replaceChildren();
      engineRef.current = null;
    };
    // Run cinematic once per mount with current vehicle/settings snapshot
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const barHeight = `${(frame.letterbox * 11).toFixed(2)}%`;

  return (
    <div
      className="story"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 30,
        background: '#050b08',
        overflow: 'hidden',
      }}
    >
      {/* Real-time 3D Cinematic Canvas */}
      <div
        ref={containerRef}
        style={{
          position: 'absolute',
          inset: 0,
          filter:
            frame.binocularOpacity > 0.05
              ? `${frame.binocularBlurPx > 0.1 ? `blur(${frame.binocularBlurPx.toFixed(1)}px) ` : ''}contrast(1.08) saturate(1.08)`
              : frame.binocularBlurPx > 0.1
                ? `blur(${frame.binocularBlurPx.toFixed(1)}px)`
                : 'none',
          transition: 'filter 0.08s linear',
        }}
      />

      {/* Subtle Cinematic Vignette & Warm Atmospheric Framing */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 31,
          background:
            'radial-gradient(ellipse at 50% 48%, transparent 56%, rgba(8, 6, 4, 0.42) 100%)',
        }}
      />

      {/* Realistic Binocular Optical POV Overlay (Scene 03) — responsive for phones, tablets & desktop */}
      {frame.binocularOpacity > 0.02 && (() => {
        const vbW = isPortrait ? 562 : 1000;
        const vbH = isPortrait ? 1000 : 562;
        const cxL = isPortrait ? 202 : 378;
        const cxR = isPortrait ? 360 : 622;
        const cy = vbH / 2;
        const r = isPortrait ? 158 : 244;
        const blur = isPortrait ? 6 : 8;
        return (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              opacity: frame.binocularOpacity,
              pointerEvents: 'none',
              zIndex: 32,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg
              viewBox={`0 0 ${vbW} ${vbH}`}
              preserveAspectRatio="xMidYMid slice"
              style={{ width: '100%', height: '100%' }}
            >
              <defs>
                {/* Softly feathered twin-barrel aperture */}
                <filter id="bino-soft" x="-15%" y="-15%" width="130%" height="130%">
                  <feGaussianBlur stdDeviation={blur} />
                </filter>
                <mask id="bino-mask">
                  <rect width={vbW} height={vbH} fill="white" />
                  <g filter="url(#bino-soft)">
                    <circle cx={cxL} cy={cy} r={r} fill="black" />
                    <circle cx={cxR} cy={cy} r={r} fill="black" />
                  </g>
                </mask>
                {/* Inner lens chromatic falloff & rubber barrel depth */}
                <radialGradient id="lens-vig-l" cx="50%" cy="50%" r="50%">
                  <stop offset="62%" stopColor="rgba(0,0,0,0)" />
                  <stop offset="84%" stopColor="rgba(0,0,0,0.28)" />
                  <stop offset="96%" stopColor="rgba(0,0,0,0.78)" />
                  <stop offset="100%" stopColor="rgba(0,0,0,0.96)" />
                </radialGradient>
                <radialGradient id="lens-vig-r" cx="50%" cy="50%" r="50%">
                  <stop offset="62%" stopColor="rgba(0,0,0,0)" />
                  <stop offset="84%" stopColor="rgba(0,0,0,0.28)" />
                  <stop offset="96%" stopColor="rgba(0,0,0,0.78)" />
                  <stop offset="100%" stopColor="rgba(0,0,0,0.96)" />
                </radialGradient>
                {/* Faint anti-reflective coating tint on outer rim */}
                <radialGradient id="lens-glare-l" cx="30%" cy="22%" r="60%">
                  <stop offset="0%" stopColor="rgba(255,244,214,0.14)" />
                  <stop offset="35%" stopColor="rgba(255,255,255,0.03)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </radialGradient>
                <radialGradient id="lens-glare-r" cx="72%" cy="22%" r="60%">
                  <stop offset="0%" stopColor="rgba(255,244,214,0.11)" />
                  <stop offset="35%" stopColor="rgba(255,255,255,0.03)" />
                  <stop offset="100%" stopColor="rgba(255,255,255,0)" />
                </radialGradient>
                <clipPath id="bino-clip">
                  <circle cx={cxL} cy={cy} r={r} />
                  <circle cx={cxR} cy={cy} r={r} />
                </clipPath>
              </defs>

              {/* Outer dark rubber housing (pure neutral black, zero navy blue) */}
              <rect width={vbW} height={vbH} fill="#040404" mask="url(#bino-mask)" />

              {/* Lens vignette & subtle optical glass sheen inside apertures */}
              <g clipPath="url(#bino-clip)">
                <circle cx={cxL} cy={cy} r={r} fill="url(#lens-vig-l)" />
                <circle cx={cxR} cy={cy} r={r} fill="url(#lens-vig-r)" />
                <circle cx={cxL} cy={cy} r={r} fill="url(#lens-glare-l)" />
                <circle cx={cxR} cy={cy} r={r} fill="url(#lens-glare-r)" />
              </g>

              {/* Soft dark inner optical ring edge */}
              <circle cx={cxL} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1.5" />
              <circle cx={cxR} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1.5" />
            </svg>
            <div
              style={{
                position: 'absolute',
                bottom: isPortrait ? '22%' : '16%',
                fontFamily: 'Space Grotesk, monospace',
                fontSize: isPortrait ? '0.72rem' : '0.78rem',
                letterSpacing: '0.12em',
                color: 'rgba(255, 244, 214, 0.9)',
                background: 'rgba(10, 8, 6, 0.45)',
                padding: '3px 10px',
                borderRadius: 3,
                border: '1px solid rgba(255, 255, 255, 0.16)',
                textShadow: '0 1px 4px rgba(0,0,0,0.85)',
                fontWeight: 700,
              }}
            >
              {frame.binocularZoomText}
            </div>
          </div>
        );
      })()}

      {/* Dramatic Shock Flash (Scene 04) */}
      {frame.shockFlash > 0.02 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            zIndex: 33,
            background: `radial-gradient(circle, rgba(250,204,21,${frame.shockFlash * 0.28}) 0%, rgba(225,29,72,${frame.shockFlash * 0.52}) 100%)`,
          }}
        />
      )}

      {/* Scene 01 Location Title */}
      {frame.showLocationTitle && (
        <div
          style={{
            position: 'absolute',
            bottom: '17%',
            width: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 34,
            textAlign: 'center',
            pointerEvents: 'none',
            padding: '0 1rem',
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '0.45rem 1.2rem',
              borderRadius: 3,
              background: 'rgba(20, 16, 12, 0.56)',
              WebkitBackdropFilter: 'blur(14px) saturate(140%)',
              backdropFilter: 'blur(14px) saturate(140%)',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              color: '#fde68a',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.05rem, 3.2vw, 1.8rem)',
              fontWeight: 800,
              letterSpacing: '0.02em',
              boxShadow: '0 8px 28px rgba(0,0,0,0.35)',
            }}
          >
            বাংলাদেশ সীমান্ত এলাকা — ডিসেম্বর
          </div>
          <div
            style={{
              marginTop: '0.35rem',
              color: '#e2e8f0',
              fontSize: 'clamp(0.75rem, 1.8vw, 0.95rem)',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              textShadow: '0 2px 10px rgba(0,0,0,0.85)',
              fontWeight: 700,
            }}
          >
            এক কুয়াশাচ্ছন্ন সকাল...
          </div>
        </div>
      )}

      {/* Scene 05 Mission Title + Objective + Countdown */}
      {frame.showMissionTitle && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 34,
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.55rem',
            padding: '0 1rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.3rem, min(5vw, 8vh), 3.4rem)',
              fontWeight: 800,
              color: 'var(--gold)',
              textShadow: '0 3px 12px #000',
              lineHeight: 1.05,
            }}
          >
            মিশন ০১ · আপা আসছে!
          </div>
          <div
            style={{
              padding: '0.35rem 1.05rem',
              borderRadius: 3,
              background: 'rgba(11, 31, 23, 0.8)',
              border: '1px solid rgba(22, 163, 74, 0.65)',
              color: '#86efac',
              fontSize: 'clamp(0.9rem, 2.2vw, 1.15rem)',
              fontWeight: 700,
            }}
          >
            “গাড়িটিকে পালাতে দেওয়া যাবে না!”
          </div>
          {frame.countdown && (
            <div
              key={frame.countdown}
              style={{
                marginTop: '0.45rem',
                fontFamily: 'var(--font-display)',
                fontSize:
                  frame.countdown === 'শুরু!' ? 'clamp(3.2rem, 9vw, 6rem)' : 'clamp(2.8rem, 8vw, 5.2rem)',
                fontWeight: 900,
                color: frame.countdown === 'শুরু!' ? '#4ade80' : '#fb7185',
                textShadow: '0 8px 34px rgba(0,0,0,0.95)',
              }}
            >
              {frame.countdown}
            </div>
          )}
        </div>
      )}

      {/* Top Cinematic Letterbox Bar */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: 'max(' + barHeight + ', calc(var(--top) + 44px))',
          background: '#000',
          zIndex: 36,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'var(--top) calc(var(--right) + 12px) 0 calc(var(--left) + 12px)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            fontSize: '0.72rem',
            letterSpacing: '0.16em',
            color: 'rgba(226,232,240,0.65)',
            fontWeight: 700,
          }}
        >
          দৃশ্য ০{toBnDigits(frame.sceneIndex)} / ০৫
        </div>
        <button
          className="btn skip"
          style={{
            padding: '0.38rem 0.85rem',
            fontSize: '0.82rem',
            background: 'rgba(255,255,255,0.1)',
            borderColor: 'rgba(255,255,255,0.28)',
          }}
          onClick={() => engineRef.current?.skip()}
        >
          {t.skipIntro}
          <FastForward size={15} />
        </button>
      </div>

      {/* Bottom Cinematic Letterbox Bar + Progress Hairline */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: barHeight,
          background: '#000',
          zIndex: 36,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${(frame.progress * 100).toFixed(1)}%`,
            height: 3,
            background: 'var(--gold)',
          }}
        />
      </div>

      {/* Initial Fade-In from Black */}
      {frame.fadeBlack > 0.01 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#000',
            opacity: frame.fadeBlack,
            pointerEvents: 'none',
            zIndex: 38,
          }}
        />
      )}
    </div>
  );
}
