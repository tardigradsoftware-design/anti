// Strict Realistic 2D Pinch-Crush Physics Engine (2,500+ balls @ 60fps, Zero Phantom Splits)
(function () {
  const MAX_BALLS = 2600;
  const GRID_COLS = 44;
  const GRID_ROWS = 44;
  const GRID_CELLS = GRID_COLS * GRID_ROWS;

  class PhysicsWorld {
    constructor(machineDef, config, seed) {
      this.machineDef = machineDef;
      this.config = Object.assign({}, config);
      this.seed = seed;
      this.rng = window.TRD.prng.create(seed);

      // Canonical 1080x1920 vertical 9:16 coordinate space
      this.W = 1080;
      this.H = 1920;
      this.CX = 540;
      this.CY = 1080;
      this.R = 424;

      this.time = 0;
      this.simPhase = 0;
      this.speedMult = 1;
      this.substeps = 4; // 240Hz substeps for razor-sharp zero-tunneling contact accuracy

      this.balls = [];
      this.pops = [];      // crisp shockwave rings
      this.sparks = [];    // glowing impact sparks / mineral chips
      this.dust = [];      // soft mineral / impact dust puffs
      this.cracks = [];    // steel ring fracture cracks
      this.shards = [];    // flying shattered steel segments
      this.audioQueue = [];

      this.stress = 0;
      this.broken = false;
      this.breakTime = null;
      this.breakCount = 0;
      this.shakeMag = 0;
      this.lastCrackLevel = 0;

      this.gx = 0;
      this.gy = this.config.gravity;

      const target = Math.max(120, Math.min(2400, this.config.targetCount || 1000));
      const offsetFrac = 0.015 + this.rng() * 0.06;
      const overshoot = this.rng() < 0.25 ? 1 : -1;
      this.burstThreshold = Math.max(80, Math.round(target * (1 + overshoot * offsetFrac)));

      this._gridHead = new Int32Array(GRID_CELLS);
      this._gridNext = new Int32Array(MAX_BALLS);

      this.machineState = {};
      if (this.machineDef.init) {
        this.machineDef.init(this);
      }
      this.spawnInitial();
    }

    spawnInitial() {
      if (this.machineDef.spawnInitial) {
        this.machineDef.spawnInitial(this);
        return;
      }
      const r = this.config.ballRadius;
      this.addBall(this.CX + (this.rng() - 0.5) * 80, this.CY - this.R * 0.4, (this.rng() - 0.5) * 120, 60, r, 0);
    }

    addBall(x, y, vx, vy, r, colorIdx, extra) {
      if (this.balls.length >= MAX_BALLS) return null;
      const cIdx = colorIdx != null ? colorIdx % 6 : Math.floor(this.rng() * 6);
      const ball = {
        x, y, vx, vy, r,
        rot: this.rng() * Math.PI * 2,
        vrot: (this.rng() - 0.5) * 6,
        colorIdx: cIdx,
        cooldown: 0.14,
        age: 0,
        flash: 0.85,
        squash: 0,
        squashAng: 0,
        // Tight pinch contact memory (55ms window — strictly requires real opposing surfaces!)
        _mTimer: 0, _mnx: 0, _mny: 0, _mPen: 0, _mSpd: 0,
        _aTimer: 0, _anx: 0, _any: 0, _aPen: 0,
        _bPress: 0, _bnx: 0, _bny: 0,
        _chamber: extra && extra.chamber != null ? extra.chamber : 0,
      };
      this.balls.push(ball);
      return ball;
    }

    emitAudio(type, intensity, pitchBoost) {
      this.audioQueue.push({
        t: this.time,
        type,
        pack: this.config.soundPack || 'pop',
        intensity: intensity ?? 0.7,
        variant: this.rng(),
        pitchBoost: pitchBoost ?? Math.min(1, this.balls.length / Math.max(1, this.burstThreshold)),
      });
    }

    emitPop(x, y, r, colorIdx, big, isStone) {
      if (this.pops.length < 85) {
        this.pops.push({ x, y, r: r * 0.75, maxR: r * (big ? 3.8 : 2.4), alpha: 0.9, colorIdx });
      }
      // Subtle dust puff on heavy crushes or stone material
      if ((big || isStone || this.balls.length < 350) && this.dust.length < 70) {
        this.dust.push({
          x, y,
          vx: (this.rng() - 0.5) * 60,
          vy: -20 - this.rng() * 55,
          r: r * (big ? 1.1 : 0.7),
          maxR: r * (big ? 3.4 : 2.1),
          alpha: isStone ? 0.36 : 0.22,
          isStone: !!isStone,
        });
      }
      const sparkCount = big ? 14 : (this.balls.length > 500 ? 3 : 7);
      for (let i = 0; i < sparkCount; i++) {
        if (this.sparks.length >= 280) break;
        const a = this.rng() * Math.PI * 2;
        const sp = 140 + this.rng() * (big ? 540 : 340);
        this.sparks.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.24 + this.rng() * 0.26,
          maxLife: 0.50,
          size: 2.8 + this.rng() * (big ? 5.2 : 3.4),
          colorIdx,
          chip: isStone || this.config.ballStyle === 'diamond',
          rot: this.rng() * Math.PI * 2,
          vrot: (this.rng() - 0.5) * 14,
        });
      }
    }

    triggerRingBreak() {
      if (this.broken) return;
      this.broken = true;
      this.breakTime = this.time;
      this.breakCount = this.balls.length;
      this.shakeMag = 24;
      this.emitAudio('shatter', 1.0, 1.0);

      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + this.rng() * 0.3;
        this.emitPop(this.CX + Math.cos(a) * this.R, this.CY + Math.sin(a) * this.R, 38, i % 6, true, false);
      }

      const pieces = 14;
      const step = (Math.PI * 2) / pieces;
      for (let i = 0; i < pieces; i++) {
        const a0 = i * step;
        const a1 = a0 + step * (0.86 + this.rng() * 0.12);
        const mid = (a0 + a1) * 0.5;
        const speed = 280 + this.rng() * 440;
        this.shards.push({
          a0, a1, mid,
          cx: this.CX, cy: this.CY,
          ox: 0, oy: 0,
          vx: Math.cos(mid) * speed,
          vy: Math.sin(mid) * speed - 130,
          rot: 0,
          vrot: (this.rng() - 0.5) * 4.5,
          alpha: 1,
        });
      }

      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        const dx = b.x - this.CX;
        const dy = b.y - this.CY;
        const d = Math.hypot(dx, dy) || 1;
        if (d > this.R * 0.5) {
          const push = (160 + this.rng() * 340) * ((d / this.R) ** 1.35);
          b.vx += (dx / d) * push;
          b.vy += (dy / d) * push;
        }
      }
    }

    step(frameDt = 1 / 60) {
      this.audioQueue.length = 0;
      const subDt = frameDt / this.substeps;
      const pace = this.config.pace || 0.85;
      const speedup = (this.config.speedup || 0) / 100;
      this.speedMult = pace * (1 + speedup * this.time);

      for (let s = 0; s < this.substeps; s++) {
        this.time += subDt;
        this.simPhase += subDt * this.speedMult;

        if (this.machineDef.update) {
          this.machineDef.update(this, subDt);
        } else {
          this.gx = 0;
          this.gy = this.config.gravity;
        }

        const colliders = this.machineDef.getColliders(this);
        this._stepSub(subDt, colliders);
      }

      // Ring stress & progressive cracks
      if (!this.broken && !this.machineDef.dualChamber) {
        const ratio = this.balls.length / Math.max(1, this.burstThreshold);
        const ballArea = this.balls.reduce((acc, b) => acc + b.r * b.r, 0);
        const chamberArea = this.R * this.R * 0.72;
        const packRatio = ballArea / chamberArea;
        this.stress = Math.max(this.stress, Math.min(1.05, Math.max(ratio, packRatio * 0.92)));

        if (this.stress > 0.52) {
          const crackStep = Math.floor((this.stress - 0.52) * 26);
          if (crackStep > this.lastCrackLevel) {
            this.lastCrackLevel = crackStep;
            this.cracks.push({
              angle: this.rng() * Math.PI * 2,
              len: 18 + this.rng() * 34,
              branches: this.rng() < 0.6 ? 2 : 1,
              jitter: (this.rng() - 0.5) * 0.35,
            });
            this.shakeMag = Math.max(this.shakeMag, 3 + this.stress * 5);
            this.emitAudio('crack', 0.45 + this.stress * 0.45);
          }
        }

        if (this.balls.length >= this.burstThreshold || packRatio >= 1.08) {
          this.triggerRingBreak();
        }
      }

      this.shakeMag *= 0.86;
      if (this.shakeMag < 0.15) this.shakeMag = 0;

      for (let i = this.pops.length - 1; i >= 0; i--) {
        const p = this.pops[i];
        p.r += (p.maxR - p.r) * 0.28;
        p.alpha -= 0.088;
        if (p.alpha <= 0) this.pops.splice(i, 1);
      }

      for (let i = this.dust.length - 1; i >= 0; i--) {
        const d = this.dust[i];
        d.x += d.vx * frameDt;
        d.y += d.vy * frameDt;
        d.r += (d.maxR - d.r) * 0.12;
        d.alpha -= frameDt * 0.65;
        if (d.alpha <= 0) this.dust.splice(i, 1);
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * frameDt;
        sp.y += sp.vy * frameDt;
        sp.vy += 460 * frameDt;
        sp.rot += sp.vrot * frameDt;
        sp.life -= frameDt;
        if (sp.life <= 0) this.sparks.splice(i, 1);
      }

      if (this.broken) {
        for (let i = 0; i < this.shards.length; i++) {
          const sh = this.shards[i];
          sh.ox += sh.vx * frameDt;
          sh.oy += sh.vy * frameDt;
          sh.vy += 980 * frameDt;
          sh.rot += sh.vrot * frameDt;
          sh.alpha = Math.max(0, sh.alpha - frameDt * 0.35);
        }
      }

      return this.audioQueue;
    }

    _stepSub(dt, colliders) {
      const balls = this.balls;
      const n = balls.length;
      const bounce = this.config.bounce;
      const damping = Math.pow(0.996, dt * 60);
      const maxSpeed = 1600;

      for (let i = 0; i < n; i++) {
        const b = balls[i];
        b.vx = (b.vx + this.gx * dt) * damping;
        b.vy = (b.vy + this.gy * dt) * damping;

        const spSq = b.vx * b.vx + b.vy * b.vy;
        if (spSq > maxSpeed * maxSpeed) {
          const inv = maxSpeed / Math.sqrt(spSq);
          b.vx *= inv;
          b.vy *= inv;
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vrot * dt;
        b.age += dt;
        if (b.cooldown > 0) b.cooldown -= dt;
        if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 6);
        if (b.squash > 0) b.squash = Math.max(0, b.squash - dt * 9);

        if (b._mTimer > 0) b._mTimer = Math.max(0, b._mTimer - dt);
        if (b._aTimer > 0) b._aTimer = Math.max(0, b._aTimer - dt);
        b._bPress = 0; b._bnx = 0; b._bny = 0;
      }

      // O(N) spatial hash ball-ball resolution
      const cellSize = Math.max(24, this.config.ballRadius * 2.25);
      const originX = this.CX - this.R - 140;
      const originY = this.CY - this.R - 140;
      this._gridHead.fill(-1);

      for (let i = 0; i < n; i++) {
        const b = balls[i];
        const cx = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((b.x - originX) / cellSize)));
        const cy = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((b.y - originY) / cellSize)));
        const cell = cy * GRID_COLS + cx;
        this._gridNext[i] = this._gridHead[cell];
        this._gridHead[cell] = i;
      }

      const restitutionBall = Math.min(0.9, bounce * 0.8 + 0.1);
      for (let i = 0; i < n; i++) {
        const a = balls[i];
        const gx0 = Math.max(0, Math.min(GRID_COLS - 1, Math.floor((a.x - originX) / cellSize)));
        const gy0 = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor((a.y - originY) / cellSize)));

        for (let oy = -1; oy <= 1; oy++) {
          const ny = gy0 + oy;
          if (ny < 0 || ny >= GRID_ROWS) continue;
          const rowOff = ny * GRID_COLS;
          for (let ox = -1; ox <= 1; ox++) {
            const nx = gx0 + ox;
            if (nx < 0 || nx >= GRID_COLS) continue;
            let j = this._gridHead[rowOff + nx];
            while (j !== -1) {
              if (j > i) {
                const b = balls[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const minD = a.r + b.r;
                const dSq = dx * dx + dy * dy;
                if (dSq < minD * minD && dSq > 0.0001) {
                  const d = Math.sqrt(dSq);
                  const ux = dx / d;
                  const uy = dy / d;
                  const overlap = (minD - d) * 0.5;
                  a.x -= ux * overlap;
                  a.y -= uy * overlap;
                  b.x += ux * overlap;
                  b.y += uy * overlap;

                  a._bPress += overlap;
                  a._bnx -= ux; a._bny -= uy;
                  b._bPress += overlap;
                  b._bnx += ux; b._bny += uy;

                  const rvx = b.vx - a.vx;
                  const rvy = b.vy - a.vy;
                  const vn = rvx * ux + rvy * uy;
                  if (vn < 0) {
                    const imp = -(1 + restitutionBall) * vn * 0.5;
                    a.vx -= imp * ux;
                    a.vy -= imp * uy;
                    b.vx += imp * ux;
                    b.vy += imp * uy;
                  }
                }
              }
              j = this._gridNext[j];
            }
          }
        }
      }

      // Machine kinematic colliders
      for (let c = 0; c < colliders.length; c++) {
        const col = colliders[c];
        if (col.type === 'segment') this._collideSegment(col, bounce);
        else if (col.type === 'circle') this._collideCircle(col, bounce);
        else if (col.type === 'chamber') this._collideChamber(col, bounce);
      }

      // Outer containment ring
      if (!this.broken && !this.machineDef.dualChamber) {
        const CX = this.CX, CY = this.CY, R = this.R;
        for (let i = 0; i < n; i++) {
          const b = balls[i];
          const dx = b.x - CX;
          const dy = b.y - CY;
          const maxD = R - b.r;
          const dSq = dx * dx + dy * dy;
          if (dSq > maxD * maxD) {
            const d = Math.sqrt(dSq) || 1;
            const nx = -dx / d;
            const ny = -dy / d;
            const pen = d - maxD;
            b.x = CX - nx * maxD;
            b.y = CY - ny * maxD;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= (1 + bounce) * vn * nx;
              b.vy -= (1 + bounce) * vn * ny;
            }
            b._aTimer = 0.055;
            b._anx = nx;
            b._any = ny;
            b._aPen = Math.max(b._aPen, pen);
          }
        }
      }

      // STRICT PINCH-ONLY CRUSH EVALUATION — ZERO FREE-AIR SPLITTING!
      if (!this.broken) {
        const splitCount = this.config.splitCount || 2;
        const baseCooldown = (this.config.cooldown || 1.0) * 0.36;
        const isStone = this.config.ballStyle === 'stone' || this.machineDef.category === 'tas-ve-maden';
        const toAdd = [];

        for (let i = 0; i < n; i++) {
          const b = balls[i];
          if (b.cooldown > 0) continue;

          let crushed = false;
          let escX = 0, escY = -1;

          // Case 1: Physically pinched between moving crusher surface AND anvil / opposing jaw / steel ring wall
          if (b._mTimer > 0 && b._aTimer > 0) {
            const dot = b._mnx * b._anx + b._mny * b._any;
            if (dot < -0.32) {
              crushed = true;
              b.squash = 0.38;
              b.squashAng = Math.atan2(b._mny, b._mnx);
              escX = -b._mny;
              escY = b._mnx;
              if (this.rng() < 0.5) { escX = -escX; escY = -escY; }
            }
          }
          // Case 2: Physically compressed by moving steel surface against a tightly packed pile of neighbor balls
          else if (b._mTimer > 0 && b._bPress > 1.35) {
            const blen = Math.hypot(b._bnx, b._bny) || 1;
            const dot = b._mnx * (b._bnx / blen) + b._mny * (b._bny / blen);
            if (dot < -0.36) {
              crushed = true;
              b.squash = 0.34;
              b.squashAng = Math.atan2(b._mny, b._mnx);
              escX = -b._mny;
              escY = b._mnx;
              if (this.rng() < 0.5) { escX = -escX; escY = -escY; }
            }
          }

          if (crushed && (this.balls.length + toAdd.length) < MAX_BALLS) {
            b.cooldown = baseCooldown * (0.85 + this.rng() * 0.35);
            b._mTimer = 0;
            b._aTimer = 0;
            b._mPen = 0;
            b._aPen = 0;
            b.flash = 1.0;

            const targetR = this.config.ballRadius;
            let spawnR = b.r;
            if (b.r > targetR * 1.25) {
              b.r = Math.max(targetR, b.r * 0.72);
              spawnR = Math.max(targetR, b.r * 0.92);
              this.shakeMag = Math.max(this.shakeMag, 6);
              this.emitPop(b.x, b.y, b.r * 1.6, b.colorIdx, true, isStone);
              this.emitAudio('pop', 0.95);
            } else {
              this.emitPop(b.x, b.y, b.r, b.colorIdx, false, isStone);
              this.emitAudio('pop', 0.72);
            }

            const numNew = splitCount - 1;
            const ejSpeed = 160 + this.rng() * 230;
            b.vx += escX * ejSpeed * 0.65 + (this.rng() - 0.5) * 80;
            b.vy += escY * ejSpeed * 0.65 - 55;

            for (let k = 0; k < numNew; k++) {
              const sign = (k % 2 === 0 ? -1 : 1);
              const spread = (this.rng() - 0.5) * 0.75;
              const ca = Math.cos(spread), sa = Math.sin(spread);
              const dx = (escX * ca - escY * sa) * sign;
              const dy = (escX * sa + escY * ca) * sign;
              const nextColor = (b.colorIdx + 1 + Math.floor(this.rng() * 5)) % 6;
              toAdd.push({
                x: b.x + dx * spawnR * 0.85,
                y: b.y + dy * spawnR * 0.85,
                vx: dx * ejSpeed + (this.rng() - 0.5) * 95,
                vy: dy * ejSpeed - 65,
                r: spawnR,
                colorIdx: nextColor,
                cooldown: baseCooldown * (0.95 + this.rng() * 0.4),
                chamber: b._chamber,
              });
            }
          }
        }

        for (let i = 0; i < toAdd.length; i++) {
          const item = toAdd[i];
          const nb = this.addBall(item.x, item.y, item.vx, item.vy, item.r, item.colorIdx, { chamber: item.chamber });
          if (nb) nb.cooldown = item.cooldown;
        }
      }
    }

    _collideSegment(col, bounce) {
      const { x1, y1, x2, y2, radius = 10, vx = 0, vy = 0, role = 'anvil', chamber } = col;
      const sx = x2 - x1;
      const sy = y2 - y1;
      const lenSq = sx * sx + sy * sy || 1;
      const balls = this.balls;
      const n = balls.length;
      const moverSpd = Math.hypot(vx, vy);

      const pad = radius + 95;
      const minX = Math.min(x1, x2) - pad;
      const maxX = Math.max(x1, x2) + pad;
      const minY = Math.min(y1, y2) - pad;
      const maxY = Math.max(y1, y2) + pad;

      for (let i = 0; i < n; i++) {
        const b = balls[i];
        if (chamber != null && b._chamber !== chamber) continue;
        if (b.x < minX || b.x > maxX || b.y < minY || b.y > maxY) continue;

        let t = ((b.x - x1) * sx + (b.y - y1) * sy) / lenSq;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;

        const px = x1 + sx * t;
        const py = y1 + sy * t;
        const dx = b.x - px;
        const dy = b.y - py;
        const minD = b.r + radius;
        const dSq = dx * dx + dy * dy;

        if (dSq < minD * minD) {
          const d = Math.sqrt(dSq) || 0.001;
          const nx = dx / d;
          const ny = dy / d;
          const pen = minD - d;

          b.x += nx * pen;
          b.y += ny * pen;

          let svx = vx, svy = vy;
          if (col.omega && col.px != null) {
            svx += -col.omega * (py - col.py);
            svy += col.omega * (px - col.px);
          }

          const rvx = b.vx - svx;
          const rvy = b.vy - svy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const rest = role === 'mover' ? Math.max(0.3, bounce) : bounce;
            b.vx -= (1 + rest) * vn * nx;
            b.vy -= (1 + rest) * vn * ny;
            // Realistic spin from tangential rubbing
            const vt = rvx * (-ny) + rvy * nx;
            b.vrot = Math.max(-18, Math.min(18, b.vrot + vt * 0.015));
          }

          // Visible slight squash when hit hard
          if (pen > 1.2) {
            b.squash = Math.max(b.squash, Math.min(0.24, pen * 0.04));
            b.squashAng = Math.atan2(ny, nx);
          }

          if (role === 'mover') {
            const impactSpd = Math.max(moverSpd, Math.hypot(svx, svy), Math.abs(vn));
            // Two opposing movers (e.g. scissor blades / twin gears / chuck jaws / iris / rams)
            if (b._mTimer > 0.01 && (b._mnx * nx + b._mny * ny) < -0.32) {
              b._aTimer = 0.06;
              b._anx = nx;
              b._any = ny;
              b._aPen = pen;
            } else {
              b._mTimer = 0.06;
              b._mnx = nx;
              b._mny = ny;
              b._mPen = pen;
              b._mSpd = impactSpd;
            }
          } else if (role === 'anvil') {
            b._aTimer = 0.06;
            b._anx = nx;
            b._any = ny;
            b._aPen = pen;
          }
        }
      }
    }

    _collideCircle(col, bounce) {
      const { x, y, r, vx = 0, vy = 0, omega = 0, role = 'anvil', chamber } = col;
      const balls = this.balls;
      const n = balls.length;
      const moverSpd = Math.hypot(vx, vy) + Math.abs(omega) * r;

      for (let i = 0; i < n; i++) {
        const b = balls[i];
        if (chamber != null && b._chamber !== chamber) continue;
        const dx = b.x - x;
        const dy = b.y - y;
        const minD = b.r + r;
        const dSq = dx * dx + dy * dy;
        if (dSq < minD * minD) {
          const d = Math.sqrt(dSq) || 0.001;
          const nx = dx / d;
          const ny = dy / d;
          const pen = minD - d;
          b.x = x + nx * minD;
          b.y = y + ny * minD;

          const svx = vx - omega * (ny * r);
          const svy = vy + omega * (nx * r);
          const rvx = b.vx - svx;
          const rvy = b.vy - svy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            b.vx -= (1 + bounce) * vn * nx;
            b.vy -= (1 + bounce) * vn * ny;
          }
          if (omega !== 0) {
            const tx = -ny, ty = nx;
            const vt = rvx * tx + rvy * ty;
            b.vx -= vt * 0.18 * tx;
            b.vy -= vt * 0.18 * ty;
            b.vrot = Math.max(-20, Math.min(20, b.vrot - omega * 1.4));
          }

          if (role === 'mover') {
            const impactSpd = Math.max(moverSpd, Math.abs(vn));
            if (b._mTimer > 0.01 && (b._mnx * nx + b._mny * ny) < -0.32) {
              b._aTimer = 0.06;
              b._anx = nx;
              b._any = ny;
              b._aPen = pen;
            } else {
              b._mTimer = 0.06;
              b._mnx = nx;
              b._mny = ny;
              b._mPen = pen;
              b._mSpd = impactSpd;
            }
          } else if (role === 'anvil') {
            b._aTimer = 0.06;
            b._anx = nx;
            b._any = ny;
            b._aPen = pen;
          }
        }
      }
    }

    _collideChamber(col, bounce) {
      const { cx, cy, r, chamber } = col;
      const balls = this.balls;
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        if (b._chamber !== chamber) continue;
        const dx = b.x - cx;
        const dy = b.y - cy;
        const maxD = r - b.r;
        const dSq = dx * dx + dy * dy;
        if (dSq > maxD * maxD) {
          const d = Math.sqrt(dSq) || 1;
          const nx = -dx / d;
          const ny = -dy / d;
          b.x = cx - nx * maxD;
          b.y = cy - ny * maxD;
          const vn = b.vx * nx + b.vy * ny;
          if (vn < 0) {
            b.vx -= (1 + bounce) * vn * nx;
            b.vy -= (1 + bounce) * vn * ny;
          }
          b._aTimer = 0.055;
          b._anx = nx;
          b._any = ny;
          b._aPen = d - maxD;
        }
      }
    }
  }

  window.TRD = window.TRD || {};
  window.TRD.PhysicsWorld = PhysicsWorld;
})();
