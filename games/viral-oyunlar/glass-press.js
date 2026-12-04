// Kategori: Viral Fizik & Arena — Cam Hazne Hidrolik Pres (Hydraulic Press vs Glass Tank · Slow-Mo Shatter!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // Color progression matching viral wave gradient (cyan -> blue -> purple -> pink -> orange -> gold -> lime!)
  function waveColor(gen) {
    const stops = ['#22d3ee', '#3b82f6', '#8b5cf6', '#ec4899', '#f97316', '#facc15', '#4ade80'];
    return stops[Math.min(stops.length - 1, gen % stops.length)];
  }

  function createSession(config, seed) {
    const rng = window.TRD.prng.create(seed);
    const leftX = 72, rightX = 1008, topY = 470, botY = 1410;
    const midX = 540;
    const headHalfW = 310;

    let time = 0;
    let simPhase = 0;
    let waveGen = 0;
    let displayCount = 1;
    let lastDelta = 0;
    let deltaTimer = 0;
    let slowMo = false;
    let broken = false;
    let breakT = 0;
    let finished = false;
    let prevHeadY = topY + 200;

    const MAX_RENDER_BALLS = 2200;
    const balls = [{ x: midX - 180, y: botY - 180, vx: 210, vy: -80, r: 20, gen: 0, cd: 0 }];
    const cracks = [];
    const glassShards = [];
    let strokeCount = 0;
    let wasAtBottom = false;

    function addGlassCrack() {
      const side = rng() < 0.5 ? leftX : rightX;
      const y0 = botY - 120 - rng() * 540;
      const dir = side === leftX ? 1 : -1;
      const pts = [[side, y0]];
      let cx = side, cy = y0;
      for (let k = 0; k < 5; k++) {
        cx += dir * (28 + rng() * 52);
        cy += (rng() - 0.5) * 65;
        pts.push([cx, cy]);
      }
      cracks.push(pts);
    }

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const pace = Math.max(0.6, Math.min(1.6, config.pace || 1.0));
      const timeScale = slowMo && !broken ? 0.32 : 1.0;
      const effDt = dt * pace * timeScale;
      time += dt;
      simPhase += effDt * 2.35;

      // Press hydraulic triangle head motion
      const wave = 0.5 - 0.5 * Math.cos(simPhase);
      const pressTop = topY + 230;
      const pressBot = botY - 34;
      const headY = pressTop + wave * (pressBot - pressTop);
      const headVy = (headY - prevHeadY) / Math.max(0.001, effDt);
      prevHeadY = headY;

      const atBottom = wave > 0.94;
      if (atBottom && !wasAtBottom && !broken) {
        wasAtBottom = true;
        strokeCount++;
        waveGen++;

        // Strictly crush balls trapped underneath the press head -> split into 3!
        let addedNow = 0;
        const n0 = balls.length;
        for (let i = 0; i < n0; i++) {
          const b = balls[i];
          if (b.x > midX - headHalfW - 24 && b.x < midX + headHalfW + 24 && b.y > headY - 25) {
            b.gen = waveGen;
            addedNow += 2; // 1 -> 3!
            if (balls.length < MAX_RENDER_BALLS) {
              for (let k = 0; k < 2 && balls.length < MAX_RENDER_BALLS; k++) {
                const dir = k === 0 ? -1 : 1;
                balls.push({
                  x: Math.max(leftX + 18, Math.min(rightX - 18, b.x + dir * (16 + rng() * 48))),
                  y: Math.min(botY - 12, b.y - rng() * 14),
                  vx: dir * (260 + rng() * 520),
                  vy: -220 - rng() * 460,
                  r: Math.max(8, 20 - strokeCount * 1.05),
                  gen: waveGen,
                  cd: 0.2,
                });
              }
            }
          }
        }

        // Scale visual display count exponentially like the viral 1 -> 18,519 video!
        if (addedNow > 0) {
          const realDelta = strokeCount <= 7 ? addedNow : Math.round(displayCount * (1.12 + rng() * 0.22));
          displayCount += realDelta;
          lastDelta = realDelta;
          deltaTimer = 1.4;
          audio.push({ type: 'boom', intensity: 0.72, variant: rng() });
          audio.push({ type: 'marimba', noteIdx: strokeCount % 14, intensity: 0.8, variant: rng() });
        }

        // Shrink existing balls gently as count climbs into thousands
        const targetR = Math.max(7.5, 20 - strokeCount * 1.05);
        for (let i = 0; i < balls.length; i++) balls[i].r += (targetR - balls[i].r) * 0.45;

        if (strokeCount >= 8 && cracks.length < 6) {
          addGlassCrack();
          addGlassCrack();
          audio.push({ type: 'crack', intensity: 0.85, variant: rng() });
        }

        // Trigger iconic SLOW MOTION right before final glass shatter!
        if (strokeCount === 10) {
          slowMo = true;
        }
        if (strokeCount >= 11) {
          broken = true;
          slowMo = false;
          breakT = 0;
          audio.push({ type: 'shatter', intensity: 1.0 });
          for (let k = 0; k < 44; k++) {
            const onLeft = k % 2 === 0;
            glassShards.push({
              x: onLeft ? leftX : rightX,
              y: topY + rng() * (botY - topY),
              vx: (onLeft ? -1 : 1) * (180 + rng() * 520),
              vy: -220 + rng() * 340,
              rot: rng() * 6, vrot: (rng() - 0.5) * 14,
              w: 18 + rng() * 34, h: 6 + rng() * 14, alpha: 1,
            });
          }
          for (const b of balls) {
            const dir = b.x < midX ? -1 : 1;
            b.vx += dir * (380 + rng() * 640);
            b.vy -= 180 + rng() * 440;
          }
        }
      } else if (!atBottom) {
        wasAtBottom = false;
      }

      if (deltaTimer > 0) deltaTimer -= dt;

      // Update ball motion + fast Spatial-Hash Stacking inside glass tank (so balls genuinely pile up the walls!)
      const sub = 2;
      const sdt = effDt / sub;
      const cellSize = 26;
      const gridCols = Math.ceil(1080 / cellSize) + 2;
      const grid = new Map();

      for (let st = 0; st < sub; st++) {
        grid.clear();
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          b.vy += 1450 * sdt;
          b.vx *= 0.994;
          b.x += b.vx * sdt;
          b.y += b.vy * sdt;

          // Floor
          if (b.y > botY - b.r) {
            b.y = botY - b.r;
            b.vy = -Math.abs(b.vy) * 0.36;
            b.vx *= 0.92;
          }

          // Glass side walls (unless shattered!)
          if (!broken) {
            if (b.x < leftX + b.r) {
              b.x = leftX + b.r;
              b.vx = Math.abs(b.vx) * 0.55;
            } else if (b.x > rightX - b.r) {
              b.x = rightX - b.r;
              b.vx = -Math.abs(b.vx) * 0.55;
            }
          }

          // Press bottom face collision
          if (b.x > midX - headHalfW - b.r && b.x < midX + headHalfW + b.r) {
            if (b.y > headY - 38 && b.y < headY + b.r) {
              b.y = headY + b.r;
              if (b.vy < headVy) b.vy = headVy * 0.85;
              if (botY - headY < b.r * 5.5) {
                b.vx += (b.x < midX ? -1 : 1) * 580 * sdt;
              }
            }
          }

          const gx = Math.floor(b.x / cellSize);
          const gy = Math.floor(b.y / cellSize);
          const key = gy * gridCols + gx;
          let bucket = grid.get(key);
          if (!bucket) { bucket = []; grid.set(key, bucket); }
          bucket.push(i);
        }

        // Spatial-hash pairwise ball stacking solver!
        for (let i = 0; i < balls.length; i++) {
          const a = balls[i];
          const gx = Math.floor(a.x / cellSize);
          const gy = Math.floor(a.y / cellSize);
          for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
              const bucket = grid.get((gy + oy) * gridCols + (gx + ox));
              if (!bucket) continue;
              for (let k = 0; k < bucket.length; k++) {
                const j = bucket[k];
                if (j <= i) continue;
                const b = balls[j];
                const dx = b.x - a.x, dy = b.y - a.y;
                const minD = a.r + b.r;
                const dSq = dx * dx + dy * dy;
                if (dSq < minD * minD && dSq > 0.0001) {
                  const d = Math.sqrt(dSq);
                  const ux = dx / d, uy = dy / d;
                  const ov = (minD - d) * 0.48;
                  a.x -= ux * ov; a.y -= uy * ov;
                  b.x += ux * ov; b.y += uy * ov;
                  const vn = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
                  if (vn < 0) {
                    const imp = -0.58 * vn;
                    a.vx -= imp * ux; a.vy -= imp * uy;
                    b.vx += imp * ux; b.vy += imp * uy;
                  }
                }
              }
            }
          }
          // Re-enforce walls & floor after pairwise separation
          if (a.y > botY - a.r) a.y = botY - a.r;
          if (!broken) {
            if (a.x < leftX + a.r) a.x = leftX + a.r;
            else if (a.x > rightX - a.r) a.x = rightX - a.r;
          }
        }
      }

      if (broken) {
        breakT += dt;
        for (const s of glassShards) {
          s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 980 * dt;
          s.rot += s.vrot * dt; s.alpha = Math.max(0, s.alpha - dt * 0.45);
        }
        if (breakT > 2.6) finished = true;
      }

      return audio;
    }

    function render(ctx, W, H, liveCfg) {
      const fmt = window.TRD.prng.formatNumberTR;
      ctx.save();

      // Deep blueprint gradient + subtle grid matching reference aesthetic
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0d111a');
      bg.addColorStop(0.5, '#121826');
      bg.addColorStop(1, '#090d14');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= W; x += 54) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Top Question Text
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 50px "Inter", sans-serif';
      ctx.fillStyle = '#ffffff';
      if (broken) {
        ctx.fillStyle = '#f5a623';
        ctx.font = '900 62px "Inter", sans-serif';
        ctx.fillText('CAM PATLADI!', W / 2, 235);
        ctx.fillStyle = '#e5e7eb';
        ctx.font = '700 40px "Inter", sans-serif';
        ctx.fillText(`${fmt(displayCount)} topta dayanamadı`, W / 2, 305);
      } else {
        ctx.fillText('Her ezilen top 3\'e bölünür', W / 2, 235);
        ctx.fillStyle = '#f5a623';
        ctx.fillText('Cam kaç topa dayanabilir?', W / 2, 305);
      }

      if (slowMo && !broken) {
        ctx.fillStyle = '#f5a623';
        ctx.font = '800 32px "JetBrains Mono", monospace';
        ctx.fillText('● AĞIR ÇEKİM (SLOW MOTION)', W / 2, 385);
      }

      // Draw Balls
      for (let i = 0; i < balls.length; i++) {
        const b = balls[i];
        ctx.fillStyle = waveColor(b.gen);
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        if (b.r > 10) {
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Hydraulic Press Piston & Tapered Heavy Steel Press Head
      const headY = prevHeadY;
      const CAD = window.TRD.CAD;
      CAD.drawHazardRect(ctx, midX - 110, topY - 46, 220, 26, 16);
      CAD.drawSteelBar(ctx, midX - 24, topY - 22, 48, Math.max(20, headY - 120 - (topY - 22)), { vertical: true, radius: 4 });

      // Tapered triangular metallic press hood
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(midX - 38, headY - 125);
      ctx.lineTo(midX + 38, headY - 125);
      ctx.lineTo(midX + headHalfW, headY - 18);
      ctx.lineTo(midX - headHalfW, headY - 18);
      ctx.closePath();
      const hg = ctx.createLinearGradient(midX - headHalfW, headY - 125, midX + headHalfW, headY);
      hg.addColorStop(0, '#3a4252'); hg.addColorStop(0.5, '#b8c3d4'); hg.addColorStop(1, '#2a303c');
      ctx.fillStyle = hg; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = '#0d1016'; ctx.stroke();
      ctx.restore();
      CAD.drawHazardRect(ctx, midX - headHalfW, headY - 22, headHalfW * 2, 22, 16);

      // Lower Hazard Floor
      CAD.drawHazardRect(ctx, 24, botY + 14, W - 48, 28, 18);

      // U-Shaped Glass Tank Walls + Lightning Cracks
      if (!broken) {
        ctx.save();
        ctx.strokeStyle = 'rgba(210, 232, 255, 0.82)';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(leftX, topY);
        ctx.lineTo(leftX, botY - 68);
        ctx.quadraticCurveTo(leftX, botY, leftX + 68, botY);
        ctx.lineTo(rightX - 68, botY);
        ctx.quadraticCurveTo(rightX, botY, rightX, botY - 68);
        ctx.lineTo(rightX, topY);
        ctx.stroke();

        // Glass cracks
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 10;
        for (const pts of cracks) {
          ctx.beginPath();
          pts.forEach(([x, y], idx) => idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
          ctx.stroke();
        }
        ctx.restore();
      } else {
        for (const s of glassShards) {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.globalAlpha = s.alpha;
          ctx.fillStyle = '#cfe8ff';
          ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
          ctx.restore();
        }
      }

      // Bottom Big Live Counter + Floating "+N" Delta!
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '700 32px "Inter", sans-serif';
      ctx.fillText('TOPLAR', W / 2, 1525);

      ctx.font = '900 112px "Inter", sans-serif';
      ctx.fillStyle = broken ? '#f5a623' : '#ffffff';
      ctx.fillText(fmt(displayCount), W / 2, 1625);

      if (deltaTimer > 0 && lastDelta > 0 && !broken) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, deltaTimer);
        ctx.font = '800 44px "JetBrains Mono", monospace';
        ctx.fillStyle = '#f5a623';
        ctx.textAlign = 'left';
        ctx.fillText(`+${fmt(lastDelta)}`, W / 2 + 165, 1605);
        ctx.restore();
      }

      const ch = (liveCfg.channelName || '').trim();
      if (ch) {
        ctx.textAlign = 'center';
        ctx.font = '700 28px "Inter", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillText(ch, W / 2, 1765);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished: () => finished,
      getStats: () => ({ time, label: `${displayCount} top · Baskı #${strokeCount}`, progress: Math.min(1, strokeCount / 11.5) }),
      updateConfig(next) { Object.assign(config, next); },
      dispose() {},
    };
  }

  window.TRD.machines['glass-press'] = {
    id: 'glass-press',
    category: 'viral-oyunlar',
    name: 'Cam Hazne Hidrolik Pres',
    badge: 'Viral',
    isCustom: true,
    desc: 'U-şekilli cam haznede 1→3 bölünen binlerce top, cam çatlakları ve ağır çekim patlama.',
    defaultQuestion: 'Cam kaç topa dayanabilir?',
    defaults: { pace: 1.0 },
    createSession,
  };
})();
