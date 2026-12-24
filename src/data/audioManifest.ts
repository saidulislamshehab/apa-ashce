/**
 * Configurable audio asset manifest for authorized/original clips.
 * Drop licensed .mp3 / .ogg files into public/audio/ and set enabled: true
 * to seamlessly override the built-in Web Audio synthesizer fallback.
 *
 * IMPORTANT: Never add copyrighted recordings or unauthorized voice imitations.
 */
export interface AudioClipEntry {
  url: string;
  volume?: number;
  loop?: boolean;
  enabled: boolean;
}

export const AUDIO_MANIFEST: Record<string, AudioClipEntry> = {
  // Music & ambience
  music_chase: { url: '/audio/music_chase.mp3', volume: 0.35, loop: true, enabled: false },
  ambience_rain: { url: '/audio/ambience_rain.mp3', volume: 0.25, loop: true, enabled: false },
  // Vehicle SFX
  sfx_horn_bus: { url: '/audio/horn_bus.mp3', volume: 0.5, enabled: false },
  sfx_collision: { url: '/audio/collision.mp3', volume: 0.65, enabled: false },
  sfx_nitro: { url: '/audio/nitro.mp3', volume: 0.5, enabled: false },
  // Authorized voice clips (original parody actors only)
  apa_jam: { url: '/audio/voice/apa_jam.mp3', volume: 0.9, enabled: false },
  apa_shortcut: { url: '/audio/voice/apa_shortcut.mp3', volume: 0.9, enabled: false },
  apa_road: { url: '/audio/voice/apa_road.mp3', volume: 0.9, enabled: false },
  apa_breaker: { url: '/audio/voice/apa_breaker.mp3', volume: 0.9, enabled: false },
  apa_rumor: { url: '/audio/voice/apa_rumor.mp3', volume: 0.9, enabled: false },
  apa_december: { url: '/audio/voice/apa_december.mp3', volume: 0.9, enabled: false },
  npc_side: { url: '/audio/voice/npc_side.mp3', volume: 0.85, enabled: false },
  npc_plane: { url: '/audio/voice/npc_plane.mp3', volume: 0.85, enabled: false },
  npc_escape: { url: '/audio/voice/npc_escape.mp3', volume: 0.85, enabled: false },
  tea_mama: { url: '/audio/voice/tea_mama.mp3', volume: 0.85, enabled: false },
  decoy_taunt: { url: '/audio/voice/decoy_taunt.mp3', volume: 0.9, enabled: false },
  npc_goat: { url: '/audio/voice/npc_goat.mp3', volume: 0.85, enabled: false },
  radio_fog: { url: '/audio/voice/radio_fog.mp3', volume: 0.85, enabled: false },
  radio_win: { url: '/audio/voice/radio_win.mp3', volume: 0.9, enabled: false },
  radio_fail: { url: '/audio/voice/radio_fail.mp3', volume: 0.9, enabled: false },
};
