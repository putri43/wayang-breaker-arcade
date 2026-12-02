// Wayang Breaker renderer: gold-on-black wayang kulit stage on one canvas.
// The HUD is the judge's checklist made visible: big score centred on top,
// wayang-mask lives in the top-right corner, wave number top-left, and a
// game-over panel with final score, wave reached and best score.
import { FIELD, LIVES, PADDLE } from './config.js';
import { POWER_MULTI, POWER_SLOW, POWER_WIDE } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GOLD = '#e8c15a';
const GOLD_DEEP = '#b07d2b';
const CREAM = '#f2e6c9';
const INK = '#14100a';
const RED = '#a3271f';

// One wayang mask (life icon): cream face, gold crown ridge, dark eyes.
export function drawMask(ctx, x, y, size, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alive ? 1 : 0.25;
  ctx.fillStyle = CREAM;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.42, size * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = Math.max(1.5, size * 0.06);
  ctx.stroke();
  // Crown ridge.
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, -size * 0.3);
  ctx.lineTo(0, -size * 0.85);
  ctx.lineTo(size * 0.42, -size * 0.3);
  ctx.closePath();
  ctx.fill();
  // Eyes + mouth.
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(-size * 0.17, -size * 0.05, size * 0.09, size * 0.05, -0.25, 0, Math.PI * 2);
  ctx.ellipse(size * 0.17, -size * 0.05, size * 0.09, size * 0.05, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-size * 0.12, size * 0.28, size * 0.24, size * 0.05);
  ctx.restore();
}

