// Semua angka penyeimbang game "Singa Utara vs Elang Selatan" tinggal di sini,
// supaya tuning tidak menyebar ke file lain.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// Lapangan (dalam piksel canvas). Tribun penonton mengisi sisa ruang di sekelilingnya.
export const FIELD = { x: 112, y: 92, w: 1056, h: 536 };
export const GOAL = { mouthTop: 290, mouthBottom: 430, depth: 26, postR: 5 };

export const TEAM_HOME = {
  key: 'home', code: 'SIN', name: 'Singa Utara',
  kit: '#d23b3b', kitDark: '#8f1f1f', trim: '#ffffff', gkKit: '#f2b705', attack: 1,
};
export const TEAM_AWAY = {
  key: 'away', code: 'ELA', name: 'Elang Selatan',
  kit: '#2f6fd0', kitDark: '#1c4a8f', trim: '#ffffff', gkKit: '#19b36b', attack: -1,
};

export const PLAYER_R = 13;
export const BALL_R = 9;

export const BASE_SPEED = 168;      // px/detik, pemain lapangan
export const SPRINT_MULT = 1.45;    // pengali saat Shift ditekan
export const STAMINA_DRAIN = 26;    // poin/detik saat sprint
export const STAMINA_REGEN = 13;    // poin/detik saat tidak sprint

export const PASS_SPEED = 540;      // px/detik, operan datar
export const SHOT_SPEED = 800;      // px/detik, tembakan
export const SHOT_LIFT = 175;       // kecepatan awal bola ke atas saat menembak

// Jam pertandingan: 90 menit game dalam ~180 detik nyata (30 detik game per detik nyata).
export const TIME_SCALE = 30;
export const HALF_SECONDS = 2700;   // 45:00
export const MATCH_SECONDS = 5400;  // 90:00
export const GOAL_CELEBRATION = 3.5; // detik nyata banner GOAL! tampil
export const HALFTIME_SECONDS = 4;    // detik nyata jeda babak

// Formasi 5v5: 1 kiper + 2 bek + 1 gelandang + 1 penyerang.
// fx/fy adalah posisi dasar sebagai pecahan lapangan (tuan rumah menyerang ke kanan).
export const FORMATION = [
  { role: 'GK', fx: 0.045, fy: 0.50 },
  { role: 'DF', fx: 0.20, fy: 0.26 },
  { role: 'DF', fx: 0.20, fy: 0.74 },
  { role: 'MF', fx: 0.44, fy: 0.50 },
  { role: 'FW', fx: 0.62, fy: 0.50 },
];
