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
  music_lobby: { url: '/audio/lobby_music.m4a', volume: 0.22, loop: true, enabled: true },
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
  // Cinematic Intro placeholders (drop in authorized original clips & set enabled: true)
  intro_birds: { url: '/audio/cinematic/morning_birds.mp3', volume: 0.35, loop: true, enabled: false },
  intro_goat: { url: '/audio/cinematic/goat_bleat.mp3', volume: 0.7, enabled: false },
  intro_footsteps: { url: '/audio/cinematic/footsteps.mp3', volume: 0.5, enabled: false },
  intro_binoculars: { url: '/audio/cinematic/binoculars.mp3', volume: 0.5, enabled: false },
  intro_door: { url: '/audio/cinematic/car_door.mp3', volume: 0.65, enabled: false },
  intro_ignition: { url: '/audio/cinematic/engine_ignition.mp3', volume: 0.7, enabled: false },
  intro_horn_funny: { url: '/audio/cinematic/funny_horn.mp3', volume: 0.72, enabled: false },
  intro_screech: { url: '/audio/cinematic/tire_screech.mp3', volume: 0.65, enabled: false },
  intro_apa_look: { url: '/audio/voice/intro_apa_look.mp3', volume: 0.95, enabled: false },
  intro_player_whoa: { url: '/audio/voice/intro_player_whoa.mp3', volume: 0.95, enabled: false },
  intro_apa_drive: { url: '/audio/voice/intro_apa_drive.mp3', volume: 0.95, enabled: false },
  intro_bg_voice: { url: '/audio/voice/nitto_ami_nisho_ami.mp3', volume: 0.95, enabled: true },
  // In-game random & collision voice clips (played sequentially with gap & ducking)
  voice_apar_power_chai: { url: '/audio/voice/apar_power_chai.mp3', volume: 0.95, enabled: true },
  voice_aur_ek_namrud: { url: '/audio/voice/aur_ek_namrud.mp3', volume: 0.95, enabled: true },
  voice_ei_mobile_phone: { url: '/audio/voice/ei_mobile_phone.mp3', volume: 0.95, enabled: true },
  voice_haranor_betha: { url: '/audio/voice/haranor_betha.mp3', volume: 0.95, enabled: true },
  voice_iska_matlab: { url: '/audio/voice/iska_matlab_kya_hei.mp3', volume: 0.95, enabled: true },
  voice_ki_oporadh: { url: '/audio/voice/ki_oporadh_korechi.mp3', volume: 0.95, enabled: true },
  voice_misti_kumra: { url: '/audio/voice/misti_kumra_beguni.mp3', volume: 0.95, enabled: true },
  voice_podda_nodite: { url: '/audio/voice/podda_nodite_chubano.mp3', volume: 0.95, enabled: true },
  voice_pyeaj_charao: { url: '/audio/voice/pyeaj_charao_ranna.mp3', volume: 0.95, enabled: true },
};
