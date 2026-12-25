import { useState } from 'react';
import { Check, LockKeyhole, Warehouse, KeyRound, Sparkles, CarFront } from 'lucide-react';
import { VEHICLES } from '../data/vehicles';
import { COSMETIC_ITEMS, ECONOMY_CONFIG } from '../game/config/economyConfig';
import { toBnDigits } from '../data/locales';
import { useGameStore } from '../store/useGameStore';
import { Panel, useLanguage } from './UI';
import { VehiclePreview, VehicleStats } from './VehicleDetails';
import '../garage.css';

export function GarageModal() {
  const {
    selectedVehicleId,
    unlockedVehicles,
    setSelectedVehicle,
    coinBalance,
    purchaseVehicle,
    purchasedCosmetics,
    equippedCosmetics,
    purchaseCosmetic,
    equipCosmetic,
  } = useGameStore();
  const { t } = useLanguage();
  const [tab, setTab] = useState<'vehicles' | 'cosmetics'>('vehicles');
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <Panel
      kind="garage"
      title={
        <>
          <Warehouse aria-hidden="true" />
          {tab === 'vehicles' ? t.garage : 'কয়েন শপ'}
        </>
      }
      action={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#ffe285' }}>
            <span className="coin-icon" aria-hidden="true">৳</span>
            <b>{toBnDigits(coinBalance.toLocaleString())}</b>
          </span>
          <strong className="garage-count">
            <KeyRound aria-hidden="true" />
            উন্মুক্ত <b>{toBnDigits(unlockedVehicles.length)} / {toBnDigits(VEHICLES.length)}</b>
          </strong>
        </span>
      }
    >
      <div className="tabs" style={{ marginBottom: 14 }}>
        <button
          className="btn"
          aria-pressed={tab === 'vehicles'}
          onClick={() => {
            setTab('vehicles');
            setFeedback(null);
          }}
        >
          <CarFront /> গাড়ির গ্যারেজ
        </button>
        <button
          className="btn"
          aria-pressed={tab === 'cosmetics'}
          onClick={() => {
            setTab('cosmetics');
            setFeedback(null);
          }}
        >
          <Sparkles /> কয়েন শপ (কসমেটিক)
        </button>
      </div>

      {feedback && (
        <p role="status" style={{ color: '#fde047', fontWeight: 700, marginBottom: 10 }}>
          {feedback}
        </p>
      )}

      {tab === 'vehicles' ? (
        <div className="garage-grid">
          {VEHICLES.map((vehicle) => {
            const unlocked = unlockedVehicles.includes(vehicle.id);
            const selected = vehicle.id === selectedVehicleId;
            const price = ECONOMY_CONFIG.vehiclePrices[vehicle.id] ?? 0;
            const canAfford = coinBalance >= price;
            return (
              <article
                key={vehicle.id}
                className="vehicle-card"
                data-id={vehicle.id}
                data-state={selected ? 'selected' : unlocked ? 'available' : 'locked'}
              >
                <div className="vehicle-stage">
                  <VehiclePreview vehicle={vehicle} />
                  {selected && (
                    <span className="vehicle-badge">
                      <Check />
                      {t.equipped}
                    </span>
                  )}
                  {!unlocked && (
                    <span className="vehicle-lock" aria-label={t.locked}>
                      <LockKeyhole />
                    </span>
                  )}
                </div>
                <div className="vehicle-info">
                  <h3>{vehicle.nameBn}</h3>
                  <p>{vehicle.taglineBn}</p>
                  <VehicleStats vehicle={vehicle} />
                  {unlocked ? (
                    <button
                      className="btn vehicle-select"
                      disabled={selected}
                      aria-pressed={selected}
                      onClick={() => setSelectedVehicle(vehicle.id)}
                    >
                      {selected ? (
                        <>
                          <Check />
                          {t.equipped}
                        </>
                      ) : (
                        <>
                          <KeyRound />
                          {t.equip}
                        </>
                      )}
                    </button>
                  ) : (
                    <>
                      <button
                        className={'btn vehicle-select' + (canAfford && price > 0 ? ' primary' : '')}
                        disabled={!canAfford || price <= 0}
                        onClick={() => {
                          const res = purchaseVehicle(vehicle.id);
                          if (res.ok) {
                            setFeedback(`${vehicle.nameBn} সফলভাবে কেনা হয়েছে!`);
                          } else if (res.error === 'insufficient') {
                            setFeedback('অপর্যাপ্ত কয়েন');
                          }
                        }}
                      >
                        {price > 0 ? (
                          canAfford ? (
                            <>
                              <span className="coin-icon" aria-hidden="true">৳</span>
                              কিনুন · {toBnDigits(price.toLocaleString())}
                            </>
                          ) : (
                            <>
                              <LockKeyhole />
                              {vehicle.unlockRequirementBn} · ৳{toBnDigits(price.toLocaleString())}
                            </>
                          )
                        ) : (
                          <>
                            <LockKeyhole />
                            {vehicle.unlockRequirementBn}
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="cards cars">
          {COSMETIC_ITEMS.map((item) => {
            const owned = purchasedCosmetics.includes(item.id);
            const equipped = equippedCosmetics[item.category] === item.id;
            const canAfford = coinBalance >= item.price;
            return (
              <section className={equipped ? 'active' : ''} key={item.id}>
                <h3>
                  <span
                    style={{
                      display: 'inline-block',
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      background: item.previewColor,
                      border: '1px solid rgba(255,255,255,0.5)',
                    }}
                  />
                  {item.nameBn}
                </h3>
                <small>{item.descriptionBn}</small>
                <small style={{ opacity: 0.75 }}>শুধু ভিজ্যুয়াল</small>
                {owned ? (
                  <button
                    className="btn"
                    onClick={() => equipCosmetic(item.category, equipped ? null : item.id)}
                  >
                    {equipped ? (
                      <>
                        <Check /> ব্যবহৃত হচ্ছে
                      </>
                    ) : (
                      'ব্যবহার করুন'
                    )}
                  </button>
                ) : (
                  <button
                    className={'btn' + (canAfford ? ' primary' : '')}
                    disabled={!canAfford}
                    onClick={() => {
                      const res = purchaseCosmetic(item.id);
                      if (res.ok) {
                        setFeedback(`${item.nameBn} কেনা হয়েছে!`);
                      } else if (res.error === 'insufficient') {
                        setFeedback('অপর্যাপ্ত কয়েন');
                      }
                    }}
                  >
                    {canAfford ? (
                      <>
                        <span className="coin-icon" aria-hidden="true">৳</span>
                        কিনুন · {toBnDigits(item.price.toLocaleString())}
                      </>
                    ) : (
                      <>
                        <LockKeyhole />
                        অপর্যাপ্ত কয়েন ({toBnDigits(item.price.toLocaleString())})
                      </>
                    )}
                  </button>
                )}
              </section>
            );
          })}
        </div>
      )}
    </Panel>
  );
}
