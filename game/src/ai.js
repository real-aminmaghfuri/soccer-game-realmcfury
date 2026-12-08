// Otak semua pemain yang tidak dikontrol: rekan menjaga formasi dan lari
// support, lawan pressing dan marking, kiper menjaga garis dan diving.
import { FIELD, GOAL, BASE_SPEED } from './config.js';
import { clamp, dist, angleTo } from './random.js';
import { moveToward, passBall, shootBall } from './physics.js';

// Pengali laju dari stamina, rumusnya sama dengan pemain yang dikontrol:
// makin lelah makin pelan, dengan lantai yang sama untuk semua pemain.
function staminaFactor(p) {
  return 0.55 + 0.45 * (p.stamina / 100);
}

function nearestOpponent(state, p) {
  let best = null;
  let bestD = Infinity;
  for (const q of state.players) {
    if (q.team === p.team) continue;
    const d = dist(p.x, p.y, q.x, q.y);
    if (d < bestD) { best = q; bestD = d; }
  }
  return best;
}

function nearestTeammateTo(state, team, x, y, exclude) {
  let best = null;
  let bestD = Infinity;
  for (const q of state.players) {
    if (q.team !== team || q === exclude) continue;
    const d = dist(x, y, q.x, q.y);
    if (d < bestD) { best = q; bestD = d; }
  }
  return best;
}

// Rekan paling terbuka ke arah gawang lawan: sejajar arah serang + jauh dari lawan.
export function bestPassTarget(state, p) {
  const dir = p.team === 'home' ? 1 : -1;
  const goalX = p.team === 'home' ? FIELD.x + FIELD.w : FIELD.x;
  let best = null;
  let bestScore = -Infinity;
  for (const q of state.players) {
    if (q.team !== p.team || q === p) continue;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 50) continue;
    const forward = (dx * dir) / d;
    const opp = nearestOpponent(state, q);
    const openness = opp ? dist(q.x, q.y, opp.x, opp.y) : 200;
    const towardGoal = 1 - dist(q.x, q.y, goalX, FIELD.y + FIELD.h / 2) / 1200;
    const score = forward * 1.4 + Math.min(openness, 220) / 220 + towardGoal - d / 1400;
    if (score > bestScore) { best = q; bestScore = score; }
  }
  return best;
}

function carrierAI(state, p, dt) {
  const home = p.team === 'home';
  const dir = home ? 1 : -1;
  const goalX = home ? FIELD.x + FIELD.w : FIELD.x;
  const goalY = FIELD.y + FIELD.h / 2;

  // Kiper yang menguasai bola langsung membuangnya ke bek.
  if (p.role === 'GK') {
    const mate = bestPassTarget(state, p);
    if (mate) passBall(state.ball, p, mate);
    return;
  }

  const dGoal = dist(p.x, p.y, goalX, goalY);
  if (dGoal < 300) {
    const spread = (p.y < goalY ? -1 : 1) * 34;
    shootBall(state.ball, p, goalX, goalY + spread);
    state.sound.kick();
    return;
  }
  const opp = nearestOpponent(state, p);
  if (opp && dist(p.x, p.y, opp.x, opp.y) < 55) {
    const mate = bestPassTarget(state, p);
    if (mate) {
      passBall(state.ball, p, mate);
      state.sound.kick();
      return;
    }
  }
  // Dribel ke gawang dengan sedikit goyangan lateral.
  const wob = Math.sin(state.t * 2 + p.wobble) * 46;
  const tx = p.x + dir * 130;
  const ty = p.y + (goalY - p.y) * 0.22 + wob * 0.18;
  moveToward(p, tx, ty, dt, BASE_SPEED * 0.95 * staminaFactor(p));
  p.facing = angleTo(p.x, p.y, goalX, goalY);
  p.sprinting = false;
}

