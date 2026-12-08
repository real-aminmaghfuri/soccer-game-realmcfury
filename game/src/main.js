// Bootstrap + game loop + state machine "Singa Utara vs Elang Selatan".
// Fase: title -> play -> goal -> play ... -> halftime -> play -> fulltime.
import { CANVAS_W, CANVAS_H, FIELD, GOAL, BASE_SPEED, SPRINT_MULT, STAMINA_DRAIN, STAMINA_REGEN, TEAM_HOME, TEAM_AWAY } from './config.js';
import { mulberry32, clamp, dist, angleTo } from './random.js';
import { Input } from './input.js';
import { updateBall, moveToward, kickBall, passBall, shootBall, chargeShot, tryCatch, separatePlayers, clampPlayer } from './physics.js';
import { updateAI, bestPassTarget } from './ai.js';
import { buildTeams, freshBall, resetKickoff, startMatch, applyGoal, updateMatch } from './match.js';
import { render, buildCrowd } from './render.js';
import { SoundBank } from './audio.js';
import { applyShotPreset } from './shotPresets.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10) || 7;

const state = {
  rng: mulberry32(seed),
  phase: 'title',
  paused: false,
  shotMode: false,
  clock: 0,
  half: 1,
  score: { home: 0, away: 0 },
  players: [],
  ball: null,
  controlled: null,
  excitement: 0,
  goalTimer: 0,
  htTimer: 0,
  charge: 0,
  enterHeld: false,
  t: 0,
  lastScorer: 'home',
  lastOwnerTeam: 'home',
  crowd: [],
  ui: { kickoffBtn: null },
  sound: new SoundBank(),
};

state.players = buildTeams(state.rng);
state.ball = freshBall();
state.crowd = buildCrowd(state.rng);
resetKickoff(state, 'home');
state.phase = 'title';

const shot = params.get('shot');
if (shot) applyShotPreset(state, shot, seed);

function nearestHomeToBall() {
  let best = null;
  let bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== 'home') continue;
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

function switchControlled() {
  const next = nearestHomeToBall();
  if (next) state.controlled = next;
}

function controlledStep(dt) {
  const p = state.controlled;
  if (!p) return;
  let dx = 0;
  let dy = 0;
  if (input.down('KeyW', 'ArrowUp')) dy -= 1;
  if (input.down('KeyS', 'ArrowDown')) dy += 1;
  if (input.down('KeyA', 'ArrowLeft')) dx -= 1;
  if (input.down('KeyD', 'ArrowRight')) dx += 1;
  const len = Math.hypot(dx, dy);
  const sprinting = input.down('ShiftLeft', 'ShiftRight') && len > 0 && p.stamina > 1;
  p.sprinting = sprinting;
  if (sprinting) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
  else p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);
  const factor = 0.72 + 0.28 * (p.stamina / 100);
  const speed = BASE_SPEED * (sprinting ? SPRINT_MULT : 1) * factor;
  if (len > 0) {
    p.facing = Math.atan2(dy, dx);
    moveToward(p, p.x + (dx / len) * 60, p.y + (dy / len) * 60, dt, speed);
  } else {
    p.vx *= Math.exp(-8 * dt);
    p.vy *= Math.exp(-8 * dt);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    clampPlayer(p);
  }
}

function tryPassOrShoot(dt) {
  const p = state.controlled;
  const ball = state.ball;
  if (!p || ball.owner !== p) {
    state.charge = 0;
    state.enterHeld = false;
    return;
  }
  const home = p.team === 'home';
  const goalX = home ? FIELD.x + FIELD.w : FIELD.x;
  const goalY = FIELD.y + FIELD.h / 2;
  // Enter (tahan): isi tenaga tembakan (chargeShot) sampai penuh ~0,8 detik;
  // lepas: tembak dengan tenaga itu. Ketukan singkat = tembakan pelan datar.
  if (input.down('Enter')) {
    state.enterHeld = true;
    state.charge = Math.min(1, state.charge + dt / 0.8);
    return;
  }
  if (state.enterHeld) {
    state.enterHeld = false;
    const power = state.charge;
    state.charge = 0;
    const spread = (p.y < goalY ? -1 : 1) * 30;
    chargeShot(ball, p, goalX, goalY + spread, power);
    state.sound.kick();
    return;
  }
  // Spasi / X: oper ke rekan paling searah hadapan (atau arah mouse bila mouse digerakkan).
  if (input.pressed('Space', 'KeyX')) {
    const mate = bestPassTarget(state, p);
    if (mate) {
      passBall(ball, p, mate);
      state.sound.kick();
    }
    return;
  }
  // Klik mouse: oper ke titik yang diklik; klik di mulut gawang lawan = tembak.
  if (input.consumeClick()) {
    const mx = input.mouse.x;
    const my = input.mouse.y;
    const inOppMouth = my > GOAL.mouthTop && my < GOAL.mouthBottom
      && ((home && mx > FIELD.x + FIELD.w - 40) || (!home && mx < FIELD.x + 40));
    if (inOppMouth) {
      shootBall(ball, p, goalX, clamp(my, GOAL.mouthTop + 12, GOAL.mouthBottom - 12));
    } else {
      const tx = clamp(mx, FIELD.x + 10, FIELD.x + FIELD.w - 10);
      const ty = clamp(my, FIELD.y + 10, FIELD.y + FIELD.h - 10);
      // Oper ke titik: cari rekan terdekat titik itu, kalau tidak ada bola mengalir ke titik.
      const mate = state.players
        .filter((q) => q.team === p.team && q !== p)
        .sort((a, b) => dist(a.x, a.y, tx, ty) - dist(b.x, b.y, tx, ty))[0];
      if (mate && dist(mate.x, mate.y, tx, ty) < 130) passBall(ball, p, mate);
      else {
        kickBall(ball, tx, ty, 540, 26);
        ball.passTarget = null;
      }
      state.sound.kick();
    }
  }
}

