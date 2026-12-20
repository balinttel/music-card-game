import './navigation.mjs';

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(error => {
    console.warn('Myster offline setup failed', error);
  });
}
