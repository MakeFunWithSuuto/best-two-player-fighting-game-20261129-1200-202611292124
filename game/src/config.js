// Core simulation constants, stage geometry, and 2-player control bindings for Ashen Duel.

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 720;
export const FLOOR_Y = 602;
export const STAGE_LEFT = 84;
export const STAGE_RIGHT = STAGE_WIDTH - 84;

export const FIXED_DT = 1 / 60;
export const GRAVITY = 2480;
export const MAX_ROUNDS_TO_WIN = 2;
export const ROUND_TIME_SECONDS = 99;

export const INPUT_BUFFER_FRAMES = 7;
export const PARRY_WINDOW_FRAMES = 7;
export const DASH_TAP_WINDOW_FRAMES = 14;
export const PUSHBOX_MIN_GAP = 72;

export const METER_MAX = 100;
export const SPECIAL_METER_COST = 35;
export const GUARD_MAX = 100;

export const HITSTOP_FRAMES = {
  light: 5,
  heavy: 10,
  special: 12,
  block: 5,
  parry: 9,
  ko: 24,
};

export const KEY_BINDINGS = {
  p1: {
    left: 'KeyA',
    right: 'KeyD',
    up: 'KeyW',
    down: 'KeyS',
    light: 'KeyF',
    heavy: 'KeyG',
    special: 'KeyH',
    throwBtn: 'KeyR',
  },
  p2: {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
    light: 'KeyJ',
    heavy: 'KeyK',
    special: 'KeyL',
    throwBtn: 'KeyU',
  },
};

export const MODE_LABELS = {
  versus: '2P VERSUS',
  cpu: '1P VS CPU',
};
