// Hitbox/hurtbox collision, guard/parry resolution, counter-hits, combo scaling, and projectiles.

import { FLOOR_Y, HITSTOP_FRAMES, METER_MAX, STAGE_LEFT, STAGE_RIGHT } from './config.js';
import { getMove } from './moves.js';
import {
  spawnBlockShield,
  spawnCallout,
  spawnHitSparks,
  triggerScreenFlash,
  triggerShake,
} from './effects.js';

export function getHurtbox(fighter) {
  const h = fighter.state === 'crouch' ? fighter.def.crouchHeight : fighter.def.height;
  const w = fighter.def.width;
  return {
    x: fighter.x - w / 2,
    y: FLOOR_Y + fighter.y - h,
    w,
    h,
  };
}

export function getActiveHitbox(fighter) {
  if (fighter.state !== 'attack' || !fighter.moveId) return null;
  const move = getMove(fighter, fighter.moveId);
  if (!move || move.kind === 'projectile') return null;
  const f = fighter.stateFrame;
  if (f < move.startup || f >= move.startup + move.active) return null;

  const x = fighter.facing === 1
    ? fighter.x + 12
    : fighter.x - 12 - move.reach;
  return {
    x,
    y: FLOOR_Y + fighter.y + move.boxY,
    w: move.reach,
    h: move.boxH,
    move,
  };
}

export function boxesOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function isHoldingBack(defender, inputState) {
  if (!inputState) return false;
  return defender.facing === 1 ? inputState.held.left : inputState.held.right;
}

export function canDefenderBlock(defender, move, inputState) {
  if (move.kind === 'throw') return false;
  if (defender.y < 0) return false;
  if (
    defender.state === 'attack' ||
    defender.state === 'hitstun' ||
    defender.state === 'knockdown' ||
    defender.state === 'dash'
  ) {
    return false;
  }
  if (!isHoldingBack(defender, inputState)) return false;

  const isCrouching = inputState.held.down;
  if (move.kind === 'low' && !isCrouching) return false;
  if (move.kind === 'overhead' && isCrouching) return false;
  return true;
}

