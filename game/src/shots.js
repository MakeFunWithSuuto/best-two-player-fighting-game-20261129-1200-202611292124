// Deterministic screenshot scene setups (?shot=clash|block|special|ko) for real in-browser captures.

import { FLOOR_Y } from './config.js';
import {
  spawnBlockShield,
  spawnCallout,
  spawnDust,
  spawnHitSparks,
  spawnSlashArc,
} from './effects.js';

export function applyShotScene(match, shotName) {
  const [p1, p2] = match.fighters;
  match.phase = 'fight';
  match.bannerText = '';
  match.bannerSubtext = '';
  match.projectiles.length = 0;

  if (shotName === 'clash') {
    // Cover shot: Kaelen landing a Counter-Hit Heavy Glaive Cleave mid-round
    match.roundNumber = 1;
    match.timerSeconds = 74;
    match.wins = [0, 0];
    p1.x = 535;
    p1.facing = 1;
    p1.health = 890;
    p1.trailHealth = 940;
    p1.meter = 68;
    p1.state = 'attack';
    p1.moveId = 'heavy';
    p1.stateFrame = 14;
    p1.comboCount = 3;

    p2.x = 695;
    p2.facing = -1;
    p2.health = 580;
    p2.trailHealth = 720;
    p2.meter = 52;
    p2.state = 'hitstun';
    p2.hitstun = 18;
    p2.flashFrames = 4;

    spawnSlashArc(match.effects, 590, FLOOR_Y - 94, 1, 148, '#7bf0ff', 22);
    spawnHitSparks(match.effects, 668, FLOOR_Y - 104, '#b4f8ff', 26, 480);
    spawnDust(match.effects, 515, FLOOR_Y, 1, 7);
    spawnCallout(match.effects, 755, FLOOR_Y - 190, 'COUNTER!', '#ff9f43', 1.2);
    spawnCallout(match.effects, 415, FLOOR_Y - 215, '3 HIT COMBO!', '#7bf0ff', 1.15);
    return true;
  }

  if (shotName === 'block') {
    // Readable Guard / Parry exchange: Vesper's Flame Arc parried by Kaelen
    match.roundNumber = 2;
    match.timerSeconds = 61;
    match.wins = [1, 0];
    p1.x = 555;
    p1.facing = 1;
    p1.health = 740;
    p1.trailHealth = 740;
    p1.meter = 82;
    p1.state = 'blockstun';
    p1.blockstun = 8;

    p2.x = 710;
    p2.facing = -1;
    p2.health = 660;
    p2.trailHealth = 660;
    p2.meter = 46;
    p2.state = 'attack';
    p2.moveId = 'heavy';
    p2.stateFrame = 12;

    spawnSlashArc(match.effects, 665, FLOOR_Y - 96, -1, 130, '#ff6a33', 20);
    spawnBlockShield(match.effects, 594, FLOOR_Y - 102, 1, true);
    spawnHitSparks(match.effects, 594, FLOOR_Y - 102, '#ffe066', 20, 360);
    spawnCallout(match.effects, 555, FLOOR_Y - 184, 'PARRY!', '#ffe066', 1.25);
    return true;
  }

  if (shotName === 'special') {
    // Distinct reach & zoning: Vesper's Ember Crescent projectile vs Kaelen's Iron Surge
    match.roundNumber = 3;
    match.timerSeconds = 52;
    match.wins = [1, 1];
    p1.x = 340;
    p1.facing = 1;
    p1.health = 620;
    p1.trailHealth = 680;
    p1.meter = 40;
    p1.state = 'attack';
    p1.moveId = 'special';
    p1.stateFrame = 13;

    p2.x = 910;
    p2.facing = -1;
    p2.health = 510;
    p2.trailHealth = 510;
    p2.meter = 20;
    p2.state = 'attack';
    p2.moveId = 'special';
    p2.stateFrame = 15;

    match.projectiles.push({
      ownerSlot: 1,
      x: 685,
      y: FLOOR_Y - 98,
      vx: -760,
      facing: -1,
      radius: 32,
      color: '#ffb347',
      coreColor: '#fff7d6',
      life: 1.0,
    });
    spawnSlashArc(match.effects, 405, FLOOR_Y - 96, 1, 165, '#5ce8ff', 22);
    spawnDust(match.effects, 315, FLOOR_Y, 1, 9);
    spawnCallout(match.effects, 360, FLOOR_Y - 180, 'IRON SURGE!', '#7bf0ff', 1.05);
    spawnCallout(match.effects, 865, FLOOR_Y - 180, 'EMBER CRESCENT!', '#ffb347', 1.05);
    return true;
  }

  if (shotName === 'ko') {
    // Decisive round finish with clear winner banner
    match.roundNumber = 3;
    match.timerSeconds = 38;
    match.wins = [2, 1];
    match.phase = 'matchOver';
    match.matchWinner = 0;
    match.bannerText = 'K.O.!';
    match.bannerSubtext = 'KAELEN WINS THE MATCH — PRESS ENTER FOR REMATCH';

    p1.x = 490;
    p1.facing = 1;
    p1.health = 430;
    p1.trailHealth = 430;
    p1.meter = 95;
    p1.state = 'victory';

    p2.x = 825;
    p2.facing = -1;
    p2.health = 0;
    p2.trailHealth = 140;
    p2.meter = 64;
    p2.state = 'knockdown';
    p2.y = 0;

    spawnHitSparks(match.effects, 790, FLOOR_Y - 40, '#ffe082', 26, 440);
    spawnDust(match.effects, 825, FLOOR_Y, -1, 9);
    return true;
  }

  return false;
}
