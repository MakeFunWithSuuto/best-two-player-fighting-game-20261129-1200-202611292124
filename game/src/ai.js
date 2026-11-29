// Optional CPU opponent controller for 1P practice mode with spacing, blocking, and punish logic.

export function createCpuBrain() {
  return {
    cooldown: 0,
    intent: 'neutral',
    intentTimer: 0,
  };
}

export function computeCpuInput(brain, self, opponent, match) {
  const held = {
    left: false,
    right: false,
    up: false,
    down: false,
    light: false,
    heavy: false,
    special: false,
    throwBtn: false,
  };
  const buffer = {
    up: 0,
    light: 0,
    heavy: 0,
    special: 0,
    throwBtn: 0,
    dashLeft: 0,
    dashRight: 0,
  };

  if (match.phase !== 'fight') return { held, buffer };

  const dx = opponent.x - self.x;
  const dist = Math.abs(dx);
  const towardLeft = dx < 0;

  if (brain.cooldown > 0) brain.cooldown -= 1;
  if (brain.intentTimer > 0) brain.intentTimer -= 1;

  // Defensive reaction: block incoming attacks or projectiles
  const incomingProjectile = match.projectiles.some(
    (p) => p.ownerSlot !== self.slot && Math.abs(p.x - self.x) < 220,
  );
  if ((opponent.state === 'attack' && dist < 210) || incomingProjectile) {
    if (towardLeft) held.right = true;
    else held.left = true;
    if (opponent.moveId === 'crouchLight') held.down = true;
    return { held, buffer };
  }

  // Choose neutral spacing or offense
  if (brain.intentTimer <= 0) {
    const roll = ((match.frame * 17 + Math.floor(dist)) % 100);
    if (dist > 260) {
      brain.intent = roll < 32 && self.meter >= 35 ? 'special' : 'approach';
    } else if (dist > 155) {
      brain.intent = roll < 45 ? 'heavy' : roll < 75 ? 'approach' : 'retreat';
    } else {
      brain.intent = roll < 50 ? 'light' : roll < 74 ? 'heavy' : roll < 88 ? 'throw' : 'retreat';
    }
    brain.intentTimer = 14 + (roll % 16);
  }

  if (brain.intent === 'approach') {
    if (towardLeft) held.left = true;
    else held.right = true;
  } else if (brain.intent === 'retreat') {
    if (towardLeft) held.right = true;
    else held.left = true;
  } else if (brain.cooldown <= 0) {
    if (brain.intent === 'light') {
      buffer.light = 1;
      brain.cooldown = 16;
    } else if (brain.intent === 'heavy') {
      buffer.heavy = 1;
      brain.cooldown = 26;
    } else if (brain.intent === 'special' && self.meter >= 35) {
      buffer.special = 1;
      brain.cooldown = 34;
    } else if (brain.intent === 'throw' && dist < 96) {
      buffer.throwBtn = 1;
      brain.cooldown = 28;
    }
    brain.intent = 'neutral';
  }

  return { held, buffer };
}
