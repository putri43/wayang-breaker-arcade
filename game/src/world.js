// Wayang Breaker world: breakout rules on a wayang-kulit stage.
// Paddle bounces the light orb; bricks break in batik patterns; clearing a
// wave builds the next, denser one. Combo grows per brick hit without losing
// a ball; power-ups fall from broken bricks: W widens the paddle, M splits
// the ball, S slows it. Losing every ball costs one wayang mask (life).
import { BALL, BRICK, FIELD, LIVES, PADDLE, ROW_POINTS, STEP } from './config.js';

export const EVENT_BREAK = 1;
export const EVENT_LOST = 2;
export const EVENT_OVER = 4;
export const EVENT_WAVE = 8;
export const EVENT_POWER = 16;

export const POWER_WIDE = 'W';
export const POWER_MULTI = 'M';
export const POWER_SLOW = 'S';

// Batik motifs cycle per row: kawung diamonds, parang diagonals, mega-mendung waves.
export const MOTIFS = ['kawung', 'parang', 'mega', 'ceplok'];
// Brick palettes per row: gold, deep red, cream, bronze.
export const ROW_COLORS = ['#e8c15a', '#a3271f', '#f2e6c9', '#b07d2b', '#e8c15a', '#a3271f', '#f2e6c9', '#b07d2b'];

function rowsForWave(wave) {
  return Math.min(4 + wave, 8);
}

function colsForWave(wave) {
  return Math.min(8 + wave, 11);
}

export function buildBricks(wave, random) {
  const rows = rowsForWave(wave);
  const cols = colsForWave(wave);
  const totalW = cols * BRICK.width + (cols - 1) * BRICK.gapX;
  const left = (FIELD.width - totalW) / 2;
  const bricks = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      // Higher waves fill the gaps: wave 1 leaves holes, wave 3+ is a solid wall.
      const holeChance = wave === 1 ? 0.18 : wave === 2 ? 0.07 : 0;
      if (random() < holeChance) continue;
      const tough = r === 0 && wave >= 2; // top row of later waves takes two hits
      bricks.push({
        x: left + c * (BRICK.width + BRICK.gapX),
        y: BRICK.top + r * (BRICK.height + BRICK.gapY),
        width: BRICK.width,
        height: BRICK.height,
        row: r,
        motif: MOTIFS[r % MOTIFS.length],
        color: ROW_COLORS[r % ROW_COLORS.length],
        hp: tough ? 2 : 1,
        maxHp: tough ? 2 : 1,
        alive: true,
        flash: 0,
      });
    }
  }
  return bricks;
}

