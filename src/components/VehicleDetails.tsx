import { toBnDigits } from '../data/locales';
import type { VehicleDef } from '../types/game';
import { Meter } from './UI';

const gauges = [
  ['গতি', 'topSpeed', 220],
  ['ত্বরণ', 'acceleration', 10],
  ['নিয়ন্ত্রণ', 'handling', 10],
  ['শক্তি', 'durability', 200],
  ['নাইট্রো', 'nitroCapacity', 150],
] as const;

export function VehicleStats({ vehicle }: { vehicle: VehicleDef }) {
  return <div className="vehicle-stats">{gauges.map(([label, key, max]) =>
    <div className="stat" key={key}><span>{label}</span><Meter value={vehicle.stats[key] / max} /><b>{toBnDigits(vehicle.stats[key])}</b></div>
  )}</div>;
}
export function VehiclePreview({ vehicle }: { vehicle: VehicleDef }) {
  return <img className="vehicle-preview" decoding="async" width="800" height="464"
    src={'/assets/vehicles/' + vehicle.id + '.webp'} alt={vehicle.nameBn} />;
}

