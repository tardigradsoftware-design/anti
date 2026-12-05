// Unified Studio Simulation Controller — Manual Start/Pause + Classic 2D Physics + Custom 2D/3D Scenes
(function () {
  const PHYSICS_PRESETS = {
    heap: {
      name: 'Yığın (Yerçekimi)',
      gravity: 1250,
      bounce: 0.45,
      ballRadius: 13,
      splitCount: 2,
      pace: 0.85,
      speedup: 2.0,
      cooldown: 1.0,
      contactSplit: false,
    },
    float: {
      name: 'Süzülme',
      gravity: 300,
      bounce: 0.82,
      ballRadius: 13,
      splitCount: 2,
      pace: 1.05,
      speedup: 2.5,
      cooldown: 0.9,
      contactSplit: false,
    },
    cruise: {
      name: 'Seyir (Yeni Stil)',
      gravity: 300,
      bounce: 0.94,
      ballRadius: 15,
      splitCount: 3,
      pace: 1.35,
      speedup: 4.0,
      cooldown: 0.95,
      contactSplit: true,
    },
  };

  class StudioEngine {
    constructor(canvas, onTick, onStateChange, onFinished) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.canvas.width = 1080;
      this.canvas.height = 1920;
      this.onTick = onTick;
      this.onStateChange = onStateChange;
      this.onFinished = onFinished;

      this.machineDef = null;
      this.seed = window.TRD.prng.randomSeed();
      // NEVER auto-start until user explicitly presses Başlat!
      this.paused = true;
      this.hasStarted = false;
      this.rafId = null;
      this.lastMs = 0;
      this.accum = 0;
      this.postBreakTimer = 0;

      this.config = Object.assign({}, PHYSICS_PRESETS.heap, {
        preset: 'heap',
        palette: 'gemstone',
        background: 'obsidian',
        bgPattern: 'auto',
        machineTheme: 'titanium',
        ballStyle: 'crystal',
        soundPack: 'pop',
        showQuestion: true,
        showCounter: true,
        targetCount: 1000,
        questionText: '',
        channelName: '@TRDASMR',
        object3d: 'avocado',
        studioTheme: 'rustic-kitchen',
        studioPattern: 'auto',
        studioDecor: 'auto',
        lightMood: 'studio',
        cameraAngle: 'auto',
        knifeStyle: 'chef',
        materialStyle: 'realistic',
        cutDuration: '40s',
        pixelSubject: 'banana',
        cupReveal: false,
      });

      this.world = null;         // for classic PhysicsWorld machines
      this.customSession = null; // for 3D Three.js & custom viral games

      // Refresh paused Frame 0 automatically when an async CC0 GLTF model finishes loading!
      if (window.TRD.THREE_STUDIO && window.TRD.THREE_STUDIO.onModelLoaded) {
        window.TRD.THREE_STUDIO.onModelLoaded(() => {
          if (this.customSession) this.renderCurrentFrame();
        });
      }
    }

    _disposeSession() {
      if (this.customSession && this.customSession.dispose) {
        try { this.customSession.dispose(); } catch (_) {}
      }
      this.customSession = null;
      this.world = null;
    }

    loadMachine(machineDef, keepSeed = false, autoPlay = false) {
      this.machineDef = machineDef;
      if (!keepSeed) {
        this.seed = window.TRD.prng.randomSeed();
      }
      Object.assign(this.config, {
        splitCount: PHYSICS_PRESETS[this.config.preset || 'heap'].splitCount,
        ballRadius: PHYSICS_PRESETS[this.config.preset || 'heap'].ballRadius,
        pace: PHYSICS_PRESETS[this.config.preset || 'heap'].pace,
        gravity: PHYSICS_PRESETS[this.config.preset || 'heap'].gravity,
        bounce: PHYSICS_PRESETS[this.config.preset || 'heap'].bounce,
        ballStyle: 'crystal',
        palette: 'gemstone',
        background: 'obsidian',
        bgPattern: 'auto',
        machineTheme: 'titanium',
        soundPack: 'pop',
        targetCount: 1000,
      });
      if (machineDef.defaults) {
        Object.assign(this.config, machineDef.defaults);
      }
      window.TRD.audio.setPack(this.config.soundPack);

      this.paused = !autoPlay;
      this.hasStarted = !!autoPlay;
      this.restart(true, !autoPlay);
    }

    applyPreset(presetId) {
      const p = PHYSICS_PRESETS[presetId];
      if (!p) return;
      this.config.preset = presetId;
      Object.assign(this.config, p);
      this.restart(true, this.paused);
    }

    updateConfig(patch, shouldRestart = false) {
      Object.assign(this.config, patch);
      if (patch.soundPack) window.TRD.audio.setPack(patch.soundPack);
      if (this.world) Object.assign(this.world.config, patch);
      if (this.customSession && this.customSession.updateConfig) {
        this.customSession.updateConfig(this.config);
      }
      if (shouldRestart) {
        this.restart(true, this.paused);
      } else {
        this.renderCurrentFrame();
      }
    }

    restart(keepSeed = true, stayPaused = false) {
      if (!this.machineDef) return;
      if (!keepSeed) {
        this.seed = window.TRD.prng.randomSeed();
      }
      this._disposeSession();

      if (this.machineDef.isCustom && this.machineDef.createSession) {
        this.customSession = this.machineDef.createSession(Object.assign({}, this.config), this.seed, false);
      } else {
        this.world = new window.TRD.PhysicsWorld(this.machineDef, this.config, this.seed);
      }

      this.postBreakTimer = 0;
      this.accum = 0;
      this.paused = !!stayPaused;
      this.hasStarted = !this.paused;
      this.lastMs = performance.now();

      this.renderCurrentFrame();
      this._notifyState();
      this._emitTick();
    }

    renderCurrentFrame() {
      if (this.customSession) {
        this.customSession.render(this.ctx, 1080, 1920, this.config);
      } else if (this.world) {
        window.TRD.renderer.renderFrame(this.ctx, this.world, this.config);
      }
    }

    setPaused(p) {
      this.paused = !!p;
      if (!this.paused) {
        this.hasStarted = true;
        this.lastMs = performance.now();
      }
      this._notifyState();
    }

    togglePlay() {
      if (this.paused) {
        // If previously finished, cleanly restart on Play
        if ((this.customSession && this.customSession.isFinished && this.customSession.isFinished()) ||
            (this.world && this.world.broken && this.postBreakTimer > 2.4)) {
          this.restart(true, false);
          return;
        }
        this.setPaused(false);
      } else {
        this.setPaused(true);
      }
    }

    _notifyState() {
      if (this.onStateChange) {
        this.onStateChange({ paused: this.paused, hasStarted: this.hasStarted });
      }
    }

    _emitTick() {
      if (!this.onTick) return;
      if (this.customSession) {
        const st = this.customSession.getStats ? this.customSession.getStats() : { time: 0, label: '' };
        this.onTick({ isCustom: true, time: st.time || 0, label: st.label || '' }, this.seed);
      } else if (this.world) {
        this.onTick(this.world, this.seed);
      }
    }

    start() {
      if (this.rafId) return;
      this.lastMs = performance.now();
      const loop = (now) => {
        this.rafId = requestAnimationFrame(loop);
        if (this.paused || (!this.world && !this.customSession)) return;

        const dt = Math.min(0.05, (now - this.lastMs) / 1000);
        this.lastMs = now;
        this.accum += dt;

        const stepDt = 1 / 60;
        let stepped = false;
        while (this.accum >= stepDt) {
          if (this.customSession) {
            const evs = this.customSession.step(stepDt) || [];
            for (let i = 0; i < evs.length; i++) window.TRD.audio.play(evs[i]);
            if (this.customSession.isFinished && this.customSession.isFinished()) {
              this.paused = true;
              this._notifyState();
              this.accum = 0;
              stepped = true;
              if (this.onFinished) this.onFinished();
              break;
            }
          } else if (this.world) {
            const evs = this.world.step(stepDt);
            for (let i = 0; i < evs.length; i++) window.TRD.audio.play(evs[i]);
            if (this.world.broken) {
              this.postBreakTimer += stepDt;
              if (this.postBreakTimer > 2.8) {
                this.paused = true;
                this._notifyState();
                this.accum = 0;
                stepped = true;
                if (this.onFinished) this.onFinished();
                break;
              }
            }
          }
          this.accum -= stepDt;
          stepped = true;
        }

        if (stepped) {
          this.renderCurrentFrame();
          this._emitTick();
        }
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  window.TRD = window.TRD || {};
  window.TRD.PHYSICS_PRESETS = PHYSICS_PRESETS;
  window.TRD.StudioEngine = StudioEngine;
})();