function stealCheck(dt) {
  const ball = state.ball;
  const carrier = ball.owner;
  if (!carrier || ball.z > 14) return;
  for (const q of state.players) {
    if (q.team === carrier.team) continue;
    if (dist(q.x, q.y, carrier.x, carrier.y) < 20) {
      carrier.steal += dt;
      if (carrier.steal > 0.4) {
        ball.owner = q;
        carrier.steal = 0;
        state.lastOwnerTeam = q.team;
        if (q.team === 'home') state.controlled = q;
        else switchControlled();
        state.sound.kick();
      }
      return;
    }
  }
  carrier.steal = 0;
}

function playStep(dt) {
  controlledStep(dt);
  tryPassOrShoot(dt);
  if (input.pressed('Tab', 'KeyQ')) switchControlled();
  updateAI(state, dt);
  separatePlayers(state.players);
  // Stamina AI: regen saat tidak sprint.
  for (const p of state.players) {
    if (p === state.controlled) continue;
    if (p.sprinting) p.stamina = Math.max(0, p.stamina - STAMINA_DRAIN * dt);
    else p.stamina = Math.min(100, p.stamina + STAMINA_REGEN * dt);
  }
  const scorer = updateBall(state.ball, dt);
  if (scorer) {
    applyGoal(state, scorer);
    state.sound.goal();
    return;
  }
  const caught = tryCatch(state.ball, state.players);
  if (caught) {
    if (caught.team !== state.lastOwnerTeam) {
      state.lastOwnerTeam = caught.team;
      // Pergantian penguasaan: kendali pindah ke pemain terdekat bola.
      switchControlled();
    }
    if (caught.team === 'home' && state.controlled !== caught && state.ball.owner === caught) {
      // Pembawa bola selalu bisa langsung dikontrol.
      state.controlled = caught;
    }
  }
  stealCheck(dt);
  const event = updateMatch(state, dt);
  if (event === 'halftime') state.sound.whistle();
  if (event === 'fulltime') state.sound.longWhistle();
}

function step(dt) {
  state.t += dt;
  state.excitement = Math.max(0, state.excitement - dt * 0.22);

  if (input.pressed('KeyM')) {
    state.sound.muted = !state.sound.muted;
  }
  if (input.pressed('KeyP') && state.phase === 'play') {
    state.paused = !state.paused;
  }

  if (state.phase === 'title') {
    if (input.pressed('Enter')) {
      state.sound.ensure();
      state.sound.click();
      startMatch(state);
      state.sound.whistle();
    } else if (input.consumeClick()) {
      const b = state.ui.kickoffBtn;
      if (b && input.mouse.x >= b.x && input.mouse.x <= b.x + b.w
        && input.mouse.y >= b.y && input.mouse.y <= b.y + b.h) {
        state.sound.ensure();
        state.sound.click();
        startMatch(state);
        state.sound.whistle();
      }
    }
    return;
  }

  if (state.phase === 'fulltime') {
    if (input.pressed('KeyR', 'Enter')) {
      startMatch(state);
      state.sound.whistle();
    }
    return;
  }

  if (state.phase === 'goal' || state.phase === 'halftime') {
    updateBall(state.ball, dt);
    updateMatch(state, dt);
    return;
  }

  if (state.phase === 'play' && !state.paused) playStep(dt);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  // Mode screenshot: frame beku, tidak ada simulasi yang berjalan.
  if (!state.shotMode) step(dt);
  render(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Untuk debug di console browser.
window.__soccer = state;
