// Fixed-timestep fighting game match controller: round flow, movement, attacks, cancels, and win state.

import {
  FIXED_DT,
  FLOOR_Y,
  GRAVITY,
  GUARD_MAX,
  MAX_ROUNDS_TO_WIN,
  PARRY_WINDOW_FRAMES,
  PUSHBOX_MIN_GAP,
  ROUND_TIME_SECONDS,
  SPECIAL_METER_COST,
  STAGE_LEFT,
  STAGE_RIGHT,
} from './config.js';
import { createFighterState } from './fighters.js';
import { getMove, getMoveTotalFrames } from './moves.js';
import {
  boxesOverlap,
  getActiveHitbox,
  getHurtbox,
  isHoldingBack,
  resolveHit,
  spawnProjectile,
  updateProjectiles,
} from './combat.js';
import { createEffectsState, spawnDust, spawnSlashArc, updateEffects } from './effects.js';
import { createStageState, updateStage } from './stage.js';
import { computeCpuInput, createCpuBrain } from './ai.js';

export function createMatch(sound, mode = 'versus') {
  const match = {
    mode, // 'versus' | 'cpu'
    sound,
    frame: 0,
    phase: 'fight', // 'intro' | 'fight' | 'ko' | 'roundOver' | 'matchOver'
    phaseTimer: 0,
    roundNumber: 1,
    wins: [0, 0],
    roundWinner: null,
    matchWinner: null,
    timerSeconds: ROUND_TIME_SECONDS,
    hitstop: 0,
    fighters: [
      createFighterState('kaelen', 0, 390, 1),
      createFighterState('vesper', 1, 890, -1),
    ],
    projectiles: [],
    effects: createEffectsState(),
    stage: createStageState(),
    cpuBrain: createCpuBrain(),
    bannerText: '',
    bannerSubtext: '',
  };
  return match;
}

export function resetRound(match, fullMatch = false) {
  if (fullMatch) {
    match.roundNumber = 1;
    match.wins = [0, 0];
    match.matchWinner = null;
  }
  match.roundWinner = null;
  match.timerSeconds = ROUND_TIME_SECONDS;
  match.hitstop = 0;
  match.projectiles.length = 0;
  match.effects = createEffectsState();
  match.fighters = [
    createFighterState('kaelen', 0, 390, 1),
    createFighterState('vesper', 1, 890, -1),
  ];
  match.phase = 'intro';
  match.phaseTimer = 75;
  match.bannerText = `ROUND ${match.roundNumber}`;
  match.bannerSubtext = 'READY TO DUEL';
  match.sound.playRoundBell();
}

function startMove(match, fighter, moveId) {
  const move = getMove(fighter, moveId);
  if (!move) return false;
  if (move.meterCost && fighter.meter < move.meterCost) return false;

  if (move.meterCost) fighter.meter -= move.meterCost;
  fighter.state = 'attack';
  fighter.stateFrame = 0;
  fighter.moveId = moveId;
  fighter.moveHitConnected = false;
  fighter.armorFrames = move.armor || 0;
  if (move.lunge) {
    fighter.vx = fighter.facing * move.lunge;
  }
  match.sound.playSwing(move.hitstop !== 'light');
  return true;
}

function chooseAttackInput(fighter, input, consume) {
  if (fighter.y < 0) {
    if (consume('light') || consume('heavy')) return 'airAttack';
    return null;
  }
  if (consume('special') && fighter.meter >= SPECIAL_METER_COST) return 'special';
  if (consume('throwBtn')) return 'throwMove';
  if (consume('heavy')) return 'heavy';
  if (consume('light')) return input.held.down ? 'crouchLight' : 'light';
  return null;
}