function supportAI(state, p, dt) {
  const home = p.team === 'home';
  const atk = home ? 1 : -1;
  const ball = state.ball;
  const tx = clamp(
    p.baseX + (ball.x - p.baseX) * 0.35 + atk * 70,
    FIELD.x + 20, FIELD.x + FIELD.w - 20,
  );
  const ty = clamp(
    p.baseY + (ball.y - p.baseY) * 0.35,
    FIELD.y + 20, FIELD.y + FIELD.h - 20,
  );
  moveToward(p, tx, ty, dt, BASE_SPEED * 0.8 * staminaFactor(p));
  p.facing = angleTo(p.x, p.y, ball.x, ball.y);
  p.sprinting = false;
}

function defendAI(state, p, dt) {
  const carrier = state.ball.owner;
  const home = p.team === 'home';
  const ownGoalX = home ? FIELD.x : FIELD.x + FIELD.w;
  const ownGoalY = FIELD.y + FIELD.h / 2;
  const pressers = state.players
    .filter((q) => q.team === p.team && q.role !== 'GK' && q !== state.controlled)
    .sort((a, b) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b.x, b.y, carrier.x, carrier.y));
  if (pressers[0] === p || pressers[1] === p) {
    // Dua pemain terdekat pressing pembawa bola.
    moveToward(p, carrier.x, carrier.y, dt, BASE_SPEED * 1.08 * staminaFactor(p));
    p.sprinting = true;
  } else {
    // Sisanya menutup ruang di sisi gawang sendiri.
    const tx = (carrier.x + ownGoalX) / 2;
    const ty = (carrier.y + ownGoalY) / 2;
    moveToward(p, tx, ty, dt, BASE_SPEED * 0.82 * staminaFactor(p));
    p.sprinting = false;
  }
  p.facing = angleTo(p.x, p.y, carrier.x, carrier.y);
}

function chaseAI(state, p, dt) {
  const ball = state.ball;
  const chaser = nearestTeammateTo(state, p.team, ball.x, ball.y, null);
  if (chaser === p) {
    moveToward(p, ball.x + ball.vx * 0.2, ball.y + ball.vy * 0.2, dt, BASE_SPEED * 1.05 * staminaFactor(p));
    p.sprinting = true;
  } else {
    supportAI(state, p, dt);
  }
  p.facing = angleTo(p.x, p.y, ball.x, ball.y);
}

function goalkeeperAI(state, p, dt) {
  const home = p.team === 'home';
  const dir = home ? 1 : -1;
  const lineX = home ? FIELD.x + 26 : FIELD.x + FIELD.w - 26;
  const ball = state.ball;
  const ty = clamp(ball.y, GOAL.mouthTop - 34, GOAL.mouthBottom + 34);
  // Diving: bola tembakan cepat menuju gawangnya dan sudah dekat.
  const incoming = ball.owner === null
    && Math.sign(ball.vx) === -dir
    && Math.abs(ball.vx) > 380
    && Math.abs(ball.x - lineX) < 340
    && ball.z < 60;
  if (incoming) {
    moveToward(p, ball.x + ball.vx * 0.12, ball.y + ball.vy * 0.12, dt, BASE_SPEED * 1.9 * staminaFactor(p));
    p.sprinting = true;
  } else {
    moveToward(p, lineX, ty, dt, BASE_SPEED * 0.9 * staminaFactor(p));
    p.sprinting = false;
  }
  p.facing = dir > 0 ? 0 : Math.PI;
}

export function updateAI(state, dt) {
  for (const p of state.players) {
    if (p === state.controlled) continue;
    if (p.role === 'GK') { goalkeeperAI(state, p, dt); continue; }
    if (state.ball.owner === p) { carrierAI(state, p, dt); continue; }
    if (state.ball.owner && state.ball.owner.team === p.team) supportAI(state, p, dt);
    else if (state.ball.owner) defendAI(state, p, dt);
    else chaseAI(state, p, dt);
  }
}
