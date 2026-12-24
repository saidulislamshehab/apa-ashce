import type { EnvironmentalEventKind, MissionDef } from '../../types/game';
import { SeededRandom } from '../engine/SeededRandom';
import type { TrafficSystem } from './TrafficSystem';
import type { AudioManager } from './AudioManager';

export interface ActiveEventBanner {
  kind: EnvironmentalEventKind;
  text: string;
  timer: number;
}

/**
 * Randomly triggers humorous Bangladeshi environmental events with guaranteed
 * passable gaps so they entertain without causing unfair unavoidable crashes.
 */
export class EventSystem {
  private cooldown = 9.0;
  private active: ActiveEventBanner | null = null;

  constructor(
    private mission: MissionDef,
    private traffic: TrafficSystem,
    private audio: AudioManager,
    private rng: SeededRandom
  ) {}

  update(dt: number, playerZ: number): ActiveEventBanner | null {
    if (this.active) {
      this.active.timer -= dt;
      if (this.active.timer <= 0) this.active = null;
    }

    this.cooldown -= dt;
    if (this.cooldown <= 0) {
      this.cooldown = this.rng.range(13, 21);
      this.triggerRandomEvent(playerZ);
    }

    return this.active;
  }

  private triggerRandomEvent(playerZ: number): void {
    const events: EnvironmentalEventKind[] = [
      'bus_stop',
      'rickshaw_block',
      'goat_crossing',
      'signal_blackout',
      'wedding_procession',
      'tea_stall_comment',
      'decoy_taunt',
      'slow_truck',
    ];
    const kind = this.rng.pick(events);
    const lane = this.rng.int(0, Math.max(0, this.mission.lanes - 2)); // always keeps right/other lanes passable!

    switch (kind) {
      case 'bus_stop': {
        const bus = this.traffic.spawnOne(playerZ - 95, 'bus', 0);
        if (bus) bus.stoppedEvent = true;
        this.audio.playHorn('bus');
        this.audio.triggerDialogue('jam');
        this.active = { kind, text: '🚌 বাস হঠাৎ যাত্রী তুলতে থেমে গেল!', timer: 3.8 };
        break;
      }
      case 'rickshaw_block': {
        this.traffic.spawnOne(playerZ - 85, 'rickshaw', lane);
        this.audio.triggerDialogue('horn');
        this.active = { kind, text: '🚲 রিকশা শর্টকাট আটকাইয়া দিছে!', timer: 3.5 };
        break;
      }
      case 'goat_crossing': {
        this.traffic.spawnOne(playerZ - 78, 'goat', 1);
        this.audio.triggerDialogue('goat');
        this.active = { kind, text: '🐐 ছাগল রাস্তা ছাড়তে নারাজ!', timer: 3.6 };
        break;
      }
      case 'signal_blackout': {
        this.audio.triggerDialogue('fog');
        this.active = { kind, text: '🚦 ট্রাফিক সিগন্যালে কারেন্ট চলে গেছে!', timer: 3.4 };
        break;
      }
      case 'wedding_procession': {
        this.traffic.spawnOne(playerZ - 102, 'wedding_van', 0);
        this.audio.playHorn('car');
        this.active = { kind, text: '💒 বিয়ের গাড়ি! রাস্তা একটু ধীরে...', timer: 4.0 };
        break;
      }
      case 'tea_stall_comment': {
        this.audio.triggerDialogue('tea_stall', true);
        this.active = { kind, text: '☕ মামা: চা খাইয়া যান ভাই!', timer: 3.5 };
        break;
      }
      case 'decoy_taunt': {
        this.audio.triggerDialogue('rumor');
        this.active = { kind, text: '🎭 ভুয়া গাড়ি: "ভুল গাড়ি ধরছেন ভাই!"', timer: 3.4 };
        break;
      }
      case 'slow_truck': {
        const truck = this.traffic.spawnOne(playerZ - 95, 'truck', lane);
        if (truck) truck.speed = 6.2;
        this.audio.playHorn('bus');
        this.active = { kind, text: '🚛 "নাম্বার ওয়ান পরিবহন" — গতি ৫ কি.মি./ঘ.', timer: 3.8 };
        break;
      }
    }
  }
}
