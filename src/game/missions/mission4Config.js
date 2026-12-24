export const MISSION_4_CONFIG = Object.freeze({
  id: 'mission-4',
  name: 'মিশন ৪: গেটের গণ্ডগোল',
  instruction: 'যে বাটন জ্বলবে, সেটাতে ট্যাপ করুন!',
  targetCount: 8,
  durationSeconds: 15,
  pointsPerTap: 100,
  dialogues: {
    start: 'মামা, বাটন চাপেন!',
    wrong: 'এইটা কী করলেন!',
    almost: 'আর একটু!',
  },
  buttons: [
    { id: 'red', color: '#e63946', lit: '#ff758f', symbol: '▲' },
    { id: 'yellow', color: '#f4a261', lit: '#ffe066', symbol: '●' },
    { id: 'green', color: '#008c61', lit: '#52b788', symbol: '★' },
  ],
});
