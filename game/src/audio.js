// Suara sintetis WebAudio: tanpa file audio, tanpa jaringan.
// AudioContext baru dibuat saat interaksi pertama (aturan autoplay browser).
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  _tone(freq, dur, type, gain, when = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Tendangan / operan: bunyi pendek.
  kick() {
    this._tone(190, 0.09, 'triangle', 0.25);
  }

  // Peluit: dua tiupan.
  whistle() {
    this._tone(2350, 0.32, 'square', 0.12);
    this._tone(2350, 0.32, 'square', 0.12, 0.38);
  }

  // Peluit panjang akhir laga.
  longWhistle() {
    this._tone(2350, 0.5, 'square', 0.12);
    this._tone(2350, 0.5, 'square', 0.12, 0.55);
    this._tone(2350, 0.9, 'square', 0.14, 1.1);
  }

  // Sorakan gol: nada naik + peluit.
  goal() {
    [523, 659, 784, 1047].forEach((f, i) => this._tone(f, 0.22, 'triangle', 0.2, i * 0.12));
    this.whistle();
  }

  click() {
    this._tone(660, 0.06, 'sine', 0.15);
  }
}
