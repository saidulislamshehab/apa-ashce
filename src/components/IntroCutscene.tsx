import { useEffect, useRef, useState } from 'react';
import { checkWebGL } from './Renderer';
import { FastForward, Volume2 } from 'lucide-react';
import { IntroCutsceneEngine, type CutsceneFrameState } from '../game/cinematic/IntroCutsceneEngine';
import { useGameStore } from '../store/useGameStore';
import { LOCALES } from '../data/locales';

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
        finishedCountdown = next.countdown === 'GO!';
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
      checkWebGL();
      engine.init();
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
          filter: frame.binocularBlurPx > 0.1 ? `blur(${frame.binocularBlurPx.toFixed(1)}px)` : 'none',
          transition: 'filter 0.08s linear',
        }}
      />

      {/* Binocular POV Overlay (Scene 03) */}
      {frame.binocularOpacity > 0.02 && (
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
            viewBox="0 0 1000 562"
            preserveAspectRatio="xMidYMid slice"
            style={{ width: '100%', height: '100%' }}
          >
            <defs>
              <mask id="bino-mask">
                <rect width="1000" height="562" fill="white" />
                <circle cx="365" cy="281" r="198" fill="black" />
                <circle cx="635" cy="281" r="198" fill="black" />
              </mask>
              <radialGradient id="lens-vignette" cx="50%" cy="50%" r="50%">
                <stop offset="72%" stopColor="rgba(0,0,0,0)" />
                <stop offset="100%" stopColor="rgba(0,0,0,0.78)" />
              </radialGradient>
            </defs>
            <rect width="1000" height="562" fill="rgba(2, 6, 12, 0.96)" mask="url(#bino-mask)" />
            <circle
              cx="365"
              cy="281"
              r="198"
              fill="url(#lens-vignette)"
              stroke="rgba(148,163,184,0.45)"
              strokeWidth="4"
            />
            <circle
              cx="635"
              cy="281"
              r="198"
              fill="url(#lens-vignette)"
              stroke="rgba(148,163,184,0.45)"
              strokeWidth="4"
            />
            {/* Crosshair reticle */}
            <g stroke="rgba(134, 239, 172, 0.65)" strokeWidth="1.6">
              <line x1="468" y1="281" x2="532" y2="281" />
              <line x1="500" y1="248" x2="500" y2="314" />
              <line x1="330" y1="281" x2="400" y2="281" strokeOpacity="0.4" />
              <line x1="600" y1="281" x2="670" y2="281" strokeOpacity="0.4" />
            </g>
          </svg>
          <div
            style={{
              position: 'absolute',
              top: '15%',
              fontFamily: 'Space Grotesk, monospace',
              fontSize: '0.78rem',
              letterSpacing: '0.16em',
              color: '#86efac',
              textShadow: '0 2px 8px rgba(0,0,0,0.8)',
              fontWeight: 700,
            }}
          >
            {frame.binocularZoomText}
          </div>
        </div>
      )}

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
              background: 'rgba(7, 16, 12, 0.72)',
              border: '1px solid rgba(250, 204, 21, 0.45)',
              color: '#fde047',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.05rem, 3.2vw, 1.8rem)',
              fontWeight: 800,
              letterSpacing: '0.02em',
              boxShadow: '0 12px 32px rgba(0,0,0,0.45)',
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
            {isBn ? 'এক কুয়াশাচ্ছন্ন সকাল...' : 'A Foggy December Morning...'}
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
              fontSize: 'clamp(1.7rem, 5vw, 3.4rem)',
              fontWeight: 800,
              color: 'var(--gold)',
              textShadow: '0 3px 12px #000',
              lineHeight: 1.05,
            }}
          >
            {isBn ? 'মিশন ০১ · আপা আসছে!' : 'Mission 01 · December-er Gujob'}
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
                  frame.countdown === 'GO!' ? 'clamp(3.2rem, 9vw, 6rem)' : 'clamp(2.8rem, 8vw, 5.2rem)',
                fontWeight: 900,
                color: frame.countdown === 'GO!' ? '#4ade80' : '#fb7185',
                textShadow: '0 8px 34px rgba(0,0,0,0.95)',
              }}
            >
              {frame.countdown}
            </div>
          )}
        </div>
      )}

      {/* Dialogue Subtitles */}
      {frame.subtitle && (
        <div
          style={{
            position: 'absolute',
            bottom: `calc(${barHeight} + 1.1rem)`,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 35,
            maxWidth: 'min(90vw, 580px)',
            width: 'max-content',
            background: 'rgba(7, 16, 12, 0.82)',
            border:
              frame.subtitle.speaker === 'apa'
                ? '1px solid rgba(225, 29, 72, 0.6)'
                : '1px solid rgba(22, 163, 74, 0.6)',
            borderRadius: 3,
            padding: '0.6rem 1.15rem',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: frame.subtitle.speaker === 'apa' ? '#fda4af' : '#86efac',
              marginBottom: '0.15rem',
            }}
          >
            <Volume2 size={13} />
            {frame.subtitle.speaker === 'apa' ? (isBn ? 'আপা' : 'APA') : isBn ? 'আপনি' : 'YOU'}
          </div>
          <div
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(1.05rem, 2.5vw, 1.35rem)',
              fontWeight: 800,
              color: '#ffffff',
            }}
          >
            {frame.subtitle.textBn}
          </div>
          {!isBn && (
            <div style={{ fontSize: '0.84rem', color: '#cbd5e1', marginTop: 2 }}>{frame.subtitle.textEn}</div>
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
          height: barHeight,
          background: '#000',
          zIndex: 36,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1.25rem',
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
          0{frame.sceneIndex} / 05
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
