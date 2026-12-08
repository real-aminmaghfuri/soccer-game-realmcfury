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
    // Laga berjalan: SIN unggul 1-0 di menit 34:12, tembakan melambung ke gawang.
    // Bola di udara (z=72) di tengah lintasan tembakan, jauh dari semua pemain,
    // dengan jejak panjang supaya terbaca di contact sheet kecil.
    state.phase = 'play';
    state.score = { home: 1, away: 0 };
    state.clock = 34 * 60 + 12;
    state.excitement = 0.15;
    place(state, 'home', 5, 845, 318);
    place(state, 'home', 4, 692, 408);
    place(state, 'home', 3, 560, 520);
    place(state, 'away', 2, 830, 296);
    place(state, 'away', 4, 640, 296);
    place(state, 'away', 5, 900, 430);
    const mf = playerBy(state, 'home', 4);
    mf.facing = Math.atan2(400 - 408, 900 - 692);
    state.controlled = mf;
    const ball = state.ball;
    ball.owner = null;
    ball.x = 900; ball.y = 400; ball.z = 72;
    ball.vx = 520; ball.vy = -24; ball.vz = 40;
    ball.passTarget = null;
    ball.trail = [
      { x: 700, y: 420, z: 8 }, { x: 740, y: 412, z: 22 },
      { x: 780, y: 405, z: 36 }, { x: 820, y: 398, z: 50 },
      { x: 855, y: 393, z: 62 }, { x: 880, y: 391, z: 68 },
    ];
    return;
  }

  if (name === 'goal') {
    // GOAL! SIN menambah keunggulan jadi 2-1 di menit 67:24, penonton melompat.
    // Bola sudah di dalam jaring kanan, jejak tembakan masih terlihat di belakangnya.
    state.phase = 'goal';
    state.score = { home: 2, away: 1 };
    state.clock = 67 * 60 + 24;
    state.half = 2;
    state.lastScorer = 'home';
    state.goalTimer = 2.4;
    state.excitement = 1;
    place(state, 'home', 5, 1090, 300);
    place(state, 'home', 4, 1020, 420);
    place(state, 'away', 1, FIELD.x + FIELD.w - 26, 400);
    const ball = state.ball;
    ball.owner = null;
    ball.scored = true;
    ball.x = FIELD.x + FIELD.w + 14;
    ball.y = 356;
    ball.z = 0;
    // Kecepatan dipertahankan supaya jejak tembakan ikut tergambar (render
    // hanya menggambar jejak bila bola bergerak >200 px/detik).
    ball.vx = 320; ball.vy = -28; ball.vz = 0;
    ball.trail = [
      { x: 1020, y: 344, z: 0 }, { x: 1052, y: 347, z: 0 },
      { x: 1084, y: 350, z: 0 }, { x: 1116, y: 352, z: 0 },
      { x: 1140, y: 354, z: 0 }, { x: 1162, y: 355, z: 0 },
    ];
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
    // Laga usai: SIN menang 2-1. Bola di ruang terbuka bawah lapangan dengan
    // jejak pendek, digambar ulang di atas overlay gelap supaya bisa ditemukan.
    state.phase = 'fulltime';
    state.score = { home: 2, away: 1 };
    state.clock = MATCH_SECONDS;
    state.half = 2;
    state.excitement = 0.4;
    place(state, 'home', 5, cx + 120, cy - 40);
    place(state, 'away', 5, cx - 140, cy + 60);
    state.ball.owner = null;
    state.ball.x = cx; state.ball.y = cy + 180;
    state.ball.z = 0;
    state.ball.vx = 240; state.ball.vy = -16; state.ball.vz = 0;
    state.ball.trail = [
      { x: cx - 80, y: cy + 186, z: 0 }, { x: cx - 55, y: cy + 184, z: 0 },
      { x: cx - 30, y: cy + 182, z: 0 }, { x: cx - 12, y: cy + 181, z: 0 },
    ];
    return;
  }

  state.phase = 'title';
}
