import { useEffect, useState } from 'react';
import { Trash2, Monitor, Volume2, Gamepad2 } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { toBnDigits } from '../data/locales';
import { Panel, useLanguage } from './UI';

export function SettingsModal({ back }: { back?: () => void }) {
  const { settings: s, updateSettings: update, username, setUsername, resetProgress } = useGameStore();
  const { bn, t } = useLanguage();
  const [fullscreen, setFullscreen] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const change = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', change);
    return () => document.removeEventListener('fullscreenchange', change);
  }, []);
  const [warning, setWarning] = useState('');
  async function setTilt(enabled:boolean) {
    setWarning('');
    if(enabled) {
      const orientation = window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>}) | undefined;
      try {
        if(!orientation || (orientation.requestPermission && await orientation.requestPermission() !== 'granted')) {
          setWarning('ফোন কাত করে চালানোর অনুমতি নেই। পর্দার তীর ব্যবহার করুন।');
          return;
        }
      } catch {
        setWarning('সেন্সর চালু করা যায়নি। পর্দার তীর ব্যবহার করুন।');
        return;
      }
    }
    update({tiltSteering: enabled});
  }
  function toggle(
    key: 'shadows' | 'effects' | 'muted' | 'tiltSteering' | 'showFps' | 'cameraShake' | 'skipIntros',
    label: string,
  ) {
    return (
      <label>
        {label}
        <input
          type="checkbox"
          checked={s[key]}
          disabled={key === 'shadows' && s.graphics === 'low'}
          onChange={(e) => key === 'tiltSteering' ? void setTilt(e.target.checked) : update({ [key]: e.target.checked })}
        />
      </label>
    );
  }
  function slider(
    key: 'resolution' | 'musicVolume' | 'sfxVolume' | 'voiceVolume' | 'masterVolume',
    label: string,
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
                update({ graphics: e.target.value as typeof s.graphics, shadows: e.target.value !== 'low' })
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
            {bn ? 'গ্রাফিক্স পরিবর্তন পরের ধাওয়ায় প্রযোজ্য।' : 'Rendering changes apply on the next chase.'}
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
            <button className="btn" onClick={()=>{
              setWarning('');
              const change = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
              void change.catch(()=>setWarning('ব্রাউজার পূর্ণ পর্দার অনুমতি দেয়নি।'));
            }}>{fullscreen ? 'পূর্ণ পর্দা থেকে বের হন' : 'পূর্ণ পর্দা'}</button>
          )}
          {toggle('tiltSteering', t.tiltSteering)}
          {warning && <p role="status">{warning}</p>}
          {toggle('cameraShake', bn ? 'ক্যামেরা শেক' : 'Camera shake')}
          {toggle('skipIntros', bn ? 'দেখা ভূমিকা এড়িয়ে যান' : 'Skip watched intros')}
          {!back && (
            <button
              className="btn danger"
              onClick={() => {
                if (confirm(bn ? 'অগ্রগতি ও আনলক মুছবেন?' : 'Reset local progress, unlocks and ghost replays?'))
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
