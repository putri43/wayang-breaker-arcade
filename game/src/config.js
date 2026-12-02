// Wayang Breaker tuning: field, paddle, ball, waves and scoring.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const LIVES = 3;
export const BEST_KEY = 'wayang-breaker-best';
export const PADDLE = { width: 150, height: 18, y: 668, speed: 760, wideWidth: 230, wideSeconds: 12 };
export const BALL = { radius: 10, speed: 470, maxSpeed: 780 };
export const BRICK = { width: 96, height: 30, gapX: 10, gapY: 10, top: 132, left: 64 };
export const COMBO_WINDOW = 6;
// Points per brick row (top rows pay more: risk lives higher up).
export const ROW_POINTS = [50, 40, 30, 30, 20, 20, 10, 10];
