// Preset deterministik untuk screenshot: ?shot=kickoff|play|goal|fulltime|strike (&seed=1)
// mengatur state saat load supaya tangkapan layar stabil dan bisa diulang.
// Dipakai juga oleh mode beku (state.shotMode) agar frame tidak bergerak.
import { FIELD, GOAL, MATCH_SECONDS } from './config.js';
import { buildTeams, playerBy, resetKickoff } from './match.js';
import { mulberry32 } from './random.js';

function place(state, team, num, x, y) {
  const p = playerBy(state, team, num);
  if (p) { p.x = x; p.y = y; p.vx = 0; p.vy = 0; }
  return p;
}

export function applyShotPreset(state, name, seed) {
  const rng = mulberry32(seed || 1);
  state.rng = rng;
  state.players = buildTeams(rng);
  state.score = { home: 0, away: 0 };
  state.clock = 0;
  state.half = 1;
  state.excitement = 0;
  state.goalTimer = 0;
  state.htTimer = 0;
  state.t = 0.6;
  state.paused = false;
  state.shotMode = true;
  resetKickoff(state, 'home');
  const cx = FIELD.x + FIELD.w / 2;
  const cy = FIELD.y + FIELD.h / 2;

  if (name === 'kickoff') {
    state.phase = 'title';
    return;
  }

  if (name === 'play') {
    // Laga berjalan: SIN unggul 1-0 di menit 34:12, bola sedang dioper ke depan.
    state.phase = 'play';
    state.score = { home: 1, away: 0 };
    state.clock = 34 * 60 + 12;
    state.excitement = 0.15;
    place(state, 'home', 5, 845, 318);
    place(state, 'home', 4, 692, 408);
    place(state, 'home', 3, 560, 520);
    place(state, 'away', 2, 762, 352);
    place(state, 'away', 4, 640, 296);
    place(state, 'away', 5, 900, 430);
    const mf = playerBy(state, 'home', 4);
    mf.facing = Math.atan2(318 - 408, 845 - 692);
    state.controlled = mf;
    const ball = state.ball;
    ball.owner = null;
    ball.x = 742; ball.y = 372; ball.z = 0;
    ball.vx = 300; ball.vy = -52; ball.vz = 0;
    ball.passTarget = playerBy(state, 'home', 5);
    ball.trail = [
      { x: 668, y: 392, z: 0 }, { x: 686, y: 387, z: 0 },
      { x: 704, y: 382, z: 0 }, { x: 722, y: 377, z: 0 },
    ];
    return;
  }

  if (name === 'goal') {
    // GOAL! SIN menambah keunggulan jadi 2-1 di menit 67:24, penonton melompat.
    state.phase = 'goal';
    state.score = { home: 2, away: 1 };
    state.clock = 67 * 60 + 24;
    state.half = 2;
    state.lastScorer = 'home';
    state.goalTimer = 2.4;
    state.excitement = 1;
    place(state, 'home', 5, 1090, 330);
    place(state, 'home', 4, 1020, 420);
    place(state, 'away', 1, FIELD.x + FIELD.w - 26, 400);
    const ball = state.ball;
    ball.owner = null;
    ball.scored = true;
    ball.x = FIELD.x + FIELD.w + 14;
    ball.y = 356;
    ball.z = 0;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.trail = [];
    state.controlled = playerBy(state, 'home', 5);
    return;
  }

  if (name === 'strike') {
    // Tembakan melambung: bola tinggi di udara dekat gawang ELA, jejak di belakang.
    state.phase = 'play';
    state.score = { home: 1, away: 0 };
    state.clock = 58 * 60 + 41;
    state.half = 2;
    state.excitement = 0.55;
    place(state, 'home', 5, 900, 330);
    place(state, 'home', 4, 800, 430);
    place(state, 'away', 1, FIELD.x + FIELD.w - 26, 372);
    place(state, 'away', 2, 1010, 300);
    const shooter = playerBy(state, 'home', 5);
    shooter.facing = 0;
    state.controlled = shooter;
    const ball = state.ball;
    ball.owner = null;
    ball.x = 1064; ball.y = 344; ball.z = 96;
    ball.vx = 520; ball.vy = -24; ball.vz = 40;
    ball.trail = [
      { x: 872, y: 372, z: 8 }, { x: 906, y: 366, z: 26 },
      { x: 940, y: 360, z: 46 }, { x: 974, y: 355, z: 64 },
      { x: 1008, y: 350, z: 80 }, { x: 1038, y: 347, z: 90 },
    ];
    return;
  }

  if (name === 'fulltime') {
    // Laga usai: SIN menang 2-1.
    state.phase = 'fulltime';
    state.score = { home: 2, away: 1 };
    state.clock = MATCH_SECONDS;
    state.half = 2;
    state.excitement = 0.4;
    place(state, 'home', 5, cx + 120, cy - 40);
    place(state, 'away', 5, cx - 140, cy + 60);
    state.ball.owner = null;
    state.ball.x = cx; state.ball.y = cy;
    return;
  }

  state.phase = 'title';
}
