// Articulated fighter renderer, combat VFX layers, and high-contrast fighting game HUD.

import { FLOOR_Y, MAX_ROUNDS_TO_WIN, METER_MAX, MODE_LABELS, STAGE_HEIGHT, STAGE_WIDTH } from './config.js';
import { getMove } from './moves.js';
import { drawStage } from './stage.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawWeapon(ctx, fighter, handX, handY, swingAngle, move) {
  const pal = fighter.def.palette;
  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(swingAngle);

  if (fighter.def.weaponType === 'glaive') {
    // Long iron polearm with glowing cyan glaive blade
    ctx.strokeStyle = '#9aaec2';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-46, 0);
    ctx.lineTo(84, 0);
    ctx.stroke();

    // Glaive head
    ctx.fillStyle = pal.armor;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(74, -8);
    ctx.lineTo(136, -18);
    ctx.quadraticCurveTo(152, -2, 134, 14);
    ctx.lineTo(74, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing edge
    ctx.strokeStyle = move ? '#ffffff' : pal.accent;
    ctx.lineWidth = move ? 4 : 2.5;
    ctx.beginPath();
    ctx.moveTo(82, -10);
    ctx.lineTo(138, -14);
    ctx.stroke();
  } else {
    // Vesper's blazing curved ember saber
    ctx.fillStyle = '#2d1c22';
    ctx.fillRect(-14, -4, 18, 8);

    ctx.fillStyle = pal.accent;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(4, -7);
    ctx.quadraticCurveTo(64, -22, 108, -6);
    ctx.quadraticCurveTo(72, 10, 4, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner white-hot flame core
    ctx.strokeStyle = '#fff5cc';
    ctx.lineWidth = move ? 4.5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(10, -2);
    ctx.quadraticCurveTo(62, -12, 98, -5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFighter(ctx, fighter) {
  const pal = fighter.def.palette;
  const move = fighter.state === 'attack' ? getMove(fighter, fighter.moveId) : null;
  const isCrouch = fighter.state === 'crouch' || (move && move.id === 'crouchLight');
  const isDown = fighter.state === 'knockdown' && fighter.y === 0;
  const isBlock = fighter.state === 'blockstun';
  const isHit = fighter.state === 'hitstun';
  const isVictory = fighter.state === 'victory';

  const baseX = fighter.x;
  const baseY = FLOOR_Y + fighter.y;

  // Ground shadow
  const shadowScale = Math.max(0.45, 1 + fighter.y / 420);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(baseX, FLOOR_Y + 4, 46 * shadowScale, 11 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.scale(fighter.facing, 1);

  if (isDown) {
    ctx.translate(0, -18);
    ctx.rotate(-Math.PI * 0.46);
  }

  const breathe = Math.sin(fighter.animTime * 4.5) * 3;
  const walkCycle = fighter.state === 'walk' ? Math.sin(fighter.animTime * 15) : 0;
  const crouchDrop = isCrouch ? 38 : 0;
  const lean =
    isHit ? -0.26 :
    isBlock ? -0.12 :
    move ? (fighter.stateFrame < move.startup ? -0.14 : 0.22) :
    fighter.state === 'dash' ? 0.25 : 0.04;

  // Flowing cloak / crimson sash behind body
  const sway = Math.sin(fighter.capePhase) * 14;
  ctx.fillStyle = pal.cloak;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, -126 + crouchDrop + breathe);
  ctx.quadraticCurveTo(-56 - Math.abs(fighter.vx) * 0.04, -76 + crouchDrop + sway, -64 + sway * 0.5, -18 + crouchDrop * 0.4);
  ctx.lineTo(-22, -26 + crouchDrop * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Legs with armored greaves / agile boots
  const isHeavy = fighter.def.id === 'kaelen';
  const hipY = -74 + crouchDrop + breathe * 0.4;
  const stride = walkCycle * 22 + (move ? 16 : 0);
  const legOuter = isHeavy ? 21 : 15;
  const legInner = isHeavy ? 14 : 9.5;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = legOuter;
  ctx.lineCap = 'round';

  // Back leg
  ctx.beginPath();
  ctx.moveTo(isHeavy ? -11 : -7, hipY);
  ctx.lineTo(-22 - stride * 0.6, -36 + crouchDrop * 0.3);
  ctx.lineTo(-28 - stride, -6);
  ctx.stroke();
  ctx.strokeStyle = pal.primaryDark;
  ctx.lineWidth = legInner;
  ctx.stroke();

  // Front leg
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = legOuter;
  ctx.beginPath();
  ctx.moveTo(isHeavy ? 12 : 8, hipY);
  ctx.lineTo(24 + stride * 0.6, -36 + crouchDrop * 0.3);
  ctx.lineTo(30 + stride, -6);
  ctx.stroke();
  ctx.strokeStyle = pal.primary;
  ctx.lineWidth = legInner;
  ctx.stroke();

  // Torso group with lean (Vesper leans forward more aggressively; Kaelen stands broader)
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(lean + (isHeavy ? 0 : 0.08));

  // Armored chest / sleek agile tunic
  ctx.fillStyle = fighter.flashFrames > 0 ? fighter.flashColor : pal.armor;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  if (isHeavy) {
    ctx.moveTo(-29, -60);
    ctx.lineTo(30, -60);
    ctx.lineTo(22, 5);
    ctx.lineTo(-22, 5);
  } else {
    ctx.moveTo(-19, -54);
    ctx.lineTo(21, -54);
    ctx.lineTo(13, 4);
    ctx.lineTo(-14, 4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Accent chest plate / belt / sash
  ctx.fillStyle = pal.primary;
  ctx.fillRect(isHeavy ? -22 : -15, -14, isHeavy ? 44 : 30, 12);
  ctx.fillStyle = pal.accent;
  ctx.fillRect(isHeavy ? -8 : -5, -45, isHeavy ? 16 : 10, 24);

  // Heavy layered pauldrons on Kaelen; off-hand blade glint on Vesper
  if (isHeavy) {
    ctx.fillStyle = pal.armor;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-24, -52, 22, 15, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(22, -52, 16, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Secondary curved ember dagger at off-hand
    ctx.save();
    ctx.translate(-22, -26);
    ctx.rotate(2.4);
    ctx.fillStyle = pal.accent;
    ctx.strokeStyle = pal.outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(32, -12, 52, -2);
    ctx.quadraticCurveTo(30, 7, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Head & iconic silhouette (Kaelen: horned iron helm; Vesper: twin-cowl ember hood)
  ctx.save();
  ctx.translate(2, -74);
  ctx.fillStyle = fighter.flashFrames > 0 ? fighter.flashColor : pal.armor;
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (fighter.def.id === 'kaelen') {
    // Crested vanguard helm horn
    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.lineTo(-22, -36);
    ctx.lineTo(8, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Visor slit
    ctx.fillStyle = pal.outline;
    ctx.fillRect(2, -5, 16, 7);
    ctx.fillStyle = pal.eye;
    ctx.fillRect(6, -3, 10, 3);
  } else {
    // Vesper's sleek twin-pointed cowl + glowing eyes
    ctx.fillStyle = pal.primary;
    ctx.beginPath();
    ctx.moveTo(-14, -10);
    ctx.lineTo(-30, -30);
    ctx.lineTo(-2, -18);
    ctx.lineTo(-10, -34);
    ctx.lineTo(12, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing amber eye
    ctx.fillStyle = pal.eye;
    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.lineTo(15, -7);
    ctx.lineTo(13, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Weapon arm pose
  let handX = 24;
  let handY = -36;
  let weaponAngle = -0.35;

  if (isBlock) {
    handX = 26;
    handY = -48;
    weaponAngle = -1.45;
  } else if (isVictory) {
    handX = 16;
    handY = -74;
    weaponAngle = -1.25;
  } else if (move) {
    const f = fighter.stateFrame;
    if (f < move.startup) {
      handX = -10;
      handY = -52;
      weaponAngle = -2.1;
    } else if (f < move.startup + move.active) {
      handX = 48;
      handY = move.kind === 'low' ? -4 : -40;
      weaponAngle = move.kind === 'low' ? 0.35 : 0.08;
    } else {
      handX = 34;
      handY = -28;
      weaponAngle = 0.42;
    }
  }

  // Arm stroke
  ctx.strokeStyle = pal.outline;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(8, -46);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  ctx.strokeStyle = pal.primary;
  ctx.lineWidth = 8.5;
  ctx.stroke();

  drawWeapon(ctx, fighter, handX, handY, weaponAngle, move);

  ctx.restore(); // torso
  ctx.restore(); // fighter
}

function drawEffects(ctx, match) {
  const fx = match.effects;

  // Dust puffs
  for (const d of fx.dust) {
    const a = Math.max(0, d.life / d.maxLife) * 0.42;
    ctx.fillStyle = `rgba(218, 206, 198, ${a})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slash arcs
  for (const s of fx.slashes) {
    const t = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(s.facing, 1);
    ctx.strokeStyle = s.color;
    ctx.globalAlpha = t * 0.92;
    ctx.lineWidth = s.thickness * t;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-20, 0, s.radius, -0.95, 0.72);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = s.thickness * 0.38 * t;
    ctx.beginPath();
    ctx.arc(-20, 0, s.radius * 0.96, -0.82, 0.58);
    ctx.stroke();
    ctx.restore();
  }

  // Projectiles (Ember Crescent)
  for (const p of match.projectiles) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.facing, 1);

    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, p.radius * 1.9);
    glow.addColorStop(0, 'rgba(255, 240, 180, 0.95)');
    glow.addColorStop(0.45, 'rgba(255, 118, 42, 0.72)');
    glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = p.coreColor;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-10, 0, p.radius, -1.05, 1.05);
    ctx.stroke();
    ctx.restore();
  }

  // Readable hexagonal Guard / Parry shields
  for (const sh of fx.shields) {
    const t = Math.max(0, sh.life / sh.maxLife);
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.globalAlpha = t;
    const r = sh.parry ? 58 : 44;
    ctx.strokeStyle = sh.parry ? '#ffe066' : '#7dd3fc';
    ctx.fillStyle = sh.parry ? 'rgba(255, 224, 102, 0.24)' : 'rgba(125, 211, 252, 0.22)';
    ctx.lineWidth = sh.parry ? 5 : 3.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const ang = (Math.PI / 3) * i - Math.PI / 6;
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Hit sparks
  for (const sp of fx.sparks) {
    const t = Math.max(0, sp.life / sp.maxLife);
    ctx.save();
    ctx.globalAlpha = t;
    ctx.strokeStyle = sp.color;
    ctx.lineWidth = sp.size * 0.75;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    ctx.lineTo(sp.x - sp.vx * 0.032, sp.y - sp.vy * 0.032);
    ctx.stroke();
    ctx.restore();
  }

  // Floating combat callouts (PARRY!, COUNTER!, 3 HIT COMBO!, K.O.!)
  for (const c of fx.callouts) {
    const t = Math.max(0, c.life / c.maxLife);
    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 1.4);
    ctx.font = `900 ${Math.round(28 * c.scale)}px "Trebuchet MS", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(10, 12, 20, 0.92)';
    ctx.strokeText(c.text, c.x, c.y);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, c.x, c.y);
    ctx.restore();
  }

  // Screen impact flash
  if (fx.flashAlpha > 0.01) {
    ctx.fillStyle = fx.flashColor;
    ctx.globalAlpha = fx.flashAlpha;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
    ctx.globalAlpha = 1;
  }
}

function drawHealthBar(ctx, fighter, isLeft, wins) {
  const barW = 468;
  const barH = 30;
  const barY = 44;
  const barX = isLeft ? 56 : STAGE_WIDTH - 56 - barW;

  const hpRatio = Math.max(0, fighter.health / fighter.def.maxHealth);
  const trailRatio = Math.max(hpRatio, fighter.trailHealth / fighter.def.maxHealth);
  const meterRatio = Math.max(0, Math.min(1, fighter.meter / METER_MAX));

  // Fighter name & title
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.textAlign = isLeft ? 'left' : 'right';
  ctx.fillStyle = '#f8f4ec';
  ctx.fillText(fighter.def.name, isLeft ? barX : barX + barW, 34);

  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = fighter.def.palette.accent;
  ctx.fillText(
    fighter.def.title,
    isLeft ? barX + 110 : barX + barW - 110,
    34,
  );

  // Health bar backing
  drawRoundedRect(ctx, barX - 3, barY - 3, barW + 6, barH + 6, 7);
  ctx.fillStyle = 'rgba(10, 12, 20, 0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Trailing damage bar
  const trailW = Math.round(barW * trailRatio);
  ctx.fillStyle = '#e05347';
  ctx.fillRect(isLeft ? barX + (barW - trailW) : barX, barY, trailW, barH);

  // Active health fill
  const fillW = Math.round(barW * hpRatio);
  const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
  if (isLeft) {
    hpGrad.addColorStop(0, '#38bdf8');
    hpGrad.addColorStop(1, '#7bf0ff');
  } else {
    hpGrad.addColorStop(0, '#ffb347');
    hpGrad.addColorStop(1, '#ef4444');
  }
  ctx.fillStyle = hpGrad;
  ctx.fillRect(isLeft ? barX + (barW - fillW) : barX, barY, fillW, barH);

  // Super meter bar beneath health
  const meterY = barY + barH + 8;
  const meterW = 300;
  const meterX = isLeft ? barX : barX + barW - meterW;
  ctx.fillStyle = 'rgba(10, 12, 20, 0.82)';
  ctx.fillRect(meterX, meterY, meterW, 11);
  ctx.fillStyle = fighter.meter >= 35 ? '#ffd166' : '#64748b';
  const mFill = Math.round(meterW * meterRatio);
  ctx.fillRect(isLeft ? meterX : meterX + (meterW - mFill), meterY, mFill, 11);

  // Round win pips
  for (let i = 0; i < MAX_ROUNDS_TO_WIN; i += 1) {
    const pipX = isLeft ? barX + barW - 14 - i * 24 : barX + 14 + i * 24;
    const pipY = meterY + 6;
    ctx.beginPath();
    ctx.arc(pipX, pipY, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < wins ? '#ffd166' : 'rgba(255, 255, 255, 0.16)';
    ctx.fill();
    ctx.strokeStyle = '#0b0e17';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawHUD(ctx, match) {
  drawHealthBar(ctx, match.fighters[0], true, match.wins[0]);
  drawHealthBar(ctx, match.fighters[1], false, match.wins[1]);

  // Center round timer box
  drawRoundedRect(ctx, STAGE_WIDTH * 0.5 - 48, 28, 96, 60, 12);
  ctx.fillStyle = 'rgba(12, 14, 24, 0.9)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '900 34px "Trebuchet MS", sans-serif';
  ctx.fillStyle = match.timerSeconds <= 15 ? '#ff6b6b' : '#fff7e6';
  ctx.fillText(String(Math.ceil(match.timerSeconds)).padStart(2, '0'), STAGE_WIDTH * 0.5, 68);

  ctx.font = '700 12px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`ROUND ${match.roundNumber}`, STAGE_WIDTH * 0.5, 83);

  // Bottom compact controls legend bar (readable, never crowds fighters)
  ctx.fillStyle = 'rgba(9, 11, 18, 0.78)';
  ctx.fillRect(0, STAGE_HEIGHT - 36, STAGE_WIDTH, 36);
  ctx.font = '700 13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'left';
  ctx.fillText('P1 KAELEN: A/D Move · W Jump · S Crouch · F Light · G Heavy · H Special · R Throw', 24, STAGE_HEIGHT - 13);
  ctx.textAlign = 'right';
  ctx.fillText(
    `P2 VESPER: ←/→ Move · ↑ Jump · ↓ Crouch · J/K/L/U Attacks · [TAB] ${MODE_LABELS[match.mode]}`,
    STAGE_WIDTH - 24,
    STAGE_HEIGHT - 13,
  );

  // Center dramatic round / K.O. / victory banner (positioned high so fighters stay unobstructed)
  if (match.bannerText) {
    ctx.save();
    ctx.fillStyle = 'rgba(8, 10, 18, 0.78)';
    ctx.fillRect(0, 176, STAGE_WIDTH, 128);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, 176, STAGE_WIDTH, 3);
    ctx.fillRect(0, 301, STAGE_WIDTH, 3);

    ctx.textAlign = 'center';
    ctx.font = '900 66px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#090b12';
    ctx.strokeText(match.bannerText, STAGE_WIDTH * 0.5, 250);
    ctx.fillStyle = '#fff5d6';
    ctx.fillText(match.bannerText, STAGE_WIDTH * 0.5, 250);

    if (match.bannerSubtext) {
      ctx.font = '800 22px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffd166';
      ctx.fillText(match.bannerSubtext, STAGE_WIDTH * 0.5, 286);
    }
    ctx.restore();
  }
}

export function renderMatch(ctx, match) {
  ctx.save();
  ctx.translate(match.effects.shakeX, match.effects.shakeY);
  drawStage(ctx, match.stage);
  drawFighter(ctx, match.fighters[0]);
  drawFighter(ctx, match.fighters[1]);
  drawEffects(ctx, match);
  ctx.restore();

  drawHUD(ctx, match);
}