export function createWorld(random) {
  const state = {
    score: 0,
    best: 0,
    wave: 1,
    lives: LIVES,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    paddle: { x: (FIELD.width - PADDLE.width) / 2, width: PADDLE.width, wideTimer: 0 },
    balls: [],
    bricks: [],
    particles: [],
    powers: [],
    floatingTexts: [],
    shake: 0,
    ballsServed: 0,
  };

  function serveBall() {
    const angle = -Math.PI / 2 + (random() - 0.5) * 0.9;
    const speed = Math.min(BALL.speed + (state.wave - 1) * 28, BALL.maxSpeed);
    state.balls.push({
      x: state.paddle.x + state.paddle.width / 2,
      y: PADDLE.y - BALL.radius - 2,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: BALL.radius,
      trail: [],
    });
    state.ballsServed += 1;
  }

  function resetWave() {
    state.bricks = buildBricks(state.wave, random);
    state.balls = [];
    state.powers = [];
    state.paddle.x = (FIELD.width - state.paddle.width) / 2;
    serveBall();
  }

  function reset() {
    state.score = 0;
    state.wave = 1;
    state.lives = LIVES;
    state.combo = 0;
    state.comboTimer = 0;
    state.multiplier = 1;
    state.paddle.width = PADDLE.width;
    state.paddle.wideTimer = 0;
    state.particles = [];
    state.floatingTexts = [];
    state.shake = 0;
    resetWave();
  }

  function burst(x, y, color, count) {
    for (let i = 0; i < count; i += 1) {
      const a = random() * Math.PI * 2;
      const sp = 60 + random() * 260;
      state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + random() * 0.5, max: 1, color, size: 2 + random() * 4 });
    }
  }

  function addText(x, y, text, color) {
    state.floatingTexts.push({ x, y, text, color, life: 0.9 });
  }

  function applyPower(kind) {
    if (kind === POWER_WIDE) {
      state.paddle.width = PADDLE.wideWidth;
      state.paddle.wideTimer = PADDLE.wideSeconds;
      addText(state.paddle.x + state.paddle.width / 2, PADDLE.y - 30, 'GUNUNGAN LEBAR!', '#e8c15a');
    } else if (kind === POWER_MULTI) {
      const copies = state.balls.slice(0, 2).map((b) => ({
        x: b.x, y: b.y, vx: -b.vx * 0.9, vy: b.vy, radius: b.radius, trail: [],
      }));
      state.balls.push(...copies);
      addText(state.paddle.x + state.paddle.width / 2, PADDLE.y - 30, 'BOLA GANDA!', '#f2e6c9');
    } else if (kind === POWER_SLOW) {
      for (const b of state.balls) {
        b.vx *= 0.72;
        b.vy *= 0.72;
      }
      addText(state.paddle.x + state.paddle.width / 2, PADDLE.y - 30, 'CAHAYA MELAMBAT', '#e8c15a');
    }
  }

  function breakBrick(brick) {
    brick.alive = false;
    brick.flash = 0;
    state.combo += 1;
    state.comboTimer = 6;
    state.multiplier = 1 + Math.min(Math.floor(state.combo / 4), 7);
    const points = ROW_POINTS[brick.row % ROW_POINTS.length] * state.multiplier;
    state.score += points;
    burst(brick.x + brick.width / 2, brick.y + brick.height / 2, brick.color, 14);
    addText(brick.x + brick.width / 2, brick.y, `+${points}`, '#f2e6c9');
    state.shake = Math.max(state.shake, 4);
    // Roughly 1 in 7 bricks drops a power-up.
    if (random() < 0.14) {
      const kinds = [POWER_WIDE, POWER_MULTI, POWER_SLOW];
      state.powers.push({
        x: brick.x + brick.width / 2, y: brick.y + brick.height / 2,
        vy: 130, kind: kinds[Math.floor(random() * kinds.length)], caught: false,
      });
    }
  }

  function stepBall(ball, dt) {
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > 10) ball.trail.shift();
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    if (ball.x - ball.radius < 8) { ball.x = 8 + ball.radius; ball.vx = Math.abs(ball.vx); }
    if (ball.x + ball.radius > FIELD.width - 8) { ball.x = FIELD.width - 8 - ball.radius; ball.vx = -Math.abs(ball.vx); }
    if (ball.y - ball.radius < 96) { ball.y = 96 + ball.radius; ball.vy = Math.abs(ball.vy); }
    // Paddle bounce: angle follows where the ball lands on the gunungan.
    const p = state.paddle;
    if (ball.vy > 0 && ball.y + ball.radius >= PADDLE.y && ball.y + ball.radius <= PADDLE.y + PADDLE.height + 14
      && ball.x >= p.x - 6 && ball.x <= p.x + p.width + 6) {
      const hit = Math.max(-1, Math.min(1, ((ball.x - p.x) / p.width) * 2 - 1));
      const speed = Math.min(Math.hypot(ball.vx, ball.vy) * 1.015, BALL.maxSpeed);
      const angle = -Math.PI / 2 + hit * 1.05;
      ball.vx = Math.cos(angle) * speed;
      ball.vy = Math.sin(angle) * speed;
      ball.y = PADDLE.y - ball.radius - 1;
      burst(ball.x, PADDLE.y, '#e8c15a', 5);
    }
    // Brick collisions (nearest alive brick first).
    for (const brick of state.bricks) {
      if (!brick.alive) continue;
      if (ball.x + ball.radius < brick.x || ball.x - ball.radius > brick.x + brick.width
        || ball.y + ball.radius < brick.y || ball.y - ball.radius > brick.y + brick.height) continue;
      const overlapL = ball.x + ball.radius - brick.x;
      const overlapR = brick.x + brick.width - (ball.x - ball.radius);
      const overlapT = ball.y + ball.radius - brick.y;
      const overlapB = brick.y + brick.height - (ball.y - ball.radius);
      const minX = Math.min(overlapL, overlapR);
      const minY = Math.min(overlapT, overlapB);
      if (minX < minY) ball.vx = overlapL < overlapR ? -Math.abs(ball.vx) : Math.abs(ball.vx);
      else ball.vy = overlapT < overlapB ? -Math.abs(ball.vy) : Math.abs(ball.vy);
      brick.flash = 0.12;
      if (brick.hp > 1) {
        brick.hp -= 1;
        burst(ball.x, ball.y, '#f2e6c9', 6);
      } else {
        breakBrick(brick);
      }
      return EVENT_BREAK;
    }
    return 0;
  }

  // Advance the world one fixed step. `move` is -1/0/1 from keys; `mouseX`
  // is an absolute paddle target (null when the mouse is not steering).
  function step(dt, move, mouseX, attract) {
    let events = 0;
    const p = state.paddle;
    if (mouseX !== null && mouseX !== undefined) {
      const target = Math.max(8, Math.min(FIELD.width - 8 - p.width, mouseX - p.width / 2));
      const diff = target - p.x;
      p.x += Math.max(-PADDLE.speed * dt, Math.min(PADDLE.speed * dt, diff));
    } else if (move !== 0) {
      p.x = Math.max(8, Math.min(FIELD.width - 8 - p.width, p.x + move * PADDLE.speed * dt));
    }
    if (p.wideTimer > 0) {
      p.wideTimer -= dt;
      if (p.wideTimer <= 0) p.width = PADDLE.width;
    }
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) {
        state.combo = 0;
        state.multiplier = 1;
      }
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 22);
    for (const b of state.bricks) if (b.flash > 0) b.flash -= dt;
    for (const pt of state.particles) {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 160 * dt;
      pt.life -= dt;
    }
    state.particles = state.particles.filter((pt) => pt.life > 0);
    for (const ft of state.floatingTexts) {
      ft.y -= 42 * dt;
      ft.life -= dt;
    }
    state.floatingTexts = state.floatingTexts.filter((ft) => ft.life > 0);

    if (attract) {
      // Title screen: a demo ball drifts and bricks shimmer; nothing breaks.
      if (state.balls.length === 0) serveBall();
      for (const ball of state.balls) {
        ball.x += ball.vx * dt * 0.6;
        ball.y += ball.vy * dt * 0.6;
        if (ball.x < 20 || ball.x > FIELD.width - 20) ball.vx *= -1;
        if (ball.y < 110 || ball.y > 640) ball.vy *= -1;
      }
      return 0;
    }

    for (const ball of state.balls) events |= stepBall(ball, dt);
    state.balls = state.balls.filter((ball) => ball.y - ball.radius < FIELD.height + 40);
    for (const pw of state.powers) {
      pw.y += pw.vy * dt;
      if (!pw.caught && pw.y >= PADDLE.y - 6 && pw.y <= PADDLE.y + PADDLE.height + 10
        && pw.x >= p.x - 8 && pw.x <= p.x + p.width + 8) {
        pw.caught = true;
        applyPower(pw.kind);
        events |= EVENT_POWER;
      }
    }
    state.powers = state.powers.filter((pw) => !pw.caught && pw.y < FIELD.height + 20);

    if (state.balls.length === 0) {
      state.lives -= 1;
      state.combo = 0;
      state.multiplier = 1;
      events |= EVENT_LOST;
      if (state.lives <= 0) {
        events |= EVENT_OVER;
        return events;
      }
      serveBall();
    }
    if (state.bricks.every((b) => !b.alive)) {
      state.wave += 1;
      state.score += 250 * state.wave;
      events |= EVENT_WAVE;
      resetWave();
    }
    return events;
  }

  // Stage a later wave directly (used by the cover screenshot): rebuilds the
  // brick wall for `wave` while keeping the score earned so far.
  function jumpToWave(n) {
    state.wave = n;
    state.bricks = buildBricks(n, random);
    state.powers = [];
    if (state.balls.length === 0) serveBall();
    // A second light orb joins the fray so the staged frame reads dense.
    if (state.balls.length < 2) {
      const b = state.balls[0];
      state.balls.push({
        x: Math.min(FIELD.width - 40, b.x + 260), y: Math.max(220, b.y - 120),
        vx: -b.vx, vy: Math.abs(b.vy), radius: b.radius, trail: [],
      });
    }
  }

  reset();
  return { state, reset, step, serveBall, jumpToWave };
}

export { STEP };
