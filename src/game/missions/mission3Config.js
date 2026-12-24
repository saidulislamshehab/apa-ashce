export const MISSION_3_CONFIG = Object.freeze({
  id: 'mission-3',
  name: 'মিশন ৩: কাগজ দেখান!',
  instruction: 'একই রঙের ও চিহ্নের কার্ডে ট্যাপ করুন!',
  targetCount: 5,
  durationSeconds: 15,
  pointsPerMatch: 100,
  dialogues: {
    start: 'কাগজ কই?',
    wrong: 'এইটা আবার কী!',
    correct: 'মামা, মিলছে!',
  },
  palette: [
    { id: 'red', hex: '#e63946', bg: '#ffe3e3' },
    { id: 'green', hex: '#008c61', bg: '#d8f3dc' },
    { id: 'yellow', hex: '#e09f00', bg: '#fff3bf' },
    { id: 'blue', hex: '#1d4ed8', bg: '#dbeafe' },
    { id: 'purple', hex: '#7e22ce', bg: '#f3e8ff' },
  ],
  symbols: [
    { id: 'star', glyph: '★' },
    { id: 'heart', glyph: '♥' },
    { id: 'sun', glyph: '☀' },
    { id: 'umbrella', glyph: '☂' },
    { id: 'note', glyph: '♪' },
    { id: 'flower', glyph: '✿' },
  ],
});
