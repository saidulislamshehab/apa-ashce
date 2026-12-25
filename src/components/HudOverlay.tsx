import type { ReactNode, Ref } from 'react';
import { Pause, Shield, Zap, Compass, Radar, Fuel, Timer, Crosshair, ChevronsUp, Video } from 'lucide-react';
import { useGameStore, useHud } from '../store/useGameStore';
import { getMissionById } from '../data/missions';
import { toBnDigits } from '../data/locales';
import { Meter, useLanguage } from './UI';
import { touchDevice } from '../game/engine/GraphicsConfig';

export function HudOverlay({ onPause, onCycleCamera, deckRef, children }: {
  onPause: () => void;
  onCycleCamera?: () => void;
  deckRef?: Ref<HTMLDivElement>;
  children?: ReactNode;
}) {
  const h = useHud((s) => s.snapshot);
  const { bn, t } = useLanguage();
  const fps = useGameStore((s) => s.settings.showFps);
  if (!h) return null;
  const hp = h.playerHp / h.playerMaxHp;
  const boost = h.nitro / h.nitroMax;
  const mission = getMissionById(h.missionId);
  const title =
    h.mode === 'campaign'
      ? bn
        ? mission.titleBn
        : mission.titleEn
      : h.mode === 'daily'
        ? t.dailyChallenge
        : t.endlessMode + ' · তরঙ্গ ' + toBnDigits(h.endlessWave);
  const alert =
    (h.wrongWayWarning && t.wrongWay) ||
    h.discoveredDecoyWarning ||
    (h.targetDistanceM > 115 && (bn ? 'দূরত্ব কমান' : 'Close the gap')) ||
    (h.isUTurnActive && (bn ? 'ইউ টার্ন' : 'U-turn')) ||
    (h.shortcutPrompt && (bn ? 'শর্টকাট +৩২০' : 'Shortcut +320')) ||
    h.activeEventText?.replace(/^\S+ /, '');
  return (
    <div className="hud">
      {h.damageFlash > 0 && <div className="flash" style={{ opacity: h.damageFlash }} />}
      <div className="drive-header">
        <div className="hud-top">
          <section className="score">
            <div className="mission-name">{title}</div>
            <div>
              <strong key={Math.floor(h.score / 100)}>{toBnDigits(h.score.toLocaleString())}</strong>
              {h.combo > 1 && <em>×{toBnDigits(h.combo)}</em>}
            </div>
            <div className={h.timeRemainingSec < 18 ? 'danger' : ''}>
              <Timer />
              {toBnDigits(h.timeRemainingSec.toFixed(1))} সে.
              <small>
                {t.checkpoint} {toBnDigits(h.checkpoint)}/{toBnDigits(h.totalCheckpoints)}
              </small>
            </div>
            <div className="coin-hud">
              <span className="coin-icon" aria-hidden="true">৳</span>
              <b>+{bn ? toBnDigits(h.pendingCoins) : h.pendingCoins}</b>
            </div>
          </section>
          <section className="target">
            <div>
              <Crosshair />
              <span>
                {bn ? 'আপা টার্গেট' : 'APA TARGET'}: {bn ? `${toBnDigits(h.targetHp)} / ${toBnDigits(h.targetMaxHp)}` : `${h.targetHp} / ${h.targetMaxHp}`} HP
              </span>
              <small className="diff-tag">{t[h.difficulty]}</small>
              <b>{toBnDigits(h.targetDistanceM)} মি.</b>
            </div>
            <Meter value={h.targetMaxHp > 0 ? h.targetHp / h.targetMaxHp : 0} />
            <div style={{ marginTop: 4, fontSize: '0.78em', opacity: 0.9, justifyContent: 'space-between' }}>
              <span>{bn ? `ডিকয়: ${toBnDigits(h.decoyCount)}` : `DECOYS: ${h.decoyCount}`}</span>
              <span>{bn ? `আঘাত: ${toBnDigits(h.targetHits)}` : `HITS: ${h.targetHits}`}</span>
            </div>
          </section>
          <div className="right-top">
            <div className="map">
              {h.minimap.map((blip, i) => (
                <i
                  key={i}
                  className={blip.kind}
                  style={{ left: 50 + blip.x * 46 + '%', top: 50 + blip.y * 47 + '%' }}
                />
              ))}
            </div>
            <div className="top-actions">
              {onCycleCamera && (
                <button
                  className="btn cam-btn"
                  onClick={onCycleCamera}
                  title={bn ? 'ক্যামেরা ভিউ পরিবর্তন (C)' : 'Switch camera view (C)'}
                  aria-label={bn ? 'ক্যামেরা ভিউ পরিবর্তন' : 'Switch camera view'}
                >
                  <Video />
                  <span>
                    {h.cameraView === 'driver'
                      ? bn
                        ? 'ড্রাইভার'
                        : 'POV'
                      : h.cameraView === 'far'
                        ? bn
                          ? 'দূরের'
                          : 'Far'
                        : bn
                          ? 'কাছের'
                          : 'Close'}
                  </span>
                </button>
              )}
              <button className="btn" onClick={onPause} aria-label={bn ? t.pause : 'Pause'}>
                <Pause fill="currentColor" />
              </button>
            </div>
          </div>
        </div>
        {(alert || h.hitFlash > 0) && (
          <div className="notice" key={alert || 'hit'}>
            {h.hitFlash > 0 ? (bn ? 'আঘাত!' : 'Target hit!') : alert}
          </div>
        )}
        {h.coinPickupFlash > 0 && (
          <div className="coin-float" style={{ opacity: h.coinPickupFlash }}>
            +{bn ? toBnDigits(5) : 5}
          </div>
        )}
      </div>
      <div className="drive-deck" ref={deckRef}>
        {h.steeringMode === 'tilt' && (
          <div
            className={'tilt-indicator' + (h.tiltConnected ? ' connected' : '')}
            aria-label={bn ? 'টিল্ট স্টিয়ারিং নির্দেশক' : 'Tilt steering indicator'}
          >
            <span className="tilt-dot" />
            <div className="tilt-track">
              <i className="tilt-center" />
              <b
                className="tilt-needle"
                style={{ left: `${50 + Math.max(-1, Math.min(1, h.tiltSteerValue)) * 44}%` }}
              />
            </div>
          </div>
        )}
        <div className="hud-bottom">
          <div className="condition">
            <div className="effects">
              {touchDevice && (
                <span className="boost-energy" title={bn ? 'নাইট্রো শক্তি' : 'Nitro energy'}>
                  <Zap aria-hidden="true" />
                  {toBnDigits(Math.round(boost * 100))}%
                </span>
              )}
              {fps && <span>{toBnDigits(h.fps)} এফপিএস</span>}
              {h.shieldActiveSec > 0 && (
                <span>
                  <Shield />
                  {Math.ceil(h.shieldActiveSec)}
                </span>
              )}
              {h.tractionActiveSec > 0 && (
                <span>
                  <Zap />
                  {Math.ceil(h.tractionActiveSec)}
                </span>
              )}
              {h.scannerActiveSec > 0 && (
                <span>
                  <Compass />
                  {Math.ceil(h.scannerActiveSec)}
                </span>
              )}
              {h.detectorActiveSec > 0 && (
                <span>
                  <Radar />
                  {Math.ceil(h.detectorActiveSec)}
                </span>
              )}
              {h.isOnMud && <span>{bn ? 'কাদা' : 'Mud'}</span>}
              {h.isDrifting && <span>{bn ? 'ড্রিফট' : 'Drift'}</span>}
            </div>
            <section className={hp < 0.3 ? 'critical' : ''}>
              <div>
                <Shield />
                {t.durability}
                <b>{toBnDigits(Math.round(hp * 100))}%</b>
              </div>
              <Meter value={hp} />
            </section>
          </div>
          <section className="speed">
            <div>
              গিয়ার {toBnDigits(h.gear)}
              <b>{toBnDigits(h.speedKmh)}</b> {t.speed}
            </div>
            <div className="nitro">
              <ChevronsUp />
              {t.nitro}
              {mission.fuelEnabled && (
                <b>
                  <Fuel />
                  {toBnDigits(h.fuel)}%
                </b>
              )}
            </div>
            <Meter value={boost} />
          </section>
        </div>
        {children}
      </div>
    </div>
  );
}
