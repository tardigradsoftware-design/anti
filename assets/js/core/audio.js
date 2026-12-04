// Procedural Web Audio Engine — Real-time + Deterministic OfflineAudioContext Export
// Rule 16: Every sound corresponds to a visible physical hit; clean silence between hits.
(function () {
  const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  const SOUND_PACKS = [
    { id: 'pop', name: 'Klasik Pop' },
    { id: 'stone', name: 'Taş Kırma (ASMR)' },
    { id: 'glass', name: 'Kristal Cam' },
    { id: 'wood', name: 'Ahşap' },
    { id: 'bubble', name: 'Baloncuk' },
    { id: 'bell', name: 'Çan' },
  ];

  // Shared synthesis function works identically on AudioContext and OfflineAudioContext
  function scheduleSound(ctx, dest, ev, time) {
    const pack = ev.pack || 'pop';
    const intensity = Math.min(1, Math.max(0.15, ev.intensity ?? 0.7));
    const variant = ev.variant ?? 0.5;

    if (ev.type === 'shatter') {
      // Heavy metallic ring burst + crisp glass/steel crunch
      const dur = 0.65;
      const bufSize = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        const env = Math.pow(1 - i / bufSize, 1.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, time);
      bp.frequency.exponentialRampToValueAtTime(320, time + dur);
      bp.Q.value = 0.9;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.45, time);
      ng.gain.exponentialRampToValueAtTime(0.001, time + dur);
      noise.connect(bp).connect(ng).connect(dest);
      noise.start(time);

      // Deep sub-bass boom
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(135, time);
      sub.frequency.exponentialRampToValueAtTime(36, time + 0.42);
      sg.gain.setValueAtTime(0.55, time);
      sg.gain.exponentialRampToValueAtTime(0.001, time + 0.45);
      sub.connect(sg).connect(dest);
      sub.start(time);
      sub.stop(time + 0.46);

      // Metallic ring resonance
      [620, 945, 1480].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, time + idx * 0.015);
        osc.frequency.exponentialRampToValueAtTime(f * 0.88, time + 0.35);
        g.gain.setValueAtTime(0.12, time + idx * 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.36);
        osc.connect(g).connect(dest);
        osc.start(time + idx * 0.015);
        osc.stop(time + 0.38);
      });
      return;
    }

    if (ev.type === 'crack') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const f = 900 + variant * 600;
      osc.frequency.setValueAtTime(f, time);
      osc.frequency.exponentialRampToValueAtTime(220, time + 0.055);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 450;
      g.gain.setValueAtTime(0.14 * intensity, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.06);
      osc.connect(hp).connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 0.065);
      return;
    }

    if (ev.type === 'thud') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(105 + variant * 25, time);
      osc.frequency.exponentialRampToValueAtTime(42, time + 0.08);
      g.gain.setValueAtTime(0.18 * intensity, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
      osc.connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 0.095);
      return;
    }

    // Default: 'pop' (ball crush / split)
    if (pack === 'stone') {
      // Crisp rocky mineral crack + granular crunch (100% original procedural ASMR!)
      const dur = 0.068;
      const bufLen = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < bufLen; i++) {
        const env = Math.pow(1 - i / bufLen, 2.4);
        d[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100 + variant * 1400 + (ev.pitchBoost || 0) * 600;
      bp.Q.value = 1.6;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.32 * intensity, time);
      ng.gain.exponentialRampToValueAtTime(0.001, time + dur);
      src.connect(bp).connect(ng).connect(dest);
      src.start(time);

      // Dense rocky body tap
      const tap = ctx.createOscillator();
      const tg = ctx.createGain();
      tap.type = 'triangle';
      const bf = 175 + variant * 140;
      tap.frequency.setValueAtTime(bf * 1.4, time);
      tap.frequency.exponentialRampToValueAtTime(bf * 0.55, time + 0.032);
      tg.gain.setValueAtTime(0.24 * intensity, time);
      tg.gain.exponentialRampToValueAtTime(0.001, time + 0.036);
      tap.connect(tg).connect(dest);
      tap.start(time);
      tap.stop(time + 0.04);
    } else if (pack === 'pop') {
      // Crisp, tactile Splitworks-style dry pop
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const base = 260 + variant * 340 + (ev.pitchBoost || 0) * 260;
      osc.frequency.setValueAtTime(base * 1.65, time);
      osc.frequency.exponentialRampToValueAtTime(base * 0.48, time + 0.042);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.24 * intensity, time + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.048);
      osc.connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 0.052);
    } else if (pack === 'glass') {
      const f = 1400 + variant * 1100 + (ev.pitchBoost || 0) * 500;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(f, time);
      osc2.frequency.setValueAtTime(f * 2.41, time);
      g.gain.setValueAtTime(0.16 * intensity, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.085);
      osc.connect(g);
      osc2.connect(g);
      g.connect(dest);
      osc.start(time);
      osc2.start(time);
      osc.stop(time + 0.09);
      osc2.stop(time + 0.09);
    } else if (pack === 'wood') {
      const f = 420 + variant * 360 + (ev.pitchBoost || 0) * 200;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 1.15, time);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, time + 0.05);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f * 1.2;
      bp.Q.value = 3.5;
      g.gain.setValueAtTime(0.28 * intensity, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
      osc.connect(bp).connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 0.06);
    } else if (pack === 'bubble') {
      const f = 320 + variant * 280 + (ev.pitchBoost || 0) * 240;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.72, time);
      osc.frequency.exponentialRampToValueAtTime(f * 1.95, time + 0.052);
      g.gain.setValueAtTime(0.001, time);
      g.gain.linearRampToValueAtTime(0.22 * intensity, time + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.056);
      osc.connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 0.06);
    } else if (pack === 'bell') {
      const noteIdx = Math.floor((variant * 0.5 + (ev.pitchBoost || 0) * 0.5) * PENTATONIC.length) % PENTATONIC.length;
      const f = PENTATONIC[noteIdx] * (variant > 0.75 ? 1.5 : 1);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, time);
      g.gain.setValueAtTime(0.15 * intensity, time);
      g.gain.exponentialRampToValueAtTime(0.001, time + 0.14);
      osc.connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 0.15);
    }
  }

  class LiveAudioEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.muted = true;
      this.pack = 'pop';
      this._lastPopTime = 0;
      this._popBucketCount = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -12;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.002;
        this.compressor.release.value = 0.08;

        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.85;
        this.compressor.connect(this.master).connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = !!muted;
      if (!this.muted) this.ensureContext();
      if (this.master && this.ctx) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.015);
      }
    }

    setPack(pack) {
      this.pack = pack || 'pop';
    }

    play(ev) {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      if (ev.type === 'pop') {
        // Rate limit dense cascades to <= 35 pops/sec for clean, crisp audio
        if (now - this._lastPopTime < 0.026) return;
        this._lastPopTime = now;
      }
      scheduleSound(ctx, this.compressor, { ...ev, pack: ev.pack || this.pack }, now);
    }

    // Offline render full audio track from recorded simulation events for HD MP4 export
    async renderOfflineTrack(events, durationSec, sampleRate = 48000) {
      const length = Math.max(sampleRate, Math.ceil((durationSec + 0.6) * sampleRate));
      const offCtx = new OfflineAudioContext(2, length, sampleRate);
      const comp = offCtx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 16;
      comp.ratio.value = 5;
      comp.attack.value = 0.002;
      comp.release.value = 0.08;
      const gain = offCtx.createGain();
      gain.gain.value = 0.88;
      comp.connect(gain).connect(offCtx.destination);

      let lastPopT = -1;
      for (let i = 0; i < events.length; i++) {
        const ev = events[i];
        const t = Math.max(0.001, Math.min(durationSec + 0.05, ev.t));
        if (ev.type === 'pop') {
          if (t - lastPopT < 0.022) continue;
          lastPopT = t;
        }
        scheduleSound(offCtx, comp, ev, t);
      }
      return await offCtx.startRendering();
    }
  }

  window.TRD = window.TRD || {};
  window.TRD.audio = new LiveAudioEngine();
  window.TRD.SOUND_PACKS = SOUND_PACKS;
})();
