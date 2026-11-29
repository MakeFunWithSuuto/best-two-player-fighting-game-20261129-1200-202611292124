// Visual combat feedback: hit sparks, slash arcs, block/parry shields, dust, screen shake, callouts.

export function createEffectsState() {
  return {
    sparks: [],
    slashes: [],
    shields: [],
    dust: [],
    callouts: [],
    shakeMag: 0,
    shakeX: 0,
    shakeY: 0,
    flashAlpha: 0,
    flashColor: '#ffffff',
  };
}

export function spawnHitSparks(fx, x, y, color, count = 16, speed = 420) {
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + ((i % 3) - 1) * 0.18;
    const mag = speed * (0.45 + ((i * 37) % 100) / 110);
    fx.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag - 40,
      life: 0.24 + ((i * 19) % 10) * 0.018,
      maxLife: 0.42,
      size: 4 + (i % 4) * 2,
      color: i % 3 === 0 ? '#ffffff' : color,
    });
  }
}

export function spawnSlashArc(fx, x, y, facing, radius, color, thickness = 18) {
  fx.slashes.push({
    x,
    y,
    facing,
    radius,
    color,
    thickness,
    life: 0.16,
    maxLife: 0.16,
  });
}

export function spawnBlockShield(fx, x, y, facing, parry = false) {
  fx.shields.push({
    x,
    y,
    facing,
    parry,
    life: parry ? 0.28 : 0.18,
    maxLife: parry ? 0.28 : 0.18,
  });
}

export function spawnDust(fx, x, y, dir, count = 6) {
  for (let i = 0; i < count; i += 1) {
    fx.dust.push({
      x: x + (i - count / 2) * 8,
      y: y - 4,
      vx: -dir * (45 + i * 24),
      vy: -(25 + (i % 3) * 28),
      radius: 7 + (i % 4) * 3,
      life: 0.28 + (i % 3) * 0.06,
      maxLife: 0.4,
    });
  }
}

export function spawnCallout(fx, x, y, text, color = '#ffe082', scale = 1) {
  fx.callouts.push({
    x,
    y,
    text,
    color,
    scale,
    life: 0.85,
    maxLife: 0.85,
  });
}

export function triggerShake(fx, magnitude) {
  fx.shakeMag = Math.max(fx.shakeMag, magnitude);
}

export function triggerScreenFlash(fx, color = '#ffffff', alpha = 0.28) {
  fx.flashColor = color;
  fx.flashAlpha = Math.max(fx.flashAlpha, alpha);
}

export function updateEffects(fx, dt) {
  if (fx.shakeMag > 0.2) {
    fx.shakeX = (Math.sin(performance.now() * 0.09) * fx.shakeMag);
    fx.shakeY = (Math.cos(performance.now() * 0.13) * fx.shakeMag * 0.7);
    fx.shakeMag *= Math.pow(0.06, dt);
  } else {
    fx.shakeMag = 0;
    fx.shakeX = 0;
    fx.shakeY = 0;
  }

  if (fx.flashAlpha > 0.01) {
    fx.flashAlpha = Math.max(0, fx.flashAlpha - dt * 1.9);
  }

  for (let i = fx.sparks.length - 1; i >= 0; i -= 1) {
    const s = fx.sparks[i];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= Math.pow(0.08, dt);
    s.vy += 680 * dt;
    s.life -= dt;
    if (s.life <= 0) fx.sparks.splice(i, 1);
  }

  for (let i = fx.slashes.length - 1; i >= 0; i -= 1) {
    fx.slashes[i].life -= dt;
    if (fx.slashes[i].life <= 0) fx.slashes.splice(i, 1);
  }

  for (let i = fx.shields.length - 1; i >= 0; i -= 1) {
    fx.shields[i].life -= dt;
    if (fx.shields[i].life <= 0) fx.shields.splice(i, 1);
  }

  for (let i = fx.dust.length - 1; i >= 0; i -= 1) {
    const d = fx.dust[i];
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.radius += 18 * dt;
    d.life -= dt;
    if (d.life <= 0) fx.dust.splice(i, 1);
  }

  for (let i = fx.callouts.length - 1; i >= 0; i -= 1) {
    const c = fx.callouts[i];
    c.y -= 34 * dt;
    c.life -= dt;
    if (c.life <= 0) fx.callouts.splice(i, 1);
  }
}
