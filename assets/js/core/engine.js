// Live Studio Simulation Controller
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
    constructor(canvas, onTick) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.canvas.width = 1080;
      this.canvas.height = 1920;
      this.onTick = onTick;

      this.machineDef = null;
      this.seed = window.TRD.prng.randomSeed();
      this.paused = false;
      this.rafId = null;
      this.lastMs = 0;
      this.accum = 0;
      this.postBreakTimer = 0;

      this.config = Object.assign({}, PHYSICS_PRESETS.heap, {
        preset: 'heap',
        palette: 'gemstone',
        background: 'obsidian',
        machineTheme: 'titanium',
        ballStyle: 'crystal',
        soundPack: 'pop',
        showQuestion: true,
        showCounter: true,
        targetCount: 1000,
        questionText: '',
        channelName: '@TRDASMR',
      });

      this.world = null;
    }

    loadMachine(machineDef, keepSeed = false) {
      this.machineDef = machineDef;
      if (!keepSeed) {
        this.seed = window.TRD.prng.randomSeed();
      }
      // Reset to clean defaults before applying machine's curated defaults
      Object.assign(this.config, {
        splitCount: PHYSICS_PRESETS[this.config.preset || 'heap'].splitCount,
        ballRadius: PHYSICS_PRESETS[this.config.preset || 'heap'].ballRadius,
        pace: PHYSICS_PRESETS[this.config.preset || 'heap'].pace,
        ballStyle: 'crystal',
        palette: 'gemstone',
        background: 'obsidian',
        machineTheme: 'titanium',
        soundPack: 'pop',
        targetCount: 1000,
      });
      if (machineDef.defaults) {
        Object.assign(this.config, machineDef.defaults);
      }
      window.TRD.audio.setPack(this.config.soundPack);
      this.restart(true);
    }

    applyPreset(presetId) {
      const p = PHYSICS_PRESETS[presetId];
      if (!p) return;
      this.config.preset = presetId;
      Object.assign(this.config, p);
      this.restart(true);
    }

    updateConfig(patch, shouldRestart = false) {
      Object.assign(this.config, patch);
      if (patch.soundPack) window.TRD.audio.setPack(patch.soundPack);
      if (this.world) {
        Object.assign(this.world.config, patch);
      }
      if (shouldRestart) {
        this.restart(true);
      }
    }

    restart(keepSeed = true) {
      if (!this.machineDef) return;
      if (!keepSeed) {
        this.seed = window.TRD.prng.randomSeed();
      }
      this.world = new window.TRD.PhysicsWorld(this.machineDef, this.config, this.seed);
      this.postBreakTimer = 0;
      this.accum = 0;
      window.TRD.renderer.renderFrame(this.ctx, this.world, this.config);
      if (this.onTick) this.onTick(this.world, this.seed);
    }

    setPaused(p) {
      this.paused = !!p;
      if (!this.paused) this.lastMs = performance.now();
    }

    start() {
      if (this.rafId) return;
      this.lastMs = performance.now();
      const loop = (now) => {
        this.rafId = requestAnimationFrame(loop);
        if (this.paused || !this.world) return;

        const dt = Math.min(0.05, (now - this.lastMs) / 1000);
        this.lastMs = now;
        this.accum += dt;

        const stepDt = 1 / 60;
        let stepped = false;
        while (this.accum >= stepDt) {
          const evs = this.world.step(stepDt);
          for (let i = 0; i < evs.length; i++) {
            window.TRD.audio.play(evs[i]);
          }
          if (this.world.broken) {
            this.postBreakTimer += stepDt;
            if (this.postBreakTimer > 3.6) {
              this.restart(true);
            }
          }
          this.accum -= stepDt;
          stepped = true;
        }

        if (stepped) {
          window.TRD.renderer.renderFrame(this.ctx, this.world, this.config);
          if (this.onTick) this.onTick(this.world, this.seed);
        }
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  window.TRD = window.TRD || {};
  window.TRD.PHYSICS_PRESETS = PHYSICS_PRESETS;
  window.TRD.StudioEngine = StudioEngine;
})();
