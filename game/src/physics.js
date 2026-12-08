// Fisika: gerak pemain, bola (termasuk bola melambung), tabrakan, tiang gawang,
// dan perebutan bola. Tidak tahu apa-apa soal skor atau babak.
import { FIELD, GOAL, BALL_R, PLAYER_R, PASS_SPEED, SHOT_SPEED, SHOT_LIFT } from './config.js';
import { clamp, dist } from './random.js';

export function goalPosts() {
  return [
    { x: FIELD.x, y: GOAL.mouthTop },
    { x: FIELD.x, y: GOAL.mouthBottom },
    { x: FIELD.x + FIELD.w, y: GOAL.mouthTop },
    { x: FIELD.x + FIELD.w, y: GOAL.mouthBottom },
  ];
}

export function clampPlayer(p) {
  p.x = clamp(p.x, FIELD.x + PLAYER_R, FIELD.x + FIELD.w - PLAYER_R);
  p.y = clamp(p.y, FIELD.y + PLAYER_R, FIELD.y + FIELD.h - PLAYER_R);
}

// Gerakkan pemain menuju titik target dengan kecepatan maks `speed`,
// dengan akselerasi yang dihaluskan supaya tidak kaku.
export function moveToward(p, tx, ty, dt, speed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    p.vx *= Math.exp(-6 * dt);
    p.vy *= Math.exp(-6 * dt);
  } else {
    const k = Math.min(1, 8 * dt);
    p.vx += ((dx / d) * speed - p.vx) * k;
    p.vy += ((dy / d) * speed - p.vy) * k;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampPlayer(p);
}

// Dorong pemain yang bertumpuk supaya tidak saling menembus.
export function separatePlayers(players) {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const d = dist(a.x, a.y, b.x, b.y);
      const min = PLAYER_R * 2 - 2;
      if (d < min && d > 0.01) {
        const push = (min - d) / 2;
        const nx = (b.x - a.x) / d;
        const ny = (b.y - a.y) / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
        clampPlayer(a);
        clampPlayer(b);
      }
    }
  }
}

// Tendang bola bebas ke arah titik (tx, ty) dengan kecepatan dan lambungan.
export function kickBall(ball, tx, ty, speed, lift) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.owner = null;
  ball.passTarget = null;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.vz = lift;
  ball.trail.length = 0;
}

// Operan ke rekan setim, dengan sedikit lead mengikuti gerak si penerima.
export function passBall(ball, passer, target) {
  const leadX = target.x + target.vx * 0.22;
  const leadY = target.y + target.vy * 0.22;
  kickBall(ball, leadX, leadY, PASS_SPEED, 26);
  ball.passTarget = target;
}

// Tembakan ke gawang lawan: cepat dan melambung.
export function shootBall(ball, shooter, goalX, goalY) {
  kickBall(ball, goalX, goalY, SHOT_SPEED, SHOT_LIFT);
}

// Tembakan bertenaga (chargeShot): tahan Enter untuk mengisi tenaga 0..1,
// lepas untuk menembak. Makin penuh tenaganya, makin cepat dan makin tinggi
// bola melambung; ketukan singkat (tenaga kecil) meluncur lebih datar dan
// lebih pelan — pemain memilih antara tembakan keras atau tembakan terukur.
export function chargeShot(ball, shooter, goalX, goalY, power) {
  const p = clamp(power, 0, 1);
  const speed = SHOT_SPEED * (0.55 + p * 0.6);
  const lift = SHOT_LIFT * (0.5 + p * 0.8);
  kickBall(ball, goalX, goalY, speed, lift);
}

// Satu langkah fisika bola. Mengembalikan 'home'/'away' saat bola melewati
// garis gawang di dalam mulut gawang, selain itu null.
export function updateBall(ball, dt) {
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + Math.cos(o.facing) * 16;
    ball.y = o.y + Math.sin(o.facing) * 16;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    return null;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 560 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = ball.vz < -70 ? -ball.vz * 0.35 : 0;
    }
  }
  const friction = ball.z > 0 ? Math.exp(-0.25 * dt) : Math.exp(-1.35 * dt);
  ball.vx *= friction;
  ball.vy *= friction;
  if (Math.abs(ball.vx) < 4) ball.vx = 0;
  if (Math.abs(ball.vy) < 4) ball.vy = 0;

  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();

  // Pantul di tiang gawang.
  for (const post of goalPosts()) {
    const d = dist(ball.x, ball.y, post.x, post.y);
    const min = BALL_R + GOAL.postR;
    if (d < min && d > 0.01) {
      const nx = (ball.x - post.x) / d;
      const ny = (ball.y - post.y) / d;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx -= 2 * dot * nx;
        ball.vy -= 2 * dot * ny;
        ball.vx *= 0.7;
        ball.vy *= 0.7;
      }
      ball.x = post.x + nx * min;
      ball.y = post.y + ny * min;
    }
  }

  const inMouth = ball.y > GOAL.mouthTop + 2 && ball.y < GOAL.mouthBottom - 2;
  if (!ball.scored && inMouth) {
    if (ball.x < FIELD.x) return 'away'; // ELA menyerang ke kiri
    if (ball.x > FIELD.x + FIELD.w) return 'home'; // SIN menyerang ke kanan
  }

  // Dinding lapangan di luar mulut gawang; jaring menahan bola di dalam gawang.
  if (inMouth) {
    const leftNet = FIELD.x - GOAL.depth + 4;
    const rightNet = FIELD.x + FIELD.w + GOAL.depth - 4;
    if (ball.x < leftNet) { ball.x = leftNet; ball.vx = 0; }
    if (ball.x > rightNet) { ball.x = rightNet; ball.vx = 0; }
  } else {
    if (ball.x < FIELD.x + BALL_R) { ball.x = FIELD.x + BALL_R; ball.vx = Math.abs(ball.vx) * 0.55; }
    if (ball.x > FIELD.x + FIELD.w - BALL_R) { ball.x = FIELD.x + FIELD.w - BALL_R; ball.vx = -Math.abs(ball.vx) * 0.55; }
  }
  if (ball.y < FIELD.y + BALL_R) { ball.y = FIELD.y + BALL_R; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > FIELD.y + FIELD.h - BALL_R) { ball.y = FIELD.y + FIELD.h - BALL_R; ball.vy = -Math.abs(ball.vy) * 0.55; }
  return null;
}

// Bola bebas yang pelan dan rendah bisa dikuasai pemain terdekat.
// Mengembalikan pemain yang menguasai, atau null.
export function tryCatch(ball, players) {
  if (ball.owner || ball.z > 16) return null;
  const speed = Math.hypot(ball.vx, ball.vy);
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const reach = p.role === 'GK' ? 30 : 24;
    const d = dist(ball.x, ball.y, p.x, p.y);
    if (d < reach && (speed < 480 || ball.passTarget === p) && d < bestD) {
      best = p;
      bestD = d;
    }
  }
  if (!best) return null;
  ball.owner = best;
  ball.passTarget = null;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.z = 0;
  ball.trail.length = 0;
  best.facing = Math.atan2(ball.y - best.y, ball.x - best.x);
  return best;
}
