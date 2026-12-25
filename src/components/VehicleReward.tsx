import { useEffect, useRef } from 'react';
import { Check, KeyRound } from 'lucide-react';
import { Howl } from 'howler';
import { VEHICLE_MAP } from '../data/vehicles';
import { useGameStore } from '../store/useGameStore';
import type { VehicleId } from '../types/game';
import { VehiclePreview, VehicleStats } from './VehicleDetails';

export function VehicleReward({ id, dismiss }: { id: VehicleId; dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const vehicle = VEHICLE_MAP[id];
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const { muted, sfxVolume, masterVolume } = useGameStore.getState().settings;
    const volume = sfxVolume * masterVolume;
    const cue = !muted && volume > 0 ? new Howl({ src: ['/audio/vehicle-unlock.wav'], volume }) : null;
    cue?.play();
    return () => { cue?.unload(); el.close(); };
  }, [id]);
  return <dialog className="vehicle-reward" ref={dialog} aria-labelledby="reward-heading" onCancel={event => { event.preventDefault(); dismiss(); }}>
    <header><KeyRound aria-hidden="true" /><h2 id="reward-heading">নতুন গাড়ি উন্মুক্ত হয়েছে!</h2></header>
    <div className="reward-stage">
      <div className="reward-sparks" aria-hidden="true">{Array.from({length: 12}, (_, i) =>
        <i key={i} style={{ left: (i * 37 % 97) + '%', animationDelay: (i % 5) * .12 + 's' }} />)}</div>
      <VehiclePreview vehicle={vehicle} />
    </div>
    <div className="reward-detail"><h3>{vehicle.nameBn}</h3><VehicleStats vehicle={vehicle} />
      <div className="reward-actions">
        <button className="btn primary" autoFocus onClick={() => { useGameStore.getState().setSelectedVehicle(id); dismiss(); }}><Check />ব্যবহার করুন</button>
        <button className="btn" onClick={dismiss}>পরে ব্যবহার করব</button>
      </div>
    </div>
  </dialog>;
}

