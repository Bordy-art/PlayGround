// Willowmere — entry point: waits for the pixel font, builds the world and starts the loop.
import { Game } from './game.js';

async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  const wanted = [
    '8px Silkscreen',
    '10px Silkscreen',
    '700 8px Silkscreen',
    '700 36px Silkscreen'
  ];
  const loads = wanted.map((f) => document.fonts.load(f).catch(() => []));
  await Promise.race([
    Promise.all(loads).catch(() => []),
    new Promise((resolve) => setTimeout(resolve, 2500))
  ]);
}

async function boot() {
  const loading = document.getElementById('loading');
  const loadingText = document.getElementById('loading-text');
  try {
    await loadFonts();
    if (loadingText) loadingText.textContent = 'Painting the meadow...';
    // let the loading card paint before the synchronous pixel-art bake begins
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));

    const canvas = document.getElementById('game');
    if (!canvas) throw new Error('Game canvas not found.');
    const game = new Game(canvas);
    window.__game = game;
    game.start();
    if (loading) loading.remove();
    window.dispatchEvent(new CustomEvent('willowmere:ready'));
  } catch (err) {
    console.error('Willowmere failed to start:', err);
    if (loading) {
      const msg = (err && err.message) ? err.message : String(err);
      loading.innerHTML = '<span>Willowmere could not start.</span><small></small>';
      const small = loading.querySelector('small');
      if (small) small.textContent = msg;
    }
  }
}

boot();
