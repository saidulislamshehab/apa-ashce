import { CarFront, Check, Lock } from 'lucide-react';
import { VEHICLES } from '../data/vehicles';
import { useGameStore } from '../store/useGameStore';
import { Meter, Panel, useLanguage } from './UI';

export function GarageModal() {
  const { selectedVehicleId, unlockedVehicles, setSelectedVehicle } = useGameStore();
  const { t, bn } = useLanguage();
  return (
    <Panel
      title={t.garage}
      action={
        <strong>
          {unlockedVehicles.length} / {VEHICLES.length}
        </strong>
      }
    >
      <div className="cards cars">
        {VEHICLES.map((v) => {
          const unlocked = unlockedVehicles.includes(v.id);
          const equipped = selectedVehicleId === v.id;
          const s = v.stats;
          const names = bn
            ? ['গতি', 'ত্বরণ', 'নিয়ন্ত্রণ', 'শক্তি', 'নাইট্রো']
            : ['Speed', 'Accel', 'Handling', 'Armor', 'Nitro'];
          return (
            <section className={equipped ? 'active' : ''} key={v.id}>
              {v.isSecret && !unlocked ? (
                <>
                  <Lock />
                  <h3>{bn ? 'গোপন গাড়ি' : 'Secret vehicle'}</h3>
                  <small>{t.locked}</small>
                </>
              ) : (
                <>
                  <h3>
                    <CarFront color={v.primaryColor} />
                    {bn ? v.nameBn : v.nameEn}
                  </h3>
                  <small>{bn ? v.taglineBn : v.taglineEn}</small>
                  {[
                    [s.topSpeed, 220],
                    [s.acceleration, 10],
                    [s.handling, 10],
                    [s.durability, 200],
                    [s.nitroCapacity, 150],
                  ].map(([n, max], i) => (
                    <div key={i} className="stat">
                      {names[i]}
                      <Meter value={n / max} />
                      <b>{n}</b>
                    </div>
                  ))}
                  <button
                    disabled={!unlocked || equipped}
                    className="btn"
                    onClick={() => setSelectedVehicle(v.id)}
                  >
                    {equipped ? (
                      <>
                        <Check />
                        {t.equipped}
                      </>
                    ) : unlocked ? (
                      t.equip
                    ) : (
                      <>
                        <Lock />
                        {bn ? v.unlockRequirementBn : v.unlockRequirementEn}
                      </>
                    )}
                  </button>
                </>
              )}
            </section>
          );
        })}
      </div>
    </Panel>
  );
}