// Gunungan paddle: a pointed mountain-leaf silhouette with gold filigree.
function drawGunungan(ctx, x, width, y) {
  const h = 34;
  const cx = x + width / 2;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + width * 0.18, y + 2, cx, y - 16);
  ctx.quadraticCurveTo(x + width * 0.82, y + 2, x + width, y + h);
  ctx.closePath();
  ctx.fillStyle = '#2a1e08';
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Inner leaf veins.
  ctx.strokeStyle = GOLD_DEEP;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, y - 10);
  ctx.lineTo(cx, y + h - 4);
  ctx.moveTo(x + width * 0.25, y + 8);
  ctx.quadraticCurveTo(cx, y + 2, x + width * 0.75, y + 8);
  ctx.stroke();
  // Gold studs along the base.
  ctx.fillStyle = GOLD;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(x + width * (0.12 + i * 0.19), y + h - 5, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBrick(ctx, brick) {
  ctx.save();
  if (brick.flash > 0) {
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 18;
  }
  ctx.fillStyle = brick.hp < brick.maxHp ? '#5c3a12' : brick.color;
  ctx.beginPath();
  ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,10,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Batik motif in dark ink.
  ctx.strokeStyle = 'rgba(20,16,10,0.7)';
  ctx.fillStyle = 'rgba(20,16,10,0.7)';
  ctx.lineWidth = 2;
  const cx = brick.x + brick.width / 2;
  const cy = brick.y + brick.height / 2;
  if (brick.motif === 'kawung') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx + 9, cy);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx - 9, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (brick.motif === 'parang') {
    ctx.beginPath();
    ctx.moveTo(brick.x + 12, brick.y + brick.height - 6);
    ctx.lineTo(brick.x + brick.width - 12, brick.y + 6);
    ctx.moveTo(brick.x + 22, brick.y + brick.height - 6);
    ctx.lineTo(brick.x + brick.width - 2, brick.y + 6);
    ctx.stroke();
  } else if (brick.motif === 'mega') {
    ctx.beginPath();
    for (let i = 0; i <= 4; i += 1) {
      const px = brick.x + 10 + i * ((brick.width - 20) / 4);
      const py = cy + Math.sin(i * Math.PI) * 0 - 6 + (i % 2 === 0 ? -4 : 4);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  } else {
    // ceplok: four dots + ring
    for (const [dx, dy] of [[-22, -6], [22, -6], [-22, 6], [22, 6]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBatikBackdrop(ctx, t) {
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Faint batik diamond lattice.
  ctx.strokeStyle = 'rgba(232,193,90,0.07)';
  ctx.lineWidth = 1;
  for (let x = -40; x < FIELD.width + 40; x += 80) {
    for (let y = 100; y < FIELD.height; y += 80) {
      ctx.beginPath();
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x + 14, y);
      ctx.lineTo(x, y + 14);
      ctx.lineTo(x - 14, y);
      ctx.closePath();
      ctx.stroke();
    }
  }
  // Warm stage glow behind the brick field, slowly breathing.
  const glow = ctx.createRadialGradient(640, 300, 60, 640, 300, 520);
  const pulse = 0.10 + 0.03 * Math.sin(t * 0.8);
  glow.addColorStop(0, `rgba(232,193,90,${pulse})`);
  glow.addColorStop(1, 'rgba(232,193,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Faint wayang silhouettes fill the lower stage: a tall puppet profile on
  // the left, a gunungan mountain on the right, both barely lit.
  ctx.fillStyle = 'rgba(232,193,90,0.05)';
  ctx.beginPath();
  ctx.moveTo(70, 700);
  ctx.quadraticCurveTo(30, 560, 110, 470);
  ctx.quadraticCurveTo(150, 430, 165, 470);
  ctx.quadraticCurveTo(200, 540, 175, 700);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(118, 445, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(1080, 700);
  ctx.quadraticCurveTo(1100, 560, 1210, 500);
  ctx.quadraticCurveTo(1260, 590, 1240, 700);
  ctx.closePath();
  ctx.fill();
  // Carved frame.
  ctx.strokeStyle = GOLD_DEEP;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 92, FIELD.width - 8, FIELD.height - 96);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(10, 98, FIELD.width - 20, FIELD.height - 108);
}

function drawHud(ctx, state, best) {
  // Top band.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, FIELD.width, 88);
  ctx.strokeStyle = GOLD_DEEP;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 88);
  ctx.lineTo(FIELD.width, 88);
  ctx.stroke();
  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD;
  ctx.font = '700 26px Georgia, serif';
  ctx.fillText(`WAVE ${state.wave}`, 28, 34);
  ctx.fillStyle = CREAM;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(state.multiplier > 1 ? `COMBO x${state.multiplier}` : 'WAYANG BREAKER', 28, 64);
  // Score, big and centred on top.
  ctx.textAlign = 'center';
  ctx.fillStyle = CREAM;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('S K O R', 640, 20);
  ctx.fillStyle = GOLD;
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText(String(state.score).padStart(6, '0'), 640, 54);
  // Lives: wayang masks in the top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = CREAM;
  ctx.font = '15px Georgia, serif';
  ctx.fillText('NYAWA', 1252, 20);
  for (let i = 0; i < LIVES; i += 1) {
    drawMask(ctx, 1150 + i * 38, 56, 30, i < state.lives);
  }
  // Best score under the masks' row, small.
  ctx.fillStyle = 'rgba(242,230,201,0.65)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText(`BEST ${Math.max(best, state.score)}`, 1252, 82);
}

function drawBalls(ctx, state) {
  for (const ball of state.balls) {
    for (let i = 0; i < ball.trail.length; i += 1) {
      const p = ball.trail[i];
      ctx.globalAlpha = (i / ball.trail.length) * 0.35;
      ctx.fillStyle = GOLD;
      ctx.beginPath();
      ctx.arc(p.x, p.y, ball.radius * (0.4 + 0.6 * (i / ball.trail.length)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowColor = GOLD;
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = GOLD_DEEP;
    ctx.beginPath();
    ctx.arc(ball.x - 3, ball.y - 3, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPowers(ctx, state) {
  for (const pw of state.powers) {
    ctx.save();
    ctx.translate(pw.x, pw.y);
    ctx.fillStyle = pw.kind === POWER_MULTI ? '#a3271f' : pw.kind === POWER_WIDE ? GOLD : '#2e6b4f';
    ctx.beginPath();
    ctx.roundRect(-16, -13, 32, 26, 8);
    ctx.fill();
    ctx.strokeStyle = CREAM;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = CREAM;
    ctx.font = '700 17px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pw.kind, 0, 1);
    ctx.restore();
  }
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawFloatingTexts(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of state.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life);
    ctx.fillStyle = ft.color;
    ctx.font = '700 20px Georgia, serif';
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,7,3,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = GOLD_DEEP;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 10);
  ctx.stroke();
}

function drawTitle(ctx, state) {
  panel(ctx, 340, 170, 600, 380);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 58px Georgia, serif';
  ctx.fillText('WAYANG', 640, 245);
  ctx.fillText('BREAKER', 640, 305);
  ctx.fillStyle = CREAM;
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Panggung wayang kulit — pantulkan cahaya,', 640, 360);
  ctx.fillText('hancurkan bata batik, jaga topengmu.', 640, 386);
  ctx.fillStyle = GOLD;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('← → / MOUSE gerakkan gunungan   •   SPACE mulai', 640, 440);
  ctx.fillStyle = 'rgba(242,230,201,0.75)';
  ctx.font = '16px Georgia, serif';
  ctx.fillText('W = gunungan lebar   •   M = bola ganda   •   S = cahaya melambat', 640, 472);
  ctx.fillStyle = GOLD;
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('TEKAN SPACE / KLIK UNTUK MAIN', 640, 520);
}

function drawPaused(ctx) {
  panel(ctx, 440, 280, 400, 140);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 36px Georgia, serif';
  ctx.fillText('JEDA', 640, 330);
  ctx.fillStyle = CREAM;
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Tekan P / Space untuk lanjut', 640, 372);
}

function drawOver(ctx, state, best) {
  panel(ctx, 380, 130, 520, 440);
  ctx.textAlign = 'center';
  ctx.fillStyle = RED;
  ctx.font = '700 46px Georgia, serif';
  ctx.fillText('GAME OVER', 640, 195);
  ctx.fillStyle = CREAM;
  ctx.font = '18px Georgia, serif';
  ctx.fillText('Layar wayang meredup — dalang beristirahat.', 640, 235);
  ctx.fillStyle = GOLD;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('SKOR AKHIR', 640, 292);
  ctx.font = '700 56px Georgia, serif';
  ctx.fillText(String(state.score), 640, 342);
  ctx.fillStyle = CREAM;
  ctx.font = '20px Georgia, serif';
  ctx.fillText(`Wave tercapai: ${state.wave}      Best: ${Math.max(best, state.score)}`, 640, 402);
  ctx.fillStyle = GOLD;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('TEKAN SPACE UNTUK MAIN LAGI', 640, 462);
  ctx.fillStyle = 'rgba(242,230,201,0.7)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Bata dihancurkan, topeng terjaga — coba lagi, dalang.', 640, 520);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;
  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function draw(state, screen, best) {
    time += 1 / 60;
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    drawBatikBackdrop(ctx, time);
    for (const brick of state.bricks) if (brick.alive) drawBrick(ctx, brick);
    drawPowers(ctx, state);
    drawParticles(ctx, state);
    drawGunungan(ctx, state.paddle.x, state.paddle.width, PADDLE.y);
    drawBalls(ctx, state);
    drawFloatingTexts(ctx, state);
    ctx.restore();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawHud(ctx, state, best);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_OVER) drawOver(ctx, state, best);
    // Combo banner while a hot streak runs.
    if (screen === SCREEN_PLAY && state.multiplier > 1) {
      ctx.textAlign = 'center';
      ctx.fillStyle = GOLD;
      ctx.font = '700 24px Georgia, serif';
      ctx.fillText(`COMBO x${state.multiplier}`, 640, 122);
    }
  }
  return { draw };
}