function updateFighter(match, fighter, opponent, input, consume) {
  fighter.animTime += FIXED_DT;
  fighter.capePhase += FIXED_DT * (fighter.state === 'walk' || fighter.state === 'dash' ? 11 : 4.2);

  if (fighter.flashFrames > 0) fighter.flashFrames -= 1;
  if (fighter.armorFrames > 0) fighter.armorFrames -= 1;
  if (fighter.invulnFrames > 0) fighter.invulnFrames -= 1;
  if (fighter.comboTimer > 0) {
    fighter.comboTimer -= 1;
    if (fighter.comboTimer === 0) fighter.comboCount = 0;
  }

  // Smooth trailing health bar catch-up
  if (fighter.trailHealth > fighter.health) {
    fighter.trailHealth = Math.max(fighter.health, fighter.trailHealth - 220 * FIXED_DT);
  }
  if (fighter.guard < GUARD_MAX && fighter.state !== 'blockstun') {
    fighter.guard = Math.min(GUARD_MAX, fighter.guard + 8 * FIXED_DT);
  }

  // Track Just Guard / Parry window when starting to hold back
  const holdingBack = isHoldingBack(fighter, input);
  if (holdingBack && fighter.state !== 'blockstun' && fighter.state !== 'hitstun') {
    if (fighter.blockJustFrames === 0 && fighter.stateFrame <= 1) {
      fighter.blockJustFrames = PARRY_WINDOW_FRAMES;
    } else if (fighter.blockJustFrames > 0) {
      fighter.blockJustFrames -= 1;
    }
  } else {
    fighter.blockJustFrames = 0;
  }

  // Auto-face opponent when neutral on ground
  if (
    fighter.y === 0 &&
    (fighter.state === 'idle' || fighter.state === 'walk' || fighter.state === 'crouch')
  ) {
    fighter.facing = opponent.x >= fighter.x ? 1 : -1;
  }

  fighter.stateFrame += 1;

  if (fighter.state === 'victory') {
    fighter.vx *= 0.82;
  } else if (fighter.state === 'hitstun') {
    fighter.vx *= 0.86;
    fighter.hitstun -= 1;
    if (fighter.hitstun <= 0 && fighter.y === 0) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
  } else if (fighter.state === 'blockstun') {
    fighter.vx *= 0.84;
    fighter.blockstun -= 1;
    if (fighter.blockstun <= 0) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
  } else if (fighter.state === 'knockdown') {
    fighter.vx *= 0.9;
    if (fighter.y === 0 && fighter.stateFrame > 36 && fighter.health > 0) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
      fighter.invulnFrames = 14;
    }
  } else if (fighter.state === 'dash') {
    fighter.vx *= 0.91;
    if (fighter.stateFrame > 11) {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
  } else if (fighter.state === 'attack') {
    const move = getMove(fighter, fighter.moveId);
    fighter.vx *= fighter.y === 0 ? 0.84 : 0.98;

    // Spawn slash arc or projectile on first active frame
    if (move && fighter.stateFrame === move.startup) {
      if (move.kind === 'projectile') {
        spawnProjectile(match, fighter, move);
      } else {
        spawnSlashArc(
          match.effects,
          fighter.x + fighter.facing * 42,
          FLOOR_Y + fighter.y + move.boxY + move.boxH * 0.5,
          fighter.facing,
          move.reach * 0.78,
          move.arcColor,
          move.hitstop === 'light' ? 12 : 20,
        );
      }
    }

    // Cancel window on hit into stronger move
    if (move && fighter.moveHitConnected && move.cancelTo.length > 0 && match.phase === 'fight') {
      const nextMove = chooseAttackInput(fighter, input, consume);
      if (nextMove && move.cancelTo.includes(nextMove)) {
        startMove(match, fighter, nextMove);
      }
    }

    if (!move || fighter.stateFrame >= getMoveTotalFrames(move)) {
      fighter.state = fighter.y < 0 ? 'jump' : 'idle';
      fighter.stateFrame = 0;
      fighter.moveId = null;
      fighter.moveHitConnected = false;
    }
  } else if (match.phase === 'fight') {
    // Neutral ground or air control
    const reqMove = chooseAttackInput(fighter, input, consume);
    if (reqMove) {
      startMove(match, fighter, reqMove);
    } else if (fighter.y === 0) {
      if (consume('dashLeft') || consume('dashRight')) {
        const dir = input.held.left ? -1 : 1;
        fighter.state = 'dash';
        fighter.stateFrame = 0;
        fighter.vx = dir * fighter.def.dashSpeed;
        spawnDust(match.effects, fighter.x, FLOOR_Y, dir, 7);
      } else if (consume('up') || input.held.up) {
        fighter.state = 'jump';
        fighter.stateFrame = 0;
        fighter.vy = fighter.def.jumpVelocity;
        fighter.vx = input.held.left ? -fighter.def.walkSpeed : input.held.right ? fighter.def.walkSpeed : 0;
        spawnDust(match.effects, fighter.x, FLOOR_Y, 0, 6);
      } else if (input.held.down) {
        fighter.state = 'crouch';
        fighter.vx = 0;
      } else if (input.held.left || input.held.right) {
        const dir = input.held.left ? -1 : 1;
        const movingForward = dir === fighter.facing;
        fighter.state = 'walk';
        fighter.vx = dir * (movingForward ? fighter.def.walkSpeed : fighter.def.backSpeed);
      } else {
        fighter.state = 'idle';
        fighter.vx = 0;
      }
    }
  } else {
    fighter.vx *= 0.8;
  }

  // Physics integration
  fighter.x += fighter.vx * FIXED_DT;
  fighter.y += fighter.vy * FIXED_DT;
  if (fighter.y < 0) {
    fighter.vy += GRAVITY * FIXED_DT;
  }
  if (fighter.y >= 0) {
    if (fighter.vy > 180) {
      spawnDust(match.effects, fighter.x, FLOOR_Y, 0, 5);
    }
    fighter.y = 0;
    fighter.vy = 0;
    if (fighter.state === 'jump') {
      fighter.state = 'idle';
      fighter.stateFrame = 0;
    }
  }

  // Clamp inside stage bounds
  fighter.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, fighter.x));
}

