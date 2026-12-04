// High-performance 2D Rigid-Body & Pinch-Crush Physics Engine (2,500+ balls @ 60fps)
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

      // Canonical 1080x1920 vertical video layout
      this.W = 1080;
      this.H = 1920;
      this.CX = 540;
      this.CY = 1080;
      this.R = 424;

      this.time = 0;
      this.simPhase = 0;
      this.speedMult = 1;
      this.substeps = 3;

      this.balls = [];
      this.pops = [];      // visual pop flash rings
      this.sparks = [];    // visual spark particles
      this.cracks = [];    // ring radial stress cracks
      this.shards = [];    // shattered steel ring pieces
      this.audioQueue = []; // audio events emitted during step()

      this.stress = 0;
      this.broken = false;
      this.breakTime = null;
      this.breakCount = 0;
      this.shakeMag = 0;
      this.lastCrackLevel = 0;

      // Gravity vector (can be flipped/rotated by special modes!)
      this.gx = 0;
      this.gy = this.config.gravity;

      // Determine exact burst threshold ("almost" rule: near targetCount!)
      const target = Math.max(120, Math.min(2400, this.config.targetCount || 1000));
      const offsetFrac = 0.015 + this.rng() * 0.065; // 1.5%..8% short (or slight overshoot on 25% of seeds)
      const overshoot = this.rng() < 0.25 ? 1 : -1;
      this.burstThreshold = Math.max(80, Math.round(target * (1 + overshoot * offsetFrac)));
      this.ringHP = 1.0;

      // Spatial hash grid (zero GC allocations per substep)
      this._gridHead = new Int32Array(GRID_CELLS);
      this._gridNext = new Int32Array(MAX_BALLS);

      // Machine custom state
      this.machineState = {};
      if (this.machineDef.init) {
        this.machineDef.init(this);
      }

      // Spawn initial ball(s)
      this.spawnInitial();
    }

    spawnInitial() {
      if (this.machineDef.spawnInitial) {
        this.machineDef.spawnInitial(this);
        return;
      }
      const r = this.config.ballRadius;
      const offsetX = (this.rng() - 0.5) * 90;
      this.addBall(this.CX + offsetX, this.CY - this.R * 0.45, (this.rng() - 0.5) * 140, 60, r, 0);
    }

    addBall(x, y, vx, vy, r, colorIdx, extra) {
      if (this.balls.length >= MAX_BALLS) return null;
      const paletteLen = 6;
      const cIdx = colorIdx != null ? colorIdx % paletteLen : Math.floor(this.rng() * paletteLen);
      const ball = {
        x, y, vx, vy, r,
        colorIdx: cIdx,
        cooldown: 0.12,
        age: 0,
        hp: extra && extra.hp ? extra.hp : 1,
        flash: 1.0,
        // pinch memory timers & contact normals (90ms window + pile compression)
        _mTimer: 0, _mnx: 0, _mny: 0, _mSpd: 0,
        _aTimer: 0, _anx: 0, _any: 0,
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

    emitPop(x, y, r, colorIdx, big) {
      if (this.pops.length < 90) {
        this.pops.push({ x, y, r: r * 0.8, maxR: r * (big ? 3.8 : 2.6), alpha: 0.95, colorIdx });
      }
      const sparkCount = big ? 12 : (this.balls.length > 500 ? 3 : 6);
      for (let i = 0; i < sparkCount; i++) {
        if (this.sparks.length >= 260) break;
        const a = this.rng() * Math.PI * 2;
        const sp = 140 + this.rng() * (big ? 520 : 320);
        this.sparks.push({
          x, y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0.22 + this.rng() * 0.22,
          maxLife: 0.44,
          size: 2.5 + this.rng() * (big ? 4.5 : 3.0),
          colorIdx,
        });
      }
    }

    triggerRingBreak() {
      if (this.broken) return;
      this.broken = true;
      this.breakTime = this.time;
      this.breakCount = this.balls.length;
      this.shakeMag = 22;
      this.emitAudio('shatter', 1.0, 1.0);

      // Fracture halos around the perimeter
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + this.rng() * 0.4;
        const px = this.CX + Math.cos(a) * this.R;
        const py = this.CY + Math.sin(a) * this.R;
        this.emitPop(px, py, 36, i % 6, true);
      }

      // Break steel ring into 14 flying arc shards
      const pieces = 14;
      const step = (Math.PI * 2) / pieces;
      for (let i = 0; i < pieces; i++) {
        const a0 = i * step;
        const a1 = a0 + step * (0.86 + this.rng() * 0.12);
        const mid = (a0 + a1) * 0.5;
        const speed = 260 + this.rng() * 440;
        this.shards.push({
          a0, a1, mid,
          cx: this.CX, cy: this.CY,
          ox: 0, oy: 0,
          vx: Math.cos(mid) * speed,
          vy: Math.sin(mid) * speed - 120,
          rot: 0,
          vrot: (this.rng() - 0.5) * 4.5,
          alpha: 1,
        });
      }

      // Outward explosive impulse on perimeter balls
      for (let i = 0; i < this.balls.length; i++) {
        const b = this.balls[i];
        const dx = b.x - this.CX;
        const dy = b.y - this.CY;
        const d = Math.hypot(dx, dy) || 1;
        if (d > this.R * 0.55) {
          const push = (140 + this.rng() * 340) * ((d / this.R) ** 1.4);
          b.vx += (dx / d) * push;
          b.vy += (dy / d) * push;
        }
      }
    }

    step(frameDt = 1 / 60) {
      this.audioQueue.length = 0;
      const subDt = frameDt / this.substeps;
      const pace = this.config.pace || 0.85;
      const speedup = (this.config.speedup || 0) / 100; // % per second

      // Ramp speed smoothly over time
      this.speedMult = pace * (1 + speedup * this.time);

      for (let s = 0; s < this.substeps; s++) {
        this.time += subDt;
        this.simPhase += subDt * this.speedMult;

        // Allow machine to update internal state & gravity (e.g. gravity flip mode)
        if (this.machineDef.update) {
          this.machineDef.update(this, subDt);
        } else {
          this.gx = 0;
          this.gy = this.config.gravity;
        }

        // Fetch kinematic colliders from the machine for this substep
        const colliders = this.machineDef.getColliders(this);
        this._stepSub(subDt, colliders);
      }

      // Update ring stress & cracks
      if (!this.broken && !this.machineDef.dualChamber) {
        const ratio = this.balls.length / Math.max(1, this.burstThreshold);
        // Also factor area packing density so giant balls can break the ring naturally
        const ballArea = this.balls.reduce((acc, b) => acc + b.r * b.r, 0);
        const chamberArea = this.R * this.R * 0.72;
        const packRatio = ballArea / chamberArea;
        const targetStress = Math.max(ratio, packRatio * 0.92);
        this.stress = Math.max(this.stress, Math.min(1.05, targetStress));

        if (this.stress > 0.52) {
          const crackStep = Math.floor((this.stress - 0.52) * 26);
          if (crackStep > this.lastCrackLevel) {
            this.lastCrackLevel = crackStep;
            const a = this.rng() * Math.PI * 2;
            this.cracks.push({
              angle: a,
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

      // Update visual particles
      this.shakeMag *= 0.86;
      if (this.shakeMag < 0.15) this.shakeMag = 0;

      for (let i = this.pops.length - 1; i >= 0; i--) {
        const p = this.pops[i];
        p.r += (p.maxR - p.r) * 0.28;
        p.alpha -= 0.085;
        if (p.alpha <= 0) this.pops.splice(i, 1);
      }

      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.x += sp.vx * frameDt;
        sp.y += sp.vy * frameDt;
        sp.vy += 420 * frameDt;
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
      const maxSpeed = 1650;

      // 1. Integrate velocities & positions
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
        b.age += dt;
        if (b.cooldown > 0) b.cooldown -= dt;
        if (b.flash > 0) b.flash = Math.max(0, b.flash - dt * 5);

        if (b._mTimer > 0) b._mTimer = Math.max(0, b._mTimer - dt);
        if (b._aTimer > 0) b._aTimer = Math.max(0, b._aTimer - dt);
        b._bPress = 0; b._bnx = 0; b._bny = 0;
      }

      // 2. Ball-ball collisions via O(N) spatial hash grid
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

      const restitutionBall = Math.min(0.92, bounce * 0.85 + 0.12);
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

                  // Track pile compression normals for layered crushing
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

      // 3. Machine kinematic colliders (segments / capsules & circles)
      for (let c = 0; c < colliders.length; c++) {
        const col = colliders[c];
        if (col.type === 'segment') {
          this._collideSegment(col, bounce);
        } else if (col.type === 'circle') {
          this._collideCircle(col, bounce);
        } else if (col.type === 'chamber') {
          this._collideChamber(col, bounce);
        }
      }

      // 4. Outer containment ring (unless broken or custom dual chambers handle it)
      if (!this.broken && !this.machineDef.dualChamber) {
        const CX = this.CX, CY = this.CY, R = this.R;
        const wallBounce = bounce;
        for (let i = 0; i < n; i++) {
          const b = balls[i];
          const dx = b.x - CX;
          const dy = b.y - CY;
          const maxD = R - b.r;
          const dSq = dx * dx + dy * dy;
          if (dSq > maxD * maxD) {
            const d = Math.sqrt(dSq) || 1;
            const nx = -dx / d; // inward normal
            const ny = -dy / d;
            b.x = CX - nx * maxD;
            b.y = CY - ny * maxD;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= (1 + wallBounce) * vn * nx;
              b.vy -= (1 + wallBounce) * vn * ny;
            }
            // Ring wall acts as an anvil for pinch detection
            b._aTimer = 0.11;
            b._anx = nx;
            b._any = ny;
          }
        }
      }

      // 5. Evaluate pinched / crushed balls and spawn splits!
      if (!this.broken) {
        const splitCount = this.config.splitCount || 2;
        const baseCooldown = (this.config.cooldown || 1.0) * 0.34;
        const toAdd = [];

        for (let i = 0; i < n; i++) {
          const b = balls[i];
          if (b.cooldown > 0) continue;

          let crushed = false;
          let escX = 0, escY = -1;

          if (b._mTimer > 0 && b._aTimer > 0) {
            const dot = b._mnx * b._anx + b._mny * b._any;
            if (dot < -0.15) {
              crushed = true;
              escX = -b._mny;
              escY = b._mnx;
              if (this.rng() < 0.5) { escX = -escX; escY = -escY; }
            }
          } else if (b._mTimer > 0 && b._bPress > 0.65) {
            // Crushed by moving machine against packed neighbor balls!
            const blen = Math.hypot(b._bnx, b._bny) || 1;
            const dot = b._mnx * (b._bnx / blen) + b._mny * (b._bny / blen);
            if (dot < -0.18) {
              crushed = true;
              escX = -b._mny;
              escY = b._mnx;
              if (this.rng() < 0.5) { escX = -escX; escY = -escY; }
            }
          } else if (b._mTimer > 0.085 && b._mSpd > (this.config.contactSplit ? 130 : 210)) {
            // Direct high-energy crusher blade/piston strike
            crushed = true;
            escX = b._mnx;
            escY = b._mny;
          }

          if (crushed && (this.balls.length + toAdd.length) < MAX_BALLS) {
            b.cooldown = baseCooldown * (0.85 + this.rng() * 0.35);
            b._mTimer = 0;
            b._aTimer = 0;
            b.flash = 1.0;

            // Giant ball shrinks progressively before turning into regular balls
            const targetR = this.config.ballRadius;
            let spawnR = b.r;
            if (b.r > targetR * 1.25) {
              b.r = Math.max(targetR, b.r * 0.72);
              spawnR = Math.max(targetR, b.r * 0.92);
              this.emitPop(b.x, b.y, b.r * 1.5, b.colorIdx, true);
              this.emitAudio('pop', 0.95);
            } else {
              this.emitPop(b.x, b.y, b.r, b.colorIdx, false);
              this.emitAudio('pop', 0.72);
            }

            // Spawn (splitCount - 1) new daughter balls
            const numNew = splitCount - 1;
            const ejSpeed = 160 + this.rng() * 240;
            b.vx += escX * ejSpeed * 0.7 + (this.rng() - 0.5) * 90;
            b.vy += escY * ejSpeed * 0.7 - 60;

            for (let k = 0; k < numNew; k++) {
              const sign = (k % 2 === 0 ? -1 : 1);
              const spread = (this.rng() - 0.5) * 0.85;
              const ca = Math.cos(spread), sa = Math.sin(spread);
              const dx = (escX * ca - escY * sa) * sign;
              const dy = (escX * sa + escY * ca) * sign;
              const nx = b.x + dx * spawnR * 0.9;
              const ny = b.y + dy * spawnR * 0.9;
              const nextColor = (b.colorIdx + 1 + Math.floor(this.rng() * 5)) % 6;
              toAdd.push({
                x: nx, y: ny,
                vx: dx * ejSpeed + (this.rng() - 0.5) * 110,
                vy: dy * ejSpeed - 70,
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

      // AABB reject for fast performance
      const pad = radius + 90;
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

          // Surface velocity (supports linear + angular pivot velocity if provided)
          let svx = vx, svy = vy;
          if (col.omega && col.px != null) {
            const rx = px - col.px;
            const ry = py - col.py;
            svx += -col.omega * ry;
            svy += col.omega * rx;
          }

          const rvx = b.vx - svx;
          const rvy = b.vy - svy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const rest = role === 'mover' ? Math.max(0.35, bounce) : bounce;
            b.vx -= (1 + rest) * vn * nx;
            b.vy -= (1 + rest) * vn * ny;
          }

          if (role === 'mover') {
            const impactSpd = Math.max(moverSpd, Math.hypot(svx, svy), Math.abs(vn));
            if (b._mTimer > 0.05) {
              const dot = b._mnx * nx + b._mny * ny;
              if (dot < -0.18) {
                b._aTimer = 0.11;
                b._anx = nx;
                b._any = ny;
              }
            }
            b._mTimer = 0.11;
            b._mnx = nx;
            b._mny = ny;
            b._mSpd = impactSpd;
          } else if (role === 'anvil') {
            b._aTimer = 0.11;
            b._anx = nx;
            b._any = ny;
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
            b.vx -= vt * 0.16 * tx;
            b.vy -= vt * 0.16 * ty;
          }

          if (role === 'mover') {
            const impactSpd = Math.max(moverSpd, Math.abs(vn));
            if (b._mTimer > 0.05) {
              const dot = b._mnx * nx + b._mny * ny;
              if (dot < -0.18) {
                b._aTimer = 0.11;
                b._anx = nx;
                b._any = ny;
              }
            }
            b._mTimer = 0.11;
            b._mnx = nx;
            b._mny = ny;
            b._mSpd = impactSpd;
          } else if (role === 'anvil') {
            b._aTimer = 0.11;
            b._anx = nx;
            b._any = ny;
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
          b._aTimer = 0.11;
          b._anx = nx;
          b._any = ny;
        }
      }
    }
  }

  window.TRD = window.TRD || {};
  window.TRD.PhysicsWorld = PhysicsWorld;
})();
