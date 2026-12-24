import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// The first paint lives in index.html and never depends on WebGL or WASM.
async function boot() {
  const status = document.querySelector('#boot span')!;
  const progress = document.querySelector<HTMLProgressElement>('#boot progress')!;
  const backdrop = new Image();
  backdrop.src = '/assets/backgrounds/dhaka.webp';
  const assets = [
    backdrop.decode(),
    document.fonts.load('400 64px Anton'),
    document.fonts.load('700 20px "Barlow Condensed"'),
    document.fonts.load('700 18px "Hind Siliguri"', 'বাংলা'),
  ];
  progress.max = assets.length;
  progress.value = 0;
  const ready = Promise.allSettled(
    assets.map((asset) =>
      asset.finally(() => {
        progress.value++;
        status.textContent = 'Preparing menu · ' + progress.value + ' / ' + assets.length;
      }),
    ),
  );
  // Never strand players on the loader if an optional font or image stalls.
  await Promise.race([ready, new Promise((resolve) => setTimeout(resolve, 2500))]);
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

boot().catch(() => {
  document.querySelector('#boot span')!.textContent = 'Could not start the game. Please reload.';
});
