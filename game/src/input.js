// Two-player keyboard input manager with per-button input buffering and double-tap dash detection.

import { DASH_TAP_WINDOW_FRAMES, INPUT_BUFFER_FRAMES, KEY_BINDINGS } from './config.js';

function createPlayerBuffer() {
  return {
    held: {
      left: false,
      right: false,
      up: false,
      down: false,
      light: false,
      heavy: false,
      special: false,
      throwBtn: false,
    },
    buffer: {
      up: 0,
      light: 0,
      heavy: 0,
      special: 0,
      throwBtn: 0,
      dashLeft: 0,
      dashRight: 0,
    },
    lastTapLeft: -999,
    lastTapRight: -999,
  };
}

export class InputManager {
  constructor() {
    this.frame = 0;
    this.players = [createPlayerBuffer(), createPlayerBuffer()];
    this.globalEvents = [];
    this._onKeyDown = (e) => this.handleKeyDown(e);
    this._onKeyUp = (e) => this.handleKeyUp(e);
  }

  attach(target = window) {
    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
  }

  detach(target = window) {
    target.removeEventListener('keydown', this._onKeyDown);
    target.removeEventListener('keyup', this._onKeyUp);
  }

  handleKeyDown(event) {
    const code = event.code;
    if (
      code.startsWith('Arrow') ||
      code === 'Space' ||
      code === 'Tab'
    ) {
      event.preventDefault();
    }
    if (event.repeat) return;

    if (code === 'Enter' || code === 'Space') {
      this.globalEvents.push('confirm');
    } else if (code === 'KeyM') {
      this.globalEvents.push('toggleMute');
    } else if (code === 'Tab') {
      this.globalEvents.push('toggleMode');
    } else if (code === 'Escape' || code === 'Backspace') {
      this.globalEvents.push('rematch');
    }

    this.applyBinding(0, KEY_BINDINGS.p1, code, true);
    this.applyBinding(1, KEY_BINDINGS.p2, code, true);
  }

  handleKeyUp(event) {
    const code = event.code;
    this.applyBinding(0, KEY_BINDINGS.p1, code, false);
    this.applyBinding(1, KEY_BINDINGS.p2, code, false);
  }

  applyBinding(slot, map, code, isDown) {
    const p = this.players[slot];
    for (const [action, boundCode] of Object.entries(map)) {
      if (boundCode !== code) continue;
      const wasDown = p.held[action];
      p.held[action] = isDown;
      if (isDown && !wasDown) {
        if (action in p.buffer) {
          p.buffer[action] = INPUT_BUFFER_FRAMES;
        }
        if (action === 'left') {
          if (this.frame - p.lastTapLeft <= DASH_TAP_WINDOW_FRAMES) {
            p.buffer.dashLeft = INPUT_BUFFER_FRAMES;
            p.lastTapLeft = -999;
          } else {
            p.lastTapLeft = this.frame;
          }
        }
        if (action === 'right') {
          if (this.frame - p.lastTapRight <= DASH_TAP_WINDOW_FRAMES) {
            p.buffer.dashRight = INPUT_BUFFER_FRAMES;
            p.lastTapRight = -999;
          } else {
            p.lastTapRight = this.frame;
          }
        }
      }
    }
  }

  tick() {
    this.frame += 1;
    for (const p of this.players) {
      for (const key of Object.keys(p.buffer)) {
        if (p.buffer[key] > 0) p.buffer[key] -= 1;
      }
    }
  }

  consumeBuffer(slot, action) {
    const p = this.players[slot];
    if (p.buffer[action] > 0) {
      p.buffer[action] = 0;
      return true;
    }
    return false;
  }

  drainGlobalEvents() {
    const out = this.globalEvents.slice();
    this.globalEvents.length = 0;
    return out;
  }

  getPlayerState(slot) {
    return this.players[slot];
  }
}
