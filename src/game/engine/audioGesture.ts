// WebKit can require construction and resume inside the gesture that starts
// a mission. The scene module itself can arrive several seconds later.
let pending: AudioContext | null = null;
function create() {
  const Ctor = window.AudioContext || (window as Window & {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

export function prepareAudio() {
  pending ??= create();
  if (pending && pending.state !== 'running') void pending.resume().catch(() => {});
}

export function takeAudio() {
  const ctx = pending ?? create();
  pending = null;
  return ctx;
}

export function discardAudio() {
  void pending?.close().catch(() => {});
  pending = null;
}
