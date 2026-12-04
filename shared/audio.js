// Universal Live & Offline Procedural ASMR + Physics SFX Engine
(function () {
  const PENTATONIC = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66];

  function makeNoise(ctx) {
    const len = Math.floor(ctx.sampleRate * 1.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function playEventOnCtx(ctx, dest, noise, ev) {
    const t = Math.max(0, ev.t || 0);
    const pv = 0.94 + Math.random() * 0.12;

    if (ev.type === 'chop') {
      const spd = ev.spd || 0;
      const osc = ctx.createOscillator(), og = ctx.createGain();
      osc.type = 'triangle';
      const f = (185 + spd * 140) * pv;
      osc.frequency.setValueAtTime(f * 1.45, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.52, t + 0.032);
      og.gain.setValueAtTime(0.0001, t);
      og.gain.linearRampToValueAtTime(ev.fin ? 0.34 : 0.42, t + 0.002);
      og.gain.exponentialRampToValueAtTime(0.0001, t + (spd > 0.6 ? 0.024 : 0.045));
      osc.connect(og); og.connect(dest); osc.start(t); osc.stop(t + 0.05);

      const src = ctx.createBufferSource(); src.buffer = noise;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.setValueAtTime((2400 + spd * 2200) * pv, t); bp.Q.value = 2.1;
      const ng = ctx.createGain(), dur = spd > 0.7 ? 0.018 : 0.036;
      ng.gain.setValueAtTime(0.0001, t);
      ng.gain.linearRampToValueAtTime(ev.fin ? 0.42 : 0.30, t + 0.002);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp); bp.connect(ng); ng.connect(dest);
      src.start(t, Math.random() * 0.9, dur + 0.01);
    } else if (ev.type === 'crumble' || ev.type === 'splat') {
      const spd = ev.spd || 0.4;
      const src = ctx.createBufferSource(); src.buffer = noise;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass';
      f.frequency.setValueAtTime(ev.type === 'splat' ? 900 * pv : (spd > 0.5 ? 3600 + Math.random() * 2400 : 750 + Math.random() * 650), t);
      f.Q.value = ev.type === 'splat' ? 1.4 : (spd > 0.5 ? 1.1 : 2.8);
      const g = ctx.createGain(), dur = ev.type === 'splat' ? 0.14 : (spd > 0.5 ? 0.055 : 0.04);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(ev.type === 'splat' ? 0.42 : 0.22, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(dest);
      src.start(t, Math.random() * 0.8, dur + 0.01);
    } else if (ev.type === 'pop') {
      // Crisp Splitworks-style clean bubble/wood pop
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      const base = (ev.freq || (320 + Math.random() * 340)) * pv;
      osc.frequency.setValueAtTime(base * 0.75, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.032);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.32, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.052);
      osc.connect(g); g.connect(dest); osc.start(t); osc.stop(t + 0.056);
    } else if (ev.type === 'marimba' || ev.type === 'note') {
      const idx = Math.abs(Math.floor(ev.note || 0)) % PENTATONIC.length;
      const freq = ev.freq || PENTATONIC[idx];
      const osc = ctx.createOscillator(), osc2 = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc2.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);
      const g2 = ctx.createGain(); g2.gain.value = 0.14;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (ev.dur || 0.26));
      osc.connect(g); osc2.connect(g2); g2.connect(g); g.connect(dest);
      osc.start(t); osc2.start(t); osc.stop(t + (ev.dur || 0.28)); osc2.stop(t + (ev.dur || 0.28));
    } else if (ev.type === 'shatter') {
      // Glass ring break
      for (let k = 0; k < 5; k++) {
        const dt = k * 0.018;
        const src = ctx.createBufferSource(); src.buffer = noise;
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2800 + k * 600;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t + dt);
        g.gain.linearRampToValueAtTime(0.28, t + dt + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.16);
        src.connect(hp); hp.connect(g); g.connect(dest);
        src.start(t + dt, Math.random() * 0.7, 0.18);
      }
    } else if (ev.type === 'whoosh') {
      const src = ctx.createBufferSource(); src.buffer = noise;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
      bp.frequency.setValueAtTime(420, t); bp.frequency.exponentialRampToValueAtTime(1600, t + 0.11); bp.Q.value = 2.0;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.14, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
      src.connect(bp); bp.connect(g); g.connect(dest);
      src.start(t, Math.random() * 0.6, 0.16);
    } else if (ev.type === 'clash') {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(920 * pv, t); osc.frequency.exponentialRampToValueAtTime(340, t + 0.06);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      osc.connect(g); g.connect(dest); osc.start(t); osc.stop(t + 0.08);
    } else if (ev.type === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playEventOnCtx(ctx, dest, noise, { type: 'marimba', freq: f, t: t + i * 0.075, dur: 0.42 });
      });
    }
  }

  class SoundEngine {
    constructor() {
      this.ctx = null; this.master = null; this.streamDest = null; this.noise = null;
      this.muted = false; this.lastByType = {};
    }
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.85;
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 6;
        this.master.connect(comp);
        comp.connect(this.ctx.destination);
        this.streamDest = this.ctx.createMediaStreamDestination();
        comp.connect(this.streamDest);
        this.noise = makeNoise(this.ctx);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.85; }
    getStream() { this.ensure(); return this.streamDest.stream; }
    play(ev) {
      if (this.muted) return;
      const ctx = this.ensure();
      const now = ctx.currentTime;
      const minGap = ev.minGap !== undefined ? ev.minGap : (ev.type === 'pop' ? 0.024 : ev.type === 'chop' ? 0.022 : 0.03);
      if (now - (this.lastByType[ev.type] || 0) < minGap) return;
      this.lastByType[ev.type] = now;
      playEventOnCtx(ctx, this.master, this.noise, Object.assign({}, ev, { t: now }));
    }
  }

  async function renderOfflineAudio(events, durationSec, sampleRate = 48000) {
    if (typeof OfflineAudioContext === 'undefined') return null;
    const len = Math.max(sampleRate * 0.5, Math.ceil(durationSec * sampleRate));
    const off = new OfflineAudioContext(1, len, sampleRate);
    const master = off.createGain(); master.gain.value = 0.85;
    const comp = off.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6;
    master.connect(comp); comp.connect(off.destination);
    const noise = makeNoise(off);
    const last = {};
    for (const ev of events) {
      const gap = ev.minGap !== undefined ? ev.minGap : (ev.type === 'pop' ? 0.022 : ev.type === 'chop' ? 0.020 : 0.028);
      if (ev.t - (last[ev.type] ?? -1) < gap) continue;
      last[ev.type] = ev.t;
      playEventOnCtx(off, master, noise, ev);
    }
    return await off.startRendering();
  }

  window.RS = Object.assign(window.RS || {}, {
    audio: new SoundEngine(),
    renderOfflineAudio,
    PENTATONIC,
  });
})();
