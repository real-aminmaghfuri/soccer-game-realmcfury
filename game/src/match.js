// Aturan pertandingan: susunan tim, skor, jam, babak, kickoff, gol, dan akhir laga.
// Tidak menggambar apa pun dan tidak membaca input.
import { FIELD, FORMATION, HALF_SECONDS, MATCH_SECONDS, TIME_SCALE, GOAL_CELEBRATION, HALFTIME_SECONDS } from './config.js';
import { range } from './random.js';

export function freshBall() {
  return {
    x: FIELD.x + FIELD.w / 2, y: FIELD.y + FIELD.h / 2, z: 0,
    vx: 0, vy: 0, vz: 0, owner: null, passTarget: null,
    trail: [], scored: false,
  };
}

// Bangun 10 pemain (5 lawan 5) dari formasi di config.js.
export function buildTeams(rng) {
  const players = [];
  for (const side of ['home', 'away']) {
    FORMATION.forEach((slot, i) => {
      const fx = side === 'home' ? slot.fx : 1 - slot.fx;
      players.push({
        team: side, num: i + 1, role: slot.role,
        x: FIELD.x + fx * FIELD.w, y: FIELD.y + slot.fy * FIELD.h,
        vx: 0, vy: 0,
        baseX: FIELD.x + fx * FIELD.w, baseY: FIELD.y + slot.fy * FIELD.h,
        stamina: 100, sprinting: false,
        facing: side === 'home' ? 0 : Math.PI,
        steal: 0, wobble: range(rng, 0, 6.28),
      });
    });
  }
  return players;
}

export function playerBy(state, team, num) {
  return state.players.find((p) => p.team === team && p.num === num);
}

// Kembalikan semua pemain ke formasi dan letakkan bola di tengah untuk kickoff.
// `kickoffTeam` adalah tim yang memulai (penyerangnya memegang bola).
export function resetKickoff(state, kickoffTeam) {
  for (const p of state.players) {
    p.x = p.baseX + range(state.rng, -6, 6);
    p.y = p.baseY + range(state.rng, -6, 6);
    p.vx = 0; p.vy = 0;
    p.stamina = 100; p.steal = 0; p.sprinting = false;
    p.facing = p.team === 'home' ? 0 : Math.PI;
  }
  state.ball = freshBall();
  const kicker = playerBy(state, kickoffTeam, 5); // penyerang nomor 5
  state.ball.owner = kicker;
  state.lastOwnerTeam = kickoffTeam;
  state.controlled = playerBy(state, 'home', 5);
}

export function startMatch(state) {
  state.score = { home: 0, away: 0 };
  state.clock = 0;
  state.half = 1;
  state.excitement = 0;
  state.goalTimer = 0;
  state.htTimer = 0;
  resetKickoff(state, 'home');
  state.phase = 'play';
}

export function applyGoal(state, scoringTeam) {
  state.score[scoringTeam] += 1;
  state.lastScorer = scoringTeam;
  state.ball.scored = true;
  state.phase = 'goal';
  state.goalTimer = GOAL_CELEBRATION;
  state.excitement = 1;
}

// Jam + transisi babak. Mengembalikan 'halftime' | 'fulltime' | null.
export function updateMatch(state, dt) {
  if (state.phase === 'play') {
    state.clock += dt * TIME_SCALE;
    if (state.clock >= MATCH_SECONDS) {
      state.clock = MATCH_SECONDS;
      state.phase = 'fulltime';
      state.excitement = 0.4;
      return 'fulltime';
    }
    if (state.half === 1 && state.clock >= HALF_SECONDS) {
      state.clock = HALF_SECONDS;
      state.phase = 'halftime';
      state.htTimer = HALFTIME_SECONDS;
      return 'halftime';
    }
    return null;
  }
  if (state.phase === 'goal') {
    state.goalTimer -= dt;
    if (state.goalTimer <= 0) {
      // Tim yang kebobolan memulai lagi.
      resetKickoff(state, state.lastScorer === 'home' ? 'away' : 'home');
      state.phase = 'play';
    }
    return null;
  }
  if (state.phase === 'halftime') {
    state.htTimer -= dt;
    if (state.htTimer <= 0) {
      state.half = 2;
      state.clock = HALF_SECONDS;
      resetKickoff(state, 'away');
      state.phase = 'play';
    }
    return null;
  }
  return null;
}

export function formatClock(seconds) {
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function halfLabel(state) {
  if (state.phase === 'fulltime') return 'FT';
  if (state.phase === 'halftime') return 'HT';
  return state.half === 1 ? '1ST' : '2ND';
}
