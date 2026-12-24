import { Award, Lock } from 'lucide-react';
import { EASTER_EGGS } from '../data/easterEggs';
import { useGameStore } from '../store/useGameStore';
import { Panel, useLanguage } from './UI';

export function AchievementsModal() {
  const unlocked = useGameStore((s) => s.unlockedAchievements);
  const { bn, t } = useLanguage();
  return (
    <Panel
      title={t.achievements}
      action={
        <strong>
          {unlocked.length} / {EASTER_EGGS.length}
        </strong>
      }
    >
      <div className="cards">
        {EASTER_EGGS.map((e) => {
          const done = unlocked.includes(e.id);
          const masked = e.hidden && !done;
          return (
            <section className={done ? 'active' : ''} key={e.id}>
              {done ? <Award color="var(--gold)" /> : <Lock />}
              <h3>{masked ? (bn ? 'গোপন' : 'Secret') : bn ? e.titleBn : e.titleEn}</h3>
              <p>
                {done
                  ? bn
                    ? e.descriptionBn
                    : e.descriptionEn
                  : masked
                    ? t.locked
                    : bn
                      ? e.hintBn
                      : e.hintEn}
              </p>
              {done && <small>{bn ? e.rewardTextBn : e.rewardTextEn}</small>}
            </section>
          );
        })}
      </div>
    </Panel>
  );
}
