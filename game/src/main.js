// Entry point for Ashen Duel: canvas loop, fixed-timestep match updates, mode toggle, and shot hook.

import { FIXED_DT, STAGE_HEIGHT, STAGE_WIDTH } from './config.js';
import { InputManager } from './input.js';
import { SoundEngine } from './audio.js';
import { createMatch, resetRound, stepMatch } from './match.js';
import { renderMatch } from './render.js';
import { applyShotScene } from './shots.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = STAGE_WIDTH;
canvas.height = STAGE_HEIGHT;

const sound = new SoundEngine();
const input = new InputManager();
input.attach(window);

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const initialMode = params.get('mode') === 'cpu' ? 'cpu' : 'versus';

const match = createMatch(sound, initialMode);

window.addEventListener('pointerdown', () => {
  sound.unlock();
  canvas.focus();
});
window.addEventListener('keydown', () => {
  sound.unlock();
});

if (shotName && applyShotScene(match, shotName)) {
  renderMatch(ctx, match);
} else {
  resetRound(match, true);
  let lastTime = performance.now();
  let accumulator = 0;

  function tick(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    accumulator += dt;

    const events = input.drainGlobalEvents();
    for (const ev of events) {
      if (ev === 'toggleMute') {
        sound.toggleMute();
      } else if (ev === 'toggleMode') {
        match.mode = match.mode === 'versus' ? 'cpu' : 'versus';
        resetRound(match, true);
      } else if (ev === 'rematch' || (ev === 'confirm' && match.phase === 'matchOver')) {
        resetRound(match, true);
      }
    }

    while (accumulator >= FIXED_DT) {
      stepMatch(match, input);
      input.tick();
      accumulator -= FIXED_DT;
    }

    renderMatch(ctx, match);
    requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}