export function resolveHit(match, attacker, defender, move, impactX, impactY, defenderInput) {
  const blocked = canDefenderBlock(defender, move, defenderInput);
  const fx = match.effects;

  if (blocked) {
    const isParry = defender.blockJustFrames > 0;
    defender.state = 'blockstun';
    defender.stateFrame = 0;
    defender.blockstun = isParry ? Math.max(4, move.blockstun - 5) : move.blockstun;
    defender.vx = -defender.facing * move.pushback * (isParry ? 0.55 : 0.85);

    if (!isParry) {
      defender.health = Math.max(1, defender.health - move.chip);
      defender.guard = Math.max(0, defender.guard - (move.hitstop === 'heavy' ? 22 : 12));
    } else {
      defender.meter = Math.min(METER_MAX, defender.meter + 18);
    }

    attacker.meter = Math.min(METER_MAX, attacker.meter + Math.floor((move.meterGain || 0) * 0.5));
    match.hitstop = isParry ? HITSTOP_FRAMES.parry : HITSTOP_FRAMES.block;

    spawnBlockShield(fx, impactX, impactY, defender.facing, isParry);
    spawnHitSparks(fx, impactX, impactY, isParry ? '#ffe066' : '#7dd3fc', isParry ? 18 : 10, 320);
    spawnCallout(fx, defender.x, FLOOR_Y + defender.y - 178, isParry ? 'PARRY!' : 'BLOCKED', isParry ? '#ffe066' : '#8be9fd', isParry ? 1.15 : 0.9);
    triggerShake(fx, isParry ? 7 : 4);
    match.sound.playBlock(isParry);
    return;
  }

  // Armor absorption check
  if (defender.armorFrames > 0 && move.kind !== 'throw') {
    const armorDamage = Math.round(move.damage * 0.55);
    defender.health = Math.max(1, defender.health - armorDamage);
    defender.flashFrames = 6;
    defender.flashColor = '#7bf0ff';
    match.hitstop = HITSTOP_FRAMES.light;
    spawnHitSparks(fx, impactX, impactY, '#7bf0ff', 14, 340);
    spawnCallout(fx, defender.x, FLOOR_Y + defender.y - 175, 'ARMOR!', '#7bf0ff', 1.0);
    match.sound.playHit('light');
    return;
  }

  const isCounter = defender.state === 'attack';
  const comboScale = Math.max(0.55, 1 - attacker.comboCount * 0.1);
  const finalDamage = Math.round(move.damage * comboScale * (isCounter ? 1.2 : 1));

  defender.health = Math.max(0, defender.health - finalDamage);
  defender.flashFrames = 7;
  defender.flashColor = '#ffffff';
  attacker.comboCount += 1;
  attacker.comboTimer = 46;
  attacker.meter = Math.min(METER_MAX, attacker.meter + (move.meterGain || 0));
  defender.meter = Math.min(METER_MAX, defender.meter + 8);

  const isKO = defender.health <= 0;
  if (isKO) {
    defender.state = 'knockdown';
    defender.stateFrame = 0;
    defender.vx = -defender.facing * 420;
    defender.vy = -420;
    match.hitstop = HITSTOP_FRAMES.ko;
    triggerShake(fx, 18);
    triggerScreenFlash(fx, '#fff4d6', 0.45);
    spawnHitSparks(fx, impactX, impactY, attacker.def.palette.spark, 32, 560);
    spawnCallout(fx, impactX, impactY - 40, 'K.O.!', '#ffda6a', 1.5);
    match.sound.playKO();
  } else {
    defender.state = move.knockbackY <= -300 ? 'knockdown' : 'hitstun';
    defender.stateFrame = 0;
    defender.hitstun = move.hitstun + (isCounter ? 5 : 0);
    defender.vx = -defender.facing * move.pushback;
    if (move.knockbackY < 0) {
      defender.vy = move.knockbackY;
    }
    match.hitstop = HITSTOP_FRAMES[move.hitstop] || HITSTOP_FRAMES.light;
    triggerShake(fx, move.hitstop === 'light' ? 6 : 12);
    if (isCounter) {
      triggerScreenFlash(fx, '#ffe082', 0.22);
      spawnCallout(fx, defender.x + defender.facing * -28, FLOOR_Y + defender.y - 186, 'COUNTER!', '#ff9f43', 1.15);
    }
    if (attacker.comboCount >= 2) {
      spawnCallout(
        fx,
        attacker.x - attacker.facing * 56,
        FLOOR_Y + attacker.y - 216,
        `${attacker.comboCount} HIT COMBO!`,
        attacker.def.palette.accent,
        1.1,
      );
    }
    spawnHitSparks(fx, impactX, impactY, attacker.def.palette.spark, move.hitstop === 'light' ? 14 : 24, 460);
    match.sound.playHit(move.hitstop);
  }
}

export function spawnProjectile(match, owner, move) {
  match.projectiles.push({
    ownerSlot: owner.slot,
    x: owner.x + owner.facing * 68,
    y: FLOOR_Y + owner.y - 96,
    vx: owner.facing * (move.projectileSpeed || 740),
    facing: owner.facing,
    radius: 30,
    color: owner.def.palette.accent,
    coreColor: '#fff7d6',
    move,
    life: 1.4,
  });
}

export function updateProjectiles(match, dt, inputs) {
  for (let i = match.projectiles.length - 1; i >= 0; i -= 1) {
    const p = match.projectiles[i];
    p.x += p.vx * dt;
    p.life -= dt;
    if (p.life <= 0 || p.x < STAGE_LEFT - 120 || p.x > STAGE_RIGHT + 120) {
      match.projectiles.splice(i, 1);
      continue;
    }
    const target = match.fighters[1 - p.ownerSlot];
    const owner = match.fighters[p.ownerSlot];
    const pBox = { x: p.x - p.radius, y: p.y - p.radius, w: p.radius * 2, h: p.radius * 2 };
    if (boxesOverlap(pBox, getHurtbox(target))) {
      resolveHit(match, owner, target, p.move, p.x, p.y, inputs[target.slot]);
      match.projectiles.splice(i, 1);
    }
  }
}
