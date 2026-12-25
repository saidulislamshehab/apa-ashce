import { useState } from 'react';
import { CarFront, Check, Lock, Sparkles } from 'lucide-react';
import { VEHICLES } from '../data/vehicles';
import { COSMETIC_ITEMS, ECONOMY_CONFIG } from '../game/config/economyConfig';
import { useGameStore } from '../store/useGameStore';
import { toBnDigits } from '../data/locales';
import { Meter, Panel, useLanguage } from './UI';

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
  const { t, bn } = useLanguage();
  const [tab, setTab] = useState<'vehicles' | 'cosmetics'>('vehicles');
  const [feedback, setFeedback] = useState<string | null>(null);

  return (
    <Panel
      title={tab === 'vehicles' ? (bn ? 'গাড়ির গ্যারেজ' : 'Vehicle Garage') : bn ? 'কয়েন শপ' : 'Coin Shop'}
      action={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#ffe285' }}>
            <span className="coin-icon" aria-hidden="true">৳</span>
            <b>{bn ? toBnDigits(coinBalance.toLocaleString()) : coinBalance.toLocaleString()}</b>
          </span>
          <strong>
            {unlockedVehicles.length} / {VEHICLES.length}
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
          <CarFront /> {bn ? 'গাড়ির গ্যারেজ' : 'Vehicles'}
        </button>
        <button
          className="btn"
          aria-pressed={tab === 'cosmetics'}
          onClick={() => {
            setTab('cosmetics');
            setFeedback(null);
          }}
        >
          <Sparkles /> {bn ? 'কয়েন শপ (কসমেটিক)' : 'Cosmetic Shop'}
        </button>
      </div>

      {feedback && (
        <p role="status" style={{ color: '#fde047', fontWeight: 700, marginBottom: 10 }}>
          {feedback}
        </p>
      )}

      {tab === 'vehicles' ? (
        <div className="cards cars">
          {VEHICLES.map((v) => {
            const unlocked = unlockedVehicles.includes(v.id);
            const equipped = selectedVehicleId === v.id;
            const price = ECONOMY_CONFIG.vehiclePrices[v.id] ?? 0;
            const canAfford = coinBalance >= price;
            const s = v.stats;
            const names = bn
              ? ['গতি', 'ত্বরণ', 'নিয়ন্ত্রণ', 'শক্তি', 'নাইট্রো']
              : ['Speed', 'Accel', 'Handling', 'Armor', 'Nitro'];
            return (
              <section className={equipped ? 'active' : ''} key={v.id}>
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
                {unlocked ? (
                  <button
                    disabled={equipped}
                    className="btn"
                    onClick={() => setSelectedVehicle(v.id)}
                  >
                    {equipped ? (
                      <>
                        <Check />
                        {t.equipped}
                      </>
                    ) : (
                      t.equip
                    )}
                  </button>
                ) : (
                  <button
                    className={'btn' + (canAfford ? ' primary' : '')}
                    disabled={!canAfford}
                    onClick={() => {
                      const res = purchaseVehicle(v.id);
                      if (res.ok) {
                        setFeedback(
                          bn
                            ? `${v.nameBn} সফলভাবে কেনা হয়েছে!`
                            : `Unlocked ${v.nameEn}!`
                        );
                      } else if (res.error === 'insufficient') {
                        setFeedback(bn ? 'অপর্যাপ্ত কয়েন' : 'Insufficient coins');
                      }
                    }}
                  >
                    {canAfford ? (
                      <>
                        <span className="coin-icon" aria-hidden="true">৳</span>
                        {bn ? `গাড়ি কিনুন · ${toBnDigits(price)}` : `Buy · ${price}`}
                      </>
                    ) : (
                      <>
                        <Lock />
                        {bn ? `অপর্যাপ্ত কয়েন (${toBnDigits(price)})` : `Need ${price} Coins`}
                      </>
                    )}
                  </button>
                )}
              </section>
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
                  {bn ? item.nameBn : item.nameEn}
                </h3>
                <small>{bn ? item.descriptionBn : item.descriptionEn}</small>
                <small style={{ opacity: 0.75, textTransform: 'uppercase' }}>
                  {item.category} · {bn ? 'শুধু ভিজ্যুয়াল' : 'Cosmetic only'}
                </small>
                {owned ? (
                  <button
                    className="btn"
                    onClick={() => equipCosmetic(item.category, equipped ? null : item.id)}
                  >
                    {equipped ? (
                      <>
                        <Check /> {bn ? 'ব্যবহৃত হচ্ছে' : 'Equipped'}
                      </>
                    ) : bn ? (
                      'ব্যবহার করুন'
                    ) : (
                      'Equip'
                    )}
                  </button>
                ) : (
                  <button
                    className={'btn' + (canAfford ? ' primary' : '')}
                    disabled={!canAfford}
                    onClick={() => {
                      const res = purchaseCosmetic(item.id);
                      if (res.ok) {
                        setFeedback(
                          bn ? `${item.nameBn} কেনা হয়েছে!` : `Purchased ${item.nameEn}!`
                        );
                      } else if (res.error === 'insufficient') {
                        setFeedback(bn ? 'অপর্যাপ্ত কয়েন' : 'Insufficient coins');
                      }
                    }}
                  >
                    {canAfford ? (
                      <>
                        <span className="coin-icon" aria-hidden="true">৳</span>
                        {bn ? `কিনুন · ${toBnDigits(item.price)}` : `Buy · ${item.price}`}
                      </>
                    ) : (
                      <>
                        <Lock />
                        {bn ? `অপর্যাপ্ত কয়েন (${toBnDigits(item.price)})` : `Need ${item.price} Coins`}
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
