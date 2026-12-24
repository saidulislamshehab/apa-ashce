export const MISSION_2_CONFIG = Object.freeze({
  id: 'mission-2',
  name: 'মিশন ২: সীমান্তে দৌড়',
  instruction: 'ডানে-বামে সরে বাধা এড়ান!',
  durationSeconds: 20,
  maxLives: 3,
  clearBonus: 40,
  dialogues: {
    start: 'দৌড়ান মামা!',
    hit: 'আরে ভাই, দেখে চলেন!',
    cheer: 'সাবাশ বাঙালি!',
  },
  obstacles: [
    { key: 'obs-banana', path: 'assets/sprites/obstacle-banana.svg', width: 110, height: 80, scale: 0.62, hitW: 40, hitH: 26 },
    { key: 'obs-pothole', path: 'assets/sprites/obstacle-pothole.svg', width: 130, height: 60, scale: 0.66, hitW: 52, hitH: 22 },
    { key: 'obs-rickshaw', path: 'assets/sprites/rickshaw-prop.svg', width: 180, height: 120, scale: 0.54, hitW: 56, hitH: 42 },
    { key: 'obs-box', path: 'assets/sprites/obstacle-box.svg', width: 110, height: 104, scale: 0.62, hitW: 44, hitH: 38 },
    { key: 'obs-haystack', path: 'assets/sprites/obstacle-haystack.svg', width: 130, height: 110, scale: 0.62, hitW: 46, hitH: 40 },
    { key: 'obs-barrier', path: 'assets/sprites/obstacle-barrier.svg', width: 130, height: 86, scale: 0.72, hitW: 60, hitH: 26 },
  ],
});
