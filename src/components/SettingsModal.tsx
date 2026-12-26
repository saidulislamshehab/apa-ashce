import { useEffect, useState } from 'react';
import { Trash2, Monitor, Volume2, Gamepad2, Compass, Smartphone } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { toBnDigits } from '../data/locales';
import { sharedTiltController, TILT_SENSITIVITY_CONFIG } from '../game/systems/TiltSteeringController';
import type { SteeringMode, TiltSensitivity } from '../types/game';
import { Panel, useLanguage } from './UI';

export function SettingsModal({ back }: { back?: () => void }) {
  const { settings: s, updateSettings: update, username, setUsername, resetProgress } = useGameStore();
  const { bn, t } = useLanguage();
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  const [tiltStatus, setTiltStatus] = useState(() => sharedTiltController.getStatus());
  const [warning, setWarning] = useState('');
  const [calibrationMsg, setCalibrationMsg] = useState('');

  useEffect(() => {
    const change = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', change);
    sharedTiltController.initializeTiltSteering(s.tiltSensitivity ?? 'medium');
    setTiltStatus(sharedTiltController.getStatus());
    const poll = window.setInterval(() => {
      setTiltStatus(sharedTiltController.getStatus());
    }, 350);
    return () => {
      document.removeEventListener('fullscreenchange', change);
      clearInterval(poll);
    };
  }, [s.tiltSensitivity]);

  async function selectSteeringMode(mode: SteeringMode) {
    setWarning('');
    setCalibrationMsg('');
    if (mode === 'tilt') {
      if (!sharedTiltController.isSupported()) {
        setWarning(
          bn
            ? 'এই ডিভাইসে জাইরোস্কোপ সেন্সর পাওয়া যায়নি। কীবোর্ড বা টাচ বাটন ব্যবহার করুন।'
            : 'Orientation sensor not supported on this device. Use keyboard or touch buttons.'
        );
        return;
      }
      const perm = await sharedTiltController.requestSensorPermission();
      if (perm !== 'granted') {
        setWarning(
          bn
            ? 'ফোন কাত করে চালানোর অনুমতি পাওয়া যায়নি। টাচ বাটন বা জয়স্টিক ব্যবহার করুন।'
            : 'Sensor permission denied. Switch to touch buttons or virtual joystick.'
        );
        setTiltStatus(sharedTiltController.getStatus());
        return;
      }
      sharedTiltController.enableTiltSteering();
      sharedTiltController.setSteeringSensitivity(s.tiltSensitivity ?? 'medium');
      update({ steeringMode: 'tilt', tiltSteering: true });
      setTiltStatus(sharedTiltController.getStatus());
      return;
    }

    sharedTiltController.disableTiltSteering();
    update({ steeringMode: mode, tiltSteering: false });
    setTiltStatus(sharedTiltController.getStatus());
  }

  function handleCalibrate() {
    setWarning('');
    sharedTiltController.calibrateSteering();
    setCalibrationMsg(
      bn ? 'স্টিয়ারিং সফলভাবে ক্যালিব্রেট হয়েছে!' : 'Steering calibrated successfully!'
    );
    window.setTimeout(() => setCalibrationMsg(''), 2600);
  }

  function toggle(
    key: 'shadows' | 'effects' | 'muted' | 'showFps' | 'cameraShake' | 'skipIntros',
    label: string
  ) {
    return (
      <label>
        {label}
        <input
          type="checkbox"
          checked={s[key]}
          disabled={key === 'shadows' && s.graphics === 'low'}
          onChange={(e) => update({ [key]: e.target.checked })}
        />
      </label>
    );
  }

  function slider(
    key: 'resolution' | 'musicVolume' | 'sfxVolume' | 'voiceVolume' | 'masterVolume',
    label: string
  ) {
    return (
      <label className="slider">
        {label}
        <output>{toBnDigits(Math.round(s[key] * 100))}%</output>
        <input
          type="range"
          aria-label={label}
          min={key === 'resolution' ? 0.5 : 0}
          max={1}
          step={0.05}
          value={s[key]}
          onChange={(e) => update({ [key]: +e.target.value })}
        />
      </label>
    );
  }

  const activeMode: SteeringMode = s.steeringMode ?? (s.tiltSteering ? 'tilt' : 'joystick');
  const activeSens: TiltSensitivity = s.tiltSensitivity ?? 'medium';

  return (
    <Panel title={t.settings} back={back}>
      <div className="cards settings">
        <section>
          <h3>
            <Monitor />
            {bn ? 'গ্রাফিক্স' : 'Graphics'}
          </h3>
          <label>
            {t.graphics}
            <select
              value={s.graphics}
              onChange={(e) =>
                update({
                  graphics: e.target.value as typeof s.graphics,
                  shadows: e.target.value !== 'low',
                })
              }
            >
              {(['low', 'medium', 'high'] as const).map((g) => (
                <option value={g} key={g}>
                  {t[g]}
                </option>
              ))}
            </select>
          </label>
          {slider('resolution', bn ? 'রেজোলিউশন' : 'Resolution scale')}
          {toggle('shadows', bn ? 'ছায়া' : 'Shadows')}
          {toggle('effects', bn ? 'বৃষ্টি ও কণা' : 'Rain & particles')}
          {toggle('showFps', t.showFps)}
          <small>
            {bn
              ? 'গ্রাফিক্স পরিবর্তন পরের ধাওয়ায় প্রযোজ্য।'
              : 'Rendering changes apply on the next chase.'}
          </small>
        </section>

        <section>
          <h3>
            <Volume2 />
            {bn ? 'অডিও' : 'Audio'}
          </h3>
          {slider('masterVolume', bn ? 'মাস্টার ভলিউম' : 'Master volume')}
          {slider('sfxVolume', t.sfxVol)}
          {slider('voiceVolume', bn ? 'সংলাপ' : 'Dialogue cues')}
          {slider('musicVolume', t.musicVol)}
          {toggle('muted', t.muteAll)}
        </section>

        <section>
          <h3>
            <Smartphone />
            {bn ? 'স্টিয়ারিং ও জাইরোস্কোপ' : 'Steering & Gyroscope'}
          </h3>
          <label>
            {bn ? 'স্টিয়ারিং মোড' : 'Steering mode'}
            <select
              value={activeMode}
              onChange={(e) => void selectSteeringMode(e.target.value as SteeringMode)}
            >
              <option value="joystick">{bn ? 'ভার্চুয়াল জয়স্টিক' : 'Virtual Joystick'}</option>
              <option value="touch">{bn ? 'টাচ বাটন' : 'Touch Steering Buttons'}</option>
              <option value="tilt">{bn ? 'টিল্ট স্টিয়ারিং (জাইরোস্কোপ)' : 'Tilt Steering (Gyroscope)'}</option>
            </select>
          </label>

          <button
            type="button"
            className="btn"
            onClick={() => void selectSteeringMode('tilt')}
          >
            <Compass size={16} />
            {bn ? 'টিল্ট কন্ট্রোল চালু করুন' : 'Enable Tilt Steering'}
          </button>

          <label>
            {bn ? 'টিল্ট সেনসিটিভিটি' : 'Sensitivity'}
            <select
              value={activeSens}
              onChange={(e) => {
                const lvl = e.target.value as TiltSensitivity;
                sharedTiltController.setSteeringSensitivity(lvl);
                update({ tiltSensitivity: lvl });
              }}
            >
              {(['low', 'medium', 'high'] as const).map((lvl) => (
                <option value={lvl} key={lvl}>
                  {bn ? TILT_SENSITIVITY_CONFIG[lvl].labelBn : TILT_SENSITIVITY_CONFIG[lvl].labelEn}
                </option>
              ))}
            </select>
          </label>

          <button type="button" className="btn" onClick={handleCalibrate}>
            <Compass size={16} />
            {bn ? 'স্টিয়ারিং ক্যালিব্রেট করুন' : 'Calibrate Steering'}
          </button>

          <div className="tilt-meta" style={{ fontSize: '0.8rem', opacity: 0.9, display: 'grid', gap: 3 }}>
            <span>
              {bn ? 'সেন্সর:' : 'Sensor:'}{' '}
              <b>
                {!tiltStatus.supported
                  ? bn
                    ? 'অনুপস্থিত (ডেস্কটপে কীবোর্ড ব্যবহার করুন)'
                    : 'Unavailable (use keyboard)'
                  : tiltStatus.connected
                  ? bn
                    ? 'সংযুক্ত ✓'
                    : 'Connected ✓'
                  : bn
                  ? 'অপেক্ষায়'
                  : 'Waiting'}
              </b>
            </span>
            <span>
              {bn ? 'অনুমতি:' : 'Permission:'} <b>{tiltStatus.permission}</b>
            </span>
            <small>
              {bn
                ? 'ফোন সোজা ধরে ক্যালিব্রেট করুন। বাঁয়ে/ডানে কাত করে গাড়ি ঘোরান।'
                : 'Hold phone naturally and tap Calibrate. Tilt left/right to steer smoothly.'}
            </small>
          </div>

          {calibrationMsg && (
            <p role="status" style={{ color: 'var(--green)', fontWeight: 700, fontSize: '0.85rem' }}>
              {calibrationMsg}
            </p>
          )}
          {warning && (
            <p role="status" style={{ color: 'var(--red)', fontSize: '0.84rem' }}>
              {warning}
            </p>
          )}
        </section>

        <section>
          <h3>
            <Gamepad2 />
            {bn ? 'গেমপ্লে' : 'Gameplay'}
          </h3>
          <label className="driver">
            {bn ? 'চালকের নাম' : 'Driver name'}
            <input
              type="text"
              value={username}
              maxLength={20}
              onChange={(e) => setUsername(e.target.value)}
            />
          </label>
          {document.fullscreenEnabled && (
            <button
              className="btn"
              onClick={() => {
                setWarning('');
                const change = document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen();
                void change.catch(() => setWarning('ব্রাউজার পূর্ণ পর্দার অনুমতি দেয়নি।'));
              }}
            >
              {fullscreen ? 'পূর্ণ পর্দা থেকে বের হন' : 'পূর্ণ পর্দা'}
            </button>
          )}
          {toggle('cameraShake', bn ? 'ক্যামেরা শেক' : 'Camera shake')}
          {toggle('skipIntros', bn ? 'দেখা ভূমিকা এড়িয়ে যান' : 'Skip watched intros')}
          {!back && (
            <button
              className="btn danger"
              onClick={() => {
                if (
                  confirm(
                    bn
                      ? 'অগ্রগতি ও আনলক মুছবেন?'
                      : 'Reset local progress, unlocks and ghost replays?'
                  )
                )
                  resetProgress();
              }}
            >
              <Trash2 />
              {bn ? 'অগ্রগতি মুছুন' : 'Reset local progress'}
            </button>
          )}
        </section>
      </div>
    </Panel>
  );
}
