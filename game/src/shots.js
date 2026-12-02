// Screenshot scenes behind ?shot=cover|wave1|power|over. Each one plays the
// real rules forward from a fresh world, steered by an autopilot that chases
// the ball's landing point, so every frame is what a real game looks like
// and the same seed always gives the same frame.
import { FIELD, PADDLE, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY } from './render.js';

const SAMPLE = 1 / 60;

// Where the lowest descending ball will land at the paddle line.
function predictLanding(state) {
  let best = null;
  for (const ball of state.balls) {
    if (ball.vy <= 0) continue;
    if (best === null || ball.y > best.y) best = ball;
  }
  if (best === null) return FIELD.width / 2;
  let x = best.x;
  let vx = best.vx;
  let y = best.y;
  const vy = best.vy;
  while (y < PADDLE.y && x > -2000 && x < 4000) {
    const t = Math.min(0.05, (PADDLE.y - y) / vy);
    x += vx * t;
    y += vy * t;
    if (x < 18) { x = 36 - x; vx = Math.abs(vx); }
    if (x > FIELD.width - 18) { x = 2 * (FIELD.width - 18) - x; vx = -Math.abs(vx); }
  }
  return x;
}

function autopilot(state) {
  const target = predictLanding(state);
  const centre = state.paddle.x + state.paddle.width / 2;
  if (target > centre + 10) return 1;
  if (target < centre - 10) return -1;
  return 0;
}

function playFor(world, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, pilot ? autopilot(world.state) : 0, null, false);
    if (events & EVENT_OVER) return true;
  }
  return false;
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. Names: cover (dense wave 3 action), wave1 (early wave 1),
 * power (power-up falling with a hot combo), over (game over, final score).
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'wave1') {
    playFor(world, 5, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'power') {
    // Play a real stretch first (a different, later moment than wave 1),
    // then stage a multiball capsule falling right above the gunungan with
    // a hot combo running, and play a beat so ball + capsule + banner show.
    playFor(world, 25, true);
    const px = world.state.paddle.x + world.state.paddle.width / 2;
    world.state.powers.push({ x: px, y: 560, vy: 130, kind: 'M', caught: false });
    world.state.combo = 12;
    world.state.multiplier = 4;
    world.state.comboTimer = 6;
    world.step(STEP, 0, null, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'over') {
    // A hurried player who never moves: balls drain, masks empty, game over.
    const steps = Math.round(240 / STEP);
    for (let i = 0; i < steps; i += 1) {
      const events = world.step(STEP, 0, null, false);
      if (events & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  // Default: cover — dense wave 3 action with a real score on the board.
  // Play wave 1 for real (real score, real combo), then jump to the wave 3
  // wall and play a few seconds in it: a true mid-wave-3 frame.
  playFor(world, 45, true);
  world.jumpToWave(3);
  // Thin the wall a little so the frame reads mid-battle, not untouched.
  for (const b of world.state.bricks) {
    if ((b.row * 7 + Math.round(b.x)) % 9 === 0) b.alive = false;
  }
  playFor(world, 4, true);
  return { screen: SCREEN_PLAY, best: world.state.score };
}
