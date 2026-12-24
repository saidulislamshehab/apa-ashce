import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { StartupIntro } from './components/StartupIntro';
import './index.css';
import './startup.css';

const sessionKey = 'apa-ashce:startup-seen';
let firstVisit = true;
// Decide once per document, outside React's strict-mode effect replay.
try {
  firstVisit = !sessionStorage.getItem(sessionKey);
  if (firstVisit) sessionStorage.setItem(sessionKey, '1');
} catch {
  // Storage may be disabled. The startup still runs only once per document.
}

// Start downloads straight away. A delayed image or font must never hold up Skip.
const backdrop = new Image();
backdrop.src = '/assets/backgrounds/dhaka.webp';
void Promise.allSettled([
  backdrop.decode?.(),
  document.fonts.load('700 64px "Hind Siliguri"', 'আপা আসছে?'),
  document.fonts.load('500 18px "Hind Siliguri"', 'বাংলা'),
  document.fonts.load('700 20px "Barlow Condensed"'),
  document.fonts.load('400 64px Anton'),
]);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {firstVisit ? (
      <StartupIntro>
        <App />
      </StartupIntro>
    ) : (
      <App />
    )}
  </React.StrictMode>,
);
