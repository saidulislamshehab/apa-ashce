import { initializeApp, getApps } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: 'AIzaSyBF4Lh-0R0PlJVRs80FD-SccFmjr18NjxY',
  authDomain: 'apaashce.firebaseapp.com',
  databaseURL: 'https://apaashce-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'apaashce',
  storageBucket: 'apaashce.firebasestorage.app',
  messagingSenderId: '870163039670',
  appId: '1:870163039670:web:8b75d48e3ea189c6826d17',
  measurementId: 'G-MS3PDP336K',
};

export const firebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(firebaseApp);

// Initialize Analytics safely only in supported browser environments
export let analyticsPromise = Promise.resolve<ReturnType<typeof getAnalytics> | null>(null);
if (typeof window !== 'undefined') {
  analyticsPromise = isSupported()
    .then((ok) => (ok ? getAnalytics(firebaseApp) : null))
    .catch(() => null);
}
