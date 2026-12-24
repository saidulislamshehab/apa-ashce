export const MISSION_5_CONFIG = Object.freeze({
  id: 'mission-5',
  number: 5,
  name: 'মিশন ৫: কামব্যাক ক্যানসেল!',
  shortTitle: 'কামব্যাক ক্যানসেল!',
  instruction: 'ট্যাপ করে মিটার পূরণ করুন!',
  objective: '১০ সেকেন্ডে ১২টি অংশ পূরণ করুন',
  targetCount: 12,
  durationSeconds: 10,
  assistedDurationSeconds: 15,
  maxScore: 100,
  dialogues: {
    start: 'মামা, শুরু করেন!',
    mid: 'আর অল্প বাকি!',
    cancel: 'মামা, কামব্যাক ক্যানসেল!',
    fail: 'আবার চেষ্টা করেন, মামা!',
  },
});
