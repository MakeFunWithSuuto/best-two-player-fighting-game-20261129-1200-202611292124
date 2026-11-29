// Layered parallax stage renderer ("Bridge of Cinders") designed for high fighter silhouette contrast.

import { FLOOR_Y, STAGE_HEIGHT, STAGE_WIDTH } from './config.js';

export function createStageState() {
  const embers = [];
  for (let i = 0; i < 34; i += 1) {
    embers.push({
      x: (i * 97) % STAGE_WIDTH,
      y: 120 + ((i * 61) % (FLOOR_Y - 120)),
      vx: -14 - (i % 5) * 6,
      vy: -18 - (i % 4) * 9,
      size: 1.5 + (i % 3) * 1.1,
      alpha: 0.25 + (i % 4) * 0.14,
      phase: i * 0.7,
    });
  }
  return { embers, time: 0 };
}

export function updateStage(stage, dt) {
  stage.time += dt;
  for (const e of stage.embers) {
    e.x += e.vx * dt;
    e.y += (e.vy + Math.sin(stage.time * 2 + e.phase) * 8) * dt;
    if (e.x < -20) e.x = STAGE_WIDTH + 20;
    if (e.y < 60) e.y = FLOOR_Y - 12;
  }
}

export function drawStage(ctx, stage) {
  // Deep muted twilight sky so cyan & crimson fighters pop clearly
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#0f1322');
  sky.addColorStop(0.52, '#1d1c2e');
  sky.addColorStop(0.84, '#392534');
  sky.addColorStop(1, '#543036');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, STAGE_WIDTH, FLOOR_Y);

  // Soft low moon / dusk halo behind distant peaks
  const moonGlow = ctx.createRadialGradient(STAGE_WIDTH * 0.5, 250, 18, STAGE_WIDTH * 0.5, 250, 290);
  moonGlow.addColorStop(0, 'rgba(255, 198, 138, 0.34)');
  moonGlow.addColorStop(0.42, 'rgba(220, 118, 92, 0.14)');
  moonGlow.addColorStop(1, 'rgba(220, 118, 92, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, STAGE_WIDTH, FLOOR_Y);

  ctx.beginPath();
  ctx.arc(STAGE_WIDTH * 0.5, 250, 62, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 224, 182, 0.22)';
  ctx.fill();

  // Distant mountain range silhouette
  ctx.fillStyle = '#161626';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(0, 420);
  ctx.lineTo(155, 318);
  ctx.lineTo(310, 392);
  ctx.lineTo(490, 292);
  ctx.lineTo(665, 386);
  ctx.lineTo(840, 304);
  ctx.lineTo(1030, 378);
  ctx.lineTo(1175, 326);
  ctx.lineTo(STAGE_WIDTH, 390);
  ctx.lineTo(STAGE_WIDTH, FLOOR_Y);
  ctx.closePath();
  ctx.fill();

  // Midground stone shrine archway & bridge parapet
  ctx.fillStyle = '#1f1c2b';
  const pillarXs = [150, 430, 850, 1130];
  for (const px of pillarXs) {
    ctx.fillRect(px - 18, 290, 36, FLOOR_Y - 290);
    ctx.fillRect(px - 28, 282, 56, 14);
    // Warm hanging lantern
    const flicker = 0.78 + Math.sin(stage.time * 5 + px) * 0.12;
    const lg = ctx.createRadialGradient(px, 328, 2, px, 328, 46);
    lg.addColorStop(0, `rgba(255, 190, 102, ${0.42 * flicker})`);
    lg.addColorStop(1, 'rgba(255, 140, 66, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(px, 328, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffcf7d';
    ctx.fillRect(px - 6, 318, 12, 18);
    ctx.fillStyle = '#1f1c2b';
  }

  // Horizontal bridge rail
  ctx.fillStyle = '#252134';
  ctx.fillRect(0, FLOOR_Y - 62, STAGE_WIDTH, 12);
  ctx.fillStyle = '#181624';
  ctx.fillRect(0, FLOOR_Y - 50, STAGE_WIDTH, 50);

  // Stone bridge floor with perspective seams
  const floorGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, STAGE_HEIGHT);
  floorGrad.addColorStop(0, '#2a2838');
  floorGrad.addColorStop(0.2, '#1d1c29');
  floorGrad.addColorStop(1, '#10111a');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(0, FLOOR_Y, STAGE_WIDTH, STAGE_HEIGHT - FLOOR_Y);

  // Floor rim highlight line (crisp ground plane readability)
  ctx.fillStyle = 'rgba(255, 196, 146, 0.32)';
  ctx.fillRect(0, FLOOR_Y, STAGE_WIDTH, 3);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 2;
  for (let i = -5; i <= 5; i += 1) {
    const topX = STAGE_WIDTH * 0.5 + i * 115;
    const botX = STAGE_WIDTH * 0.5 + i * 185;
    ctx.beginPath();
    ctx.moveTo(topX, FLOOR_Y + 3);
    ctx.lineTo(botX, STAGE_HEIGHT);
    ctx.stroke();
  }

  // Subtle drifting embers
  for (const e of stage.embers) {
    ctx.fillStyle = `rgba(255, 168, 92, ${e.alpha})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
    ctx.fill();
  }
}