function separateFighters(a, b) {
  if (Math.abs(a.y - b.y) > 90) return;
  const dx = b.x - a.x;
  const dist = Math.abs(dx);
  if (dist < PUSHBOX_MIN_GAP) {
    const push = (PUSHBOX_MIN_GAP - dist) * 0.5;
    const dir = dx >= 0 ? 1 : -1;
    a.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, a.x - dir * push));
    b.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, b.x + dir * push));
  }
}

function finishRound(match, winnerSlot, reason = 'K.O.!') {
  match.roundWinner = winnerSlot;
  match.wins[winnerSlot] += 1;
  const winner = match.fighters[winnerSlot];
  winner.state = 'victory';
  winner.stateFrame = 0;

  if (match.wins[winnerSlot] >= MAX_ROUNDS_TO_WIN) {
    match.phase = 'matchOver';
    match.phaseTimer = 240;
    match.matchWinner = winnerSlot;
    match.bannerText = `${winner.def.name} WINS!`;
    match.bannerSubtext = `${winner.def.title} — PRESS ENTER FOR REMATCH`;
  } else {
    match.phase = 'roundOver';
    match.phaseTimer = 140;
    match.bannerText = reason;
    match.bannerSubtext = `${winner.def.name} TAKES ROUND ${match.roundNumber}`;
  }
}

export function stepMatch(match, inputManager) {
  match.frame += 1;
  updateStage(match.stage, FIXED_DT);
  updateEffects(match.effects, FIXED_DT);

  if (match.hitstop > 0) {
    match.hitstop -= 1;
    return;
  }

  const p1Input = inputManager.getPlayerState(0);
  const p2Input =
    match.mode === 'cpu'
      ? computeCpuInput(match.cpuBrain, match.fighters[1], match.fighters[0], match)
      : inputManager.getPlayerState(1);

  const inputs = [p1Input, p2Input];

  const consumeP1 = (action) => inputManager.consumeBuffer(0, action);
  const consumeP2 = (action) => {
    if (match.mode === 'cpu') {
      if (p2Input.buffer[action] > 0) {
        p2Input.buffer[action] = 0;
        return true;
      }
      return false;
    }
    return inputManager.consumeBuffer(1, action);
  };

  updateFighter(match, match.fighters[0], match.fighters[1], p1Input, consumeP1);
  updateFighter(match, match.fighters[1], match.fighters[0], p2Input, consumeP2);
  separateFighters(match.fighters[0], match.fighters[1]);

  if (match.phase === 'intro') {
    match.phaseTimer -= 1;
    if (match.phaseTimer <= 24) {
      match.bannerText = 'FIGHT!';
      match.bannerSubtext = '';
    }
    if (match.phaseTimer <= 0) {
      match.phase = 'fight';
      match.bannerText = '';
      match.bannerSubtext = '';
    }
  } else if (match.phase === 'fight') {
    // Check melee hits
    for (let i = 0; i < 2; i += 1) {
      const attacker = match.fighters[i];
      const defender = match.fighters[1 - i];
      if (attacker.moveHitConnected || defender.invulnFrames > 0) continue;
      const hitBox = getActiveHitbox(attacker);
      if (hitBox && boxesOverlap(hitBox, getHurtbox(defender))) {
        attacker.moveHitConnected = true;
        const impactX = (hitBox.x + hitBox.w * 0.5 + defender.x) * 0.5;
        const impactY = hitBox.y + hitBox.h * 0.5;
        resolveHit(match, attacker, defender, hitBox.move, impactX, impactY, inputs[1 - i]);
      }
    }

    updateProjectiles(match, FIXED_DT, inputs);

    // Round timer & K.O. check
    match.timerSeconds = Math.max(0, match.timerSeconds - FIXED_DT);
    const p1Dead = match.fighters[0].health <= 0;
    const p2Dead = match.fighters[1].health <= 0;
    if (p1Dead || p2Dead) {
      const winnerSlot = p1Dead && !p2Dead ? 1 : 0;
      finishRound(match, winnerSlot, 'K.O.!');
    } else if (match.timerSeconds <= 0) {
      const p1Ratio = match.fighters[0].health / match.fighters[0].def.maxHealth;
      const p2Ratio = match.fighters[1].health / match.fighters[1].def.maxHealth;
      finishRound(match, p1Ratio >= p2Ratio ? 0 : 1, 'TIME OVER');
    }
  } else if (match.phase === 'roundOver') {
    match.phaseTimer -= 1;
    if (match.phaseTimer <= 0) {
      match.roundNumber += 1;
      resetRound(match, false);
    }
  }
}
