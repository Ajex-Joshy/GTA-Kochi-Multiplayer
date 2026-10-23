import { clamp, lerp } from '../utils/math.js';

export const RADIO_STATIONS = [
  { id: 'off', name: 'Radio Off', freq: '' },
  { id: 'mango', name: 'Radio Mango', freq: '91.9 FM', genre: 'Kochi Superhits' },
  { id: 'club', name: 'Club FM', freq: '94.3 FM', genre: 'Acoustic Melody' },
  { id: 'gold', name: 'Kochi Gold', freq: '104.2 FM', genre: 'Retro Classics' },
];

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.engineOn = false;
    this.time = 0;
    this.nextHorn = 4;
    this.nextBird = 2;
    this.nextCrow = 7;
    this.voices = [];
    this.radioIndex = 0;
    this.radioStep = 0;
    this.radioTimer = 0;
  }

  /** Must be called from a user gesture. */
  start() {
    if (this.ctx || !this.enabled) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      this.enabled = false;
      return;
    }
    const c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = 0.55;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 5;
    this.master.connect(comp).connect(c.destination);

    this.noiseBuffer = this._noise(2.5, 'white');
    this.brownBuffer = this._noise(4, 'brown');

    // --- city bed
    const bed = c.createBufferSource();
    bed.buffer = this.brownBuffer;
    bed.loop = true;
    const bedFilter = c.createBiquadFilter();
    bedFilter.type = 'lowpass';
    bedFilter.frequency.value = 520;
    this.bedGain = c.createGain();
    this.bedGain.gain.value = 0.16;
    bed.connect(bedFilter).connect(this.bedGain).connect(this.master);
    bed.start();
    // Tyre hiss of traffic in the distance.
    const hiss = c.createBufferSource();
    hiss.buffer = this.noiseBuffer;
    hiss.loop = true;
    const hissFilter = c.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.value = 1500;
    hissFilter.Q.value = 0.5;
    this.hissGain = c.createGain();
    this.hissGain.gain.value = 0.012;
    hiss.connect(hissFilter).connect(this.hissGain).connect(this.master);
    hiss.start();

    // --- engine
    this.eng = {};
    const e = this.eng;
    e.osc1 = c.createOscillator();
    e.osc1.type = 'sawtooth';
    e.osc2 = c.createOscillator();
    e.osc2.type = 'square';
    e.sub = c.createOscillator();
    e.sub.type = 'triangle';
    e.filter = c.createBiquadFilter();
    e.filter.type = 'lowpass';
    e.filter.frequency.value = 500;
    e.filter.Q.value = 1.2;
    e.gain = c.createGain();
    e.gain.gain.value = 0;
    e.g1 = c.createGain();
    e.g1.gain.value = 0.5;
    e.g2 = c.createGain();
    e.g2.gain.value = 0.22;
    e.g3 = c.createGain();
    e.g3.gain.value = 0.55;
    e.osc1.connect(e.g1).connect(e.filter);
    e.osc2.connect(e.g2).connect(e.filter);
    e.sub.connect(e.g3).connect(e.filter);
    // Rattle for two-strokes and diesels.
    e.rough = c.createBufferSource();
    e.rough.buffer = this.noiseBuffer;
    e.rough.loop = true;
    e.roughGain = c.createGain();
    e.roughGain.gain.value = 0;
    e.roughFilter = c.createBiquadFilter();
    e.roughFilter.type = 'bandpass';
    e.roughFilter.frequency.value = 900;
    e.rough.connect(e.roughFilter).connect(e.roughGain).connect(e.filter);
    e.filter.connect(e.gain).connect(this.master);
    e.osc1.start();
    e.osc2.start();
    e.sub.start();
    e.rough.start();

    // Quad-turbo spool whistle for Bugatti Chiron and high-output hypercars
    e.turbo = c.createOscillator();
    e.turbo.type = 'sine';
    e.turboGain = c.createGain();
    e.turboGain.gain.value = 0;
    e.turbo.connect(e.turboGain).connect(this.master);
    e.turbo.start();
    this._prevThrottle = 0;

    // --- wind and tyres
    const wind = c.createBufferSource();
    wind.buffer = this.noiseBuffer;
    wind.loop = true;
    this.windFilter = c.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 600;
    this.windFilter.Q.value = 0.4;
    this.windGain = c.createGain();
    this.windGain.gain.value = 0;
    wind.connect(this.windFilter).connect(this.windGain).connect(this.master);
    wind.start();
    const skid = c.createBufferSource();
    skid.buffer = this.noiseBuffer;
    skid.loop = true;
    this.skidFilter = c.createBiquadFilter();
    this.skidFilter.type = 'bandpass';
    this.skidFilter.frequency.value = 1900;
    this.skidFilter.Q.value = 3.5;
    this.skidGain = c.createGain();
    this.skidGain.gain.value = 0;
    skid.connect(this.skidFilter).connect(this.skidGain).connect(this.master);
    skid.start();

    // --- horn
    this.horn = {};
    const h = this.horn;
    h.a = c.createOscillator();
    h.a.type = 'square';
    h.a.frequency.value = 415;
    h.b = c.createOscillator();
    h.b.type = 'square';
    h.b.frequency.value = 523;
    h.filter = c.createBiquadFilter();
    h.filter.type = 'lowpass';
    h.filter.frequency.value = 2400;
    h.gain = c.createGain();
    h.gain.gain.value = 0;
    h.a.connect(h.filter);
    h.b.connect(h.filter);
    h.filter.connect(h.gain).connect(this.master);
    h.a.start();
    h.b.start();

    // --- passing traffic voices
    for (let i = 0; i < 4; i++) {
      const src = c.createBufferSource();
      src.buffer = this.brownBuffer;
      src.loop = true;
      src.playbackRate.value = 0.8 + i * 0.15;
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 700;
      const g = c.createGain();
      g.gain.value = 0;
      const pan = c.createStereoPanner ? c.createStereoPanner() : null;
      src.connect(f).connect(g);
      if (pan) g.connect(pan).connect(this.master);
      else g.connect(this.master);
      src.start();
      this.voices.push({ g, f, pan });
    }
  }

  _noise(seconds, kind) {
    const c = this.ctx;
    const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else d[i] = w;
    }
    return buf;
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  // ------------------------------------------------------------------- one-shot sounds
  _burst({ freq = 800, q = 1, dur = 0.12, gain = 0.2, type = 'bandpass', sweep = 0, pan = 0 }) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq + sweep), t + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f).connect(g);
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(this.master);
    } else g.connect(this.master);
    src.start(t, Math.random() * 2);
    src.stop(t + dur + 0.05);
  }

  _tone({ freq, freq2 = freq, dur = 0.2, gain = 0.1, type = 'sine', pan = 0, attack = 0.01, delay = 0 }) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    o.connect(g);
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(this.master);
    } else g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  step(strength = 1) {
    this._burst({ freq: 380 + Math.random() * 160, q: 1.4, dur: 0.07, gain: 0.05 * strength, type: 'bandpass' });
  }

  door(close = true) {
    if (close) {
      // Heavy car door slam with rubber damping
      this._burst({ freq: 160, q: 1.1, dur: 0.14, gain: 0.38, type: 'lowpass' });
      setTimeout(() => this._burst({ freq: 1100, q: 3.5, dur: 0.05, gain: 0.09 }), 45);
    } else {
      // Handle latch click
      this._burst({ freq: 1800, q: 4.0, dur: 0.04, gain: 0.08, type: 'bandpass' });
    }
  }

  crash(strength) {
    if (!this.ctx) return;
    const s = clamp(strength / 18, 0.2, 1.4);
    // Heavy metal crumple and chassis impact thud
    this._burst({ freq: 2800, q: 0.6, dur: 0.38 * s + 0.15, gain: 0.6 * s, type: 'lowpass', sweep: -2500 });
    this._burst({ freq: 110, q: 1.2, dur: 0.32, gain: 0.7 * s, type: 'lowpass' });

    // Shattering automotive safety glass crystal scatter
    if (s > 0.35) {
      this._burst({ freq: 6800, q: 4.5, dur: 0.35, gain: 0.22 * s, type: 'highpass', delay: 0.02 });
      this._burst({ freq: 4400, q: 3.2, dur: 0.28, gain: 0.18 * s, type: 'bandpass', delay: 0.05 });
    }

    // High-speed metallic screech & ricocheting spark crackles
    if (s > 0.6) {
      this._burst({ freq: 1400, q: 2.2, dur: 0.45, gain: 0.35 * s, type: 'bandpass', sweep: -800, delay: 0.03 });
      this._burst({ freq: 5200, q: 5.0, dur: 0.40, gain: 0.15 * s, type: 'bandpass', delay: 0.08 });
    }
  }

  launchFire() {
    if (!this.ctx) return;
    // Massive catapult launch exhaust boom + tire hook bite
    this._burst({ freq: 80, q: 1.2, dur: 0.45, gain: 0.65, type: 'lowpass' });
    this._burst({ freq: 260, q: 2.2, dur: 0.28, gain: 0.40, type: 'bandpass' });
    this._burst({ freq: 1700, q: 3.5, dur: 0.25, gain: 0.25, type: 'bandpass' });
    this._tone({ freq: 140, freq2: 40, dur: 0.42, gain: 0.50, type: 'sawtooth' });
  }

  setHorn(on, kind = 'car') {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const h = this.horn;
    if (on) {
      if (kind === 'komban') {
        this._kombanHorn(t);
        return;
      }
      if (kind === 'bus') {
        this._busHorn(t);
        return;
      }
      if (kind === 'ship' || kind === 'boat') {
        this._shipHorn(t);
        return;
      }
      const f = kind === 'auto' ? [680, 860] : kind === 'bike' ? [520, 655] : [415, 523];
      h.a.frequency.setTargetAtTime(f[0], t, 0.005);
      h.b.frequency.setTargetAtTime(f[1], t, 0.005);
      h.gain.gain.setTargetAtTime(kind === 'auto' ? 0.14 : 0.09, t, 0.015);
    } else {
      h.gain.gain.setTargetAtTime(0, t, 0.015);
    }
  }

  _kombanHorn(t) {
    if (this._busHornActive) return;
    this._busHornActive = true;
    // Legendary Kerala Komban Tourist Bus 6-tone melody fanfare air horn
    const notes = [
      { f1: 523.25, f2: 659.25, dur: 0.08, del: 0 },
      { f1: 587.33, f2: 739.99, dur: 0.08, del: 0.09 },
      { f1: 659.25, f2: 830.61, dur: 0.08, del: 0.18 },
      { f1: 783.99, f2: 987.77, dur: 0.12, del: 0.27 },
      { f1: 659.25, f2: 830.61, dur: 0.10, del: 0.40 },
      { f1: 783.99, f2: 1046.50, dur: 0.34, del: 0.51 },
    ];
    for (const n of notes) {
      this._tone({ freq: n.f1, dur: n.dur, gain: 0.09, type: 'sawtooth', delay: n.del, attack: 0.01 });
      this._tone({ freq: n.f2, dur: n.dur, gain: 0.06, type: 'square', delay: n.del, attack: 0.01 });
      this._tone({ freq: n.f1 * 0.5, dur: n.dur, gain: 0.05, type: 'triangle', delay: n.del });
    }
    setTimeout(() => { this._busHornActive = false; }, 860);
  }

  _busHorn(t) {
    if (this._busHornActive) return;
    this._busHornActive = true;
    // Iconic Kerala private bus musical air horn fanfare (4-tone harmonic sequence)
    const notes = [
      { f1: 349.23, f2: 440.00, dur: 0.10, del: 0 },
      { f1: 392.00, f2: 493.88, dur: 0.10, del: 0.11 },
      { f1: 440.00, f2: 554.37, dur: 0.10, del: 0.22 },
      { f1: 523.25, f2: 659.25, dur: 0.26, del: 0.33 },
    ];
    for (const n of notes) {
      this._tone({ freq: n.f1, dur: n.dur, gain: 0.065, type: 'sawtooth', delay: n.del, attack: 0.012 });
      this._tone({ freq: n.f2, dur: n.dur, gain: 0.045, type: 'square', delay: n.del, attack: 0.012 });
      this._tone({ freq: n.f1 * 0.5, dur: n.dur, gain: 0.035, type: 'triangle', delay: n.del });
    }
    setTimeout(() => { this._busHornActive = false; }, 520);
  }

  _shipHorn(t) {
    if (this._busHornActive) return;
    this._busHornActive = true;
    // Deep resonant maritime air horn blast (harmonic double tone: 164Hz & 207Hz)
    this._tone({ freq: 164, freq2: 162, dur: 0.95, gain: 0.16, type: 'sawtooth', attack: 0.04 });
    this._tone({ freq: 207, freq2: 205, dur: 0.95, gain: 0.12, type: 'sawtooth', attack: 0.04 });
    this._tone({ freq: 82, freq2: 81, dur: 1.05, gain: 0.15, type: 'triangle', attack: 0.02 });
    this._burst({ freq: 280, q: 2.5, dur: 0.95, gain: 0.08, type: 'bandpass' });
    setTimeout(() => { this._busHornActive = false; }, 1050);
  }

  conductorWhistle() {
    this._tone({ freq: 2800, freq2: 3200, dur: 0.07, gain: 0.035, type: 'sine', attack: 0.01 });
    this._tone({ freq: 2900, freq2: 3300, dur: 0.11, gain: 0.04, type: 'sine', delay: 0.09, attack: 0.01 });
    this._burst({ freq: 260, q: 1.8, dur: 0.08, gain: 0.22, type: 'lowpass', delay: 0.22 });
    this._burst({ freq: 260, q: 1.8, dur: 0.08, gain: 0.22, type: 'lowpass', delay: 0.35 });
  }

  nextRadioStation() {
    this.radioIndex = ((this.radioIndex || 0) + 1) % RADIO_STATIONS.length;
    const st = RADIO_STATIONS[this.radioIndex];
    if (st.id !== 'off') {
      // FM tuning white noise sweep
      this._burst({ freq: 2800, q: 0.7, dur: 0.16, gain: 0.04, type: 'bandpass' });
    }
    return st;
  }

  _tickRadio(dt) {
    if (!this.radioIndex) return;
    const st = RADIO_STATIONS[this.radioIndex];
    if (!st || st.id === 'off') return;

    this.radioTimer += dt;
    const stepDur = st.id === 'mango' ? 0.13 : st.id === 'club' ? 0.18 : 0.15;
    if (this.radioTimer < stepDur) return;
    this.radioTimer -= stepDur;
    this.radioStep = (this.radioStep + 1) % 16;
    const step = this.radioStep;

    if (st.id === 'mango') {
      // Upbeat Kerala synth-pop
      const lead = [523, 0, 587, 659, 0, 784, 659, 0, 880, 0, 784, 659, 587, 0, 523, 0];
      const bass = [130, 0, 130, 0, 164, 0, 164, 0, 174, 0, 174, 0, 196, 0, 196, 0];
      if (lead[step]) this._tone({ freq: lead[step], dur: 0.1, gain: 0.022, type: 'square', attack: 0.01 });
      if (bass[step]) this._tone({ freq: bass[step], dur: 0.14, gain: 0.035, type: 'triangle' });
      if (step % 4 === 0) this._burst({ freq: 110, q: 1.5, dur: 0.06, gain: 0.045, type: 'lowpass' }); // kick
      if (step % 4 === 2) this._burst({ freq: 1800, q: 2.5, dur: 0.04, gain: 0.02, type: 'bandpass' }); // hat
    } else if (st.id === 'club') {
      // Chill acoustic / flute melody
      const flute = [440, 0, 493, 0, 587, 659, 0, 587, 493, 0, 440, 0, 392, 0, 440, 0];
      const chord = [220, 261, 329];
      if (flute[step]) this._tone({ freq: flute[step], dur: 0.22, gain: 0.025, type: 'sine', attack: 0.04 });
      if (step % 8 === 0) {
        for (const f of chord) this._tone({ freq: f, dur: 0.7, gain: 0.012, type: 'sine', attack: 0.1 });
      }
      if (step % 2 === 1) this._burst({ freq: 2400, q: 3.0, dur: 0.03, gain: 0.012, type: 'bandpass' });
    } else if (st.id === 'gold') {
      // 80s/90s analog synth classics
      const melody = [329, 392, 440, 0, 523, 0, 440, 392, 329, 0, 293, 329, 392, 0, 440, 0];
      if (melody[step]) this._tone({ freq: melody[step], dur: 0.18, gain: 0.024, type: 'sawtooth', attack: 0.02 });
      if (step % 4 === 0) this._tone({ freq: 110, dur: 0.25, gain: 0.03, type: 'sawtooth' });
    }
  }

  engineStartup(vehicle) {
    if (!this.ctx || !vehicle) return;
    const spec = vehicle.spec;
    if (spec?.engine?.quadTurbo) {
      // Thunderous 8.0L W16 quad-turbo starter crank and aggressive throttle blip
      this._burst({ freq: 85, q: 2.0, dur: 0.25, gain: 0.35, type: 'lowpass' });
      this._tone({ freq: 110, freq2: 260, dur: 0.35, gain: 0.18, type: 'sawtooth', delay: 0.15 });
      this._tone({ freq: 55, freq2: 130, dur: 0.45, gain: 0.22, type: 'triangle', delay: 0.15 });
      this._burst({ freq: 3200, q: 3.0, dur: 0.20, gain: 0.08, type: 'bandpass', delay: 0.28 });
    }
  }

  exhaustPop(intensity = 1.0) {
    if (!this.ctx) return;
    this._burst({ freq: 110, q: 3.2, dur: 0.14, gain: 0.32 * intensity, type: 'lowpass' });
    this._burst({ freq: 1600, q: 2.8, dur: 0.08, gain: 0.22 * intensity, type: 'bandpass' });
    this._burst({ freq: 3600, q: 4.2, dur: 0.06, gain: 0.16 * intensity, type: 'highpass', delay: 0.015 });
    if (Math.random() < 0.6) {
      this._burst({ freq: 2200, q: 3.5, dur: 0.07, gain: 0.18 * intensity, type: 'bandpass', delay: 0.06 });
    }
  }

  airbrake(intensity = 1.0) {
    if (!this.ctx) return;
    this._burst({ freq: 850, q: 3.5, dur: 0.22, gain: 0.18 * intensity, type: 'bandpass' });
    this._burst({ freq: 180, q: 1.5, dur: 0.40, gain: 0.28 * intensity, type: 'lowpass' });
    this._burst({ freq: 2400, q: 1.8, dur: 0.35, gain: 0.16 * intensity, type: 'bandpass', delay: 0.05 });
  }

  // ------------------------------------------------------------------------ per frame
  /**
   * @param {number} dt
   * @param {object|null} vehicle the vehicle the player is driving
   * @param {number} throttle 0..1
   * @param {Array} nearby traffic near the listener: [{ dist, pan, speed }]
   */
  update(dt, vehicle, throttle = 0, nearby = []) {
    if (!this.ctx) return;
    this.time += dt;
    const c = this.ctx;
    const t = c.currentTime;
    const e = this.eng;
    if (vehicle) {
      const spec = vehicle.spec;
      const v = Math.abs(vehicle.vf);
      const norm = clamp(v / spec.top, 0, 1);
      // Gearbox: revs climb through each ratio and drop on the shift.
      const gears = spec.gears || 5;
      const g = Math.min(gears - 1, Math.floor(norm * gears));
      const inGear = norm * gears - g;
      const lo = g === 0 ? 0 : 0.42;
      let rpm = lerp(lo, 1, inGear);
      rpm = Math.max(rpm, 0.12 + throttle * 0.18);
      // Bugatti Launch Control Staging: 4,000 RPM rev-limiter holding with turbo whistle
      if (vehicle.launchArmed) {
        rpm = 0.64 + Math.sin(this.time * 28) * 0.04;
      }
      const f = spec.engine.base + spec.engine.range * rpm;
      if (spec.engine.electric) {
        e.osc1.type = 'sine';
        e.osc2.type = 'triangle';
        e.filter.frequency.setTargetAtTime(800 + rpm * 2200, t, 0.05);
        e.roughGain.gain.setTargetAtTime(0.01, t, 0.1);
      } else if (spec.engine.outboard) {
        e.osc1.type = 'sawtooth';
        e.osc2.type = 'square';
        e.filter.frequency.setTargetAtTime(500 + rpm * 1800 + throttle * 900, t, 0.06);
        e.roughGain.gain.setTargetAtTime(0.28, t, 0.1);
      } else {
        e.osc1.type = 'sawtooth';
        e.osc2.type = 'square';
        e.filter.frequency.setTargetAtTime(380 + rpm * 1500 + throttle * 900, t, 0.06);
        e.roughGain.gain.setTargetAtTime(spec.engine.rough ? 0.5 : 0.12, t, 0.1);
      }
      e.osc1.frequency.setTargetAtTime(f, t, 0.04);
      e.osc2.frequency.setTargetAtTime(f * 0.502, t, 0.04);
      e.sub.frequency.setTargetAtTime(f * 0.25, t, 0.04);
      e.gain.gain.setTargetAtTime((spec.engine.electric ? 0.04 : 0.055) + throttle * 0.075 + rpm * 0.03 + (vehicle.launchArmed ? 0.04 : 0), t, 0.08);
      e.roughFilter.frequency.setTargetAtTime(500 + rpm * 900, t, 0.1);

      // Quad-turbo spool whistling and blow-off
      if (spec.engine?.quadTurbo && e.turbo) {
        let turboTarget = 2600 + rpm * 3800 + throttle * 1200;
        let turboVol = (0.008 + throttle * 0.042) * clamp(rpm * 1.3, 0.1, 1);
        if (vehicle.launchArmed) {
          turboTarget = 5200 + (vehicle.launchSpool || 0) * 1200 + Math.sin(this.time * 30) * 150;
          turboVol = 0.052;
        }
        e.turbo.frequency.setTargetAtTime(turboTarget, t, 0.04);
        e.turboGain.gain.setTargetAtTime(turboVol, t, 0.05);

        // Blow-off valve flutter on throttle lift at high boost
        if (this._prevThrottle > 0.55 && throttle < 0.2 && rpm > 0.4) {
          this._burst({ freq: 3100, q: 4.0, dur: 0.12, gain: 0.08, type: 'bandpass' });
          this._tone({ freq: 3400, freq2: 2200, dur: 0.15, gain: 0.035, type: 'sine' });
        }
      } else if (e.turboGain) {
        e.turboGain.gain.setTargetAtTime(0, t, 0.1);
      }
      this._prevThrottle = throttle;

      // Intense high-speed wind roar & sonic buffeting above 150 km/h (up to 420 km/h)
      const hyperWind = clamp((Math.abs(vehicle.vf) * 3.6 - 150) / 270, 0, 1);
      const windVol = (norm * norm * 0.22) + (hyperWind * hyperWind * 0.38);
      this.windGain.gain.setTargetAtTime(windVol, t, 0.12);
      this.windFilter.frequency.setTargetAtTime(400 + norm * 1400 + hyperWind * 1800, t, 0.12);

      // Dynamic tire squeal frequency and modulation based on slip and drift counter-steer
      const skidSlip = clamp(vehicle.slip - 0.20, 0, 1);
      if (this.skidFilter) this.skidFilter.frequency.setTargetAtTime(1700 + skidSlip * 950 + (vehicle.counterSteerAssist || 0) * 350, t, 0.05);
      if (this.skidGain) this.skidGain.gain.setTargetAtTime(skidSlip * 0.18 * (v > 3.0 ? 1 : 0), t, 0.05);
    } else {
      e.gain.gain.setTargetAtTime(0, t, 0.15);
      if (e.turboGain) e.turboGain.gain.setTargetAtTime(0, t, 0.15);
      if (this.windGain) this.windGain.gain.setTargetAtTime(0, t, 0.3);
      if (this.skidGain) this.skidGain.gain.setTargetAtTime(0, t, 0.05);
    }
    this.bedGain.gain.setTargetAtTime(vehicle ? 0.1 : 0.17, t, 0.5);
    if (vehicle) this._tickRadio(dt);

    // Passing traffic.
    for (let i = 0; i < this.voices.length; i++) {
      const voice = this.voices[i];
      const n = nearby[i];
      if (n) {
        const vol = clamp(1 - n.dist / 38, 0, 1) ** 2 * (0.1 + Math.min(0.14, n.speed * 0.01));
        voice.g.gain.setTargetAtTime(vol, t, 0.12);
        voice.f.frequency.setTargetAtTime(420 + n.speed * 45, t, 0.2);
        voice.pan?.pan.setTargetAtTime(clamp(n.pan, -1, 1), t, 0.1);
      } else voice.g.gain.setTargetAtTime(0, t, 0.2);
    }

    // Distant horns - Kochi is never quiet for long.
    this.nextHorn -= dt;
    if (this.nextHorn <= 0) {
      this.nextHorn = 2.5 + Math.random() * 7;
      const base = [392, 440, 523, 620, 700][Math.floor(Math.random() * 5)];
      const pan = Math.random() * 2 - 1;
      const n = Math.random() < 0.5 ? 1 : 2;
      for (let k = 0; k < n; k++) {
        this._tone({ freq: base, dur: 0.16 + Math.random() * 0.22, gain: 0.012 + Math.random() * 0.012, type: 'square', pan, delay: k * 0.3 });
        this._tone({ freq: base * 1.26, dur: 0.16 + Math.random() * 0.2, gain: 0.008, type: 'square', pan, delay: k * 0.3 });
      }
    }
    // Small birds.
    this.nextBird -= dt;
    if (this.nextBird <= 0) {
      this.nextBird = 1.5 + Math.random() * 6;
      const pan = Math.random() * 2 - 1;
      const notes = 2 + Math.floor(Math.random() * 4);
      const f0 = 2600 + Math.random() * 1800;
      for (let k = 0; k < notes; k++) {
        this._tone({ freq: f0 * (1 + Math.random() * 0.2), freq2: f0 * (0.75 + Math.random() * 0.5), dur: 0.07 + Math.random() * 0.06, gain: 0.014, pan, delay: k * (0.09 + Math.random() * 0.05) });
      }
    }
    // Crows.
    this.nextCrow -= dt;
    if (this.nextCrow <= 0) {
      this.nextCrow = 6 + Math.random() * 14;
      const pan = Math.random() * 2 - 1;
      const n = 2 + Math.floor(Math.random() * 3);
      for (let k = 0; k < n; k++) {
        this._tone({ freq: 640, freq2: 470, dur: 0.24, gain: 0.011, type: 'sawtooth', pan, delay: k * 0.34, attack: 0.03 });
      }
    }
  }
}
