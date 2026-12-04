// Kategori: Viral Fizik & Arena — Çarklı Fizik Arena (Every Spin Does Something Different!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  const POCKETS = [
    { id: 'circle',   label: '●',     color: '#38bdf8', angle: -Math.PI / 2 },
    { id: 'triangle', label: '▲',     color: '#ec4899', angle: -Math.PI / 4 },
    { id: 'x5',       label: 'x5',    color: '#22c55e', angle:  0 },
    { id: 'small',    label: 'KÜÇÜLT',color: '#38bdf8', angle:  Math.PI / 4 },
    { id: 'skull',    label: '💀',    color: '#ef4444', angle:  Math.PI / 2 },
    { id: 'square',   label: '■',     color: '#f97316', angle:  Math.PI * 3 / 4 },
    { id: 'x20',      label: 'x20',   color: '#facc15', angle:  Math.PI },
    { id: 'big',      label: 'BÜYÜT', color: '#a855f7', angle: -Math.PI * 3 / 4 },
  ];

  const SHAPE_COLORS = ['#ff3b5c', '#f59e0b', '#22c55e', '#38bdf8', '#a855f7', '#ec4899', '#facc15'];

  function createSession(config, seed) {
    const rng = window.TRD.prng.create(seed);
    const CX = 540, CY = 1020, R = 395;

    let time = 0;
    let state = 'spin'; // 'spin' -> 'fire' -> 'retract' -> 'broken'
    let stateT = 0;
    let armAngle = 0;
    let armSpeed = 9.5;
    let targetPocket = 2;
    let armExt = 0; // 0..1 hydraulic ram extension
    let activeBanner = POCKETS[2];
    let lastTickPocket = -1;
    let shockwave = null;
    let broken = false;
    let breakT = 0;
    let finished = false;
    let spinCount = 0;

    // Physics shapes: { x, y, vx, vy, r, shape: 'circle'|'square'|'triangle', color, rot, vrot }
    const shapes = [
      { x: CX + 120, y: CY - 140, vx: -160, vy: 120, r: 24, shape: 'circle', color: '#f59e0b', rot: 0, vrot: 2 },
      { x: CX - 130, y: CY + 110, vx: 140, vy: -150, r: 24, shape: 'square', color: '#ff3b5c', rot: 0.4, vrot: -3 },
    ];
    const sparks = [];

    function pickNextSpin() {
      spinCount++;
      state = 'spin';
      stateT = 0;
      // Curate exciting pacing: build up early, allow skull drama mid-run, huge x20 climax near end!
      if (spinCount === 1) targetPocket = 2; // x5 right away!
      else if (spinCount === 2) targetPocket = 7; // BIG
      else if (spinCount === 3) targetPocket = 5; // square
      else if (spinCount === 5) targetPocket = 6; // x20!
      else if (shapes.length > 260 && rng() < 0.35) targetPocket = 4; // skull blast
      else if (spinCount >= 11) targetPocket = 6; // force massive x20 overflow shatter!
      else targetPocket = Math.floor(rng() * POCKETS.length);

      // Compute smooth angular spin distance (1.5 to 2.5 full revolutions + exact target angle)
      const targetA = POCKETS[targetPocket].angle;
      const curMod = ((armAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const tgtMod = ((targetA % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let delta = tgtMod - curMod;
      if (delta < 0) delta += Math.PI * 2;
      armSpeed = (Math.PI * 2 * (1 + Math.floor(rng() * 2)) + delta) / 1.15;
    }

    pickNextSpin();

    function spawnSparks(x, y, col, count = 12) {
      for (let i = 0; i < count; i++) {
        if (sparks.length > 220) break;
        const a = rng() * Math.PI * 2;
        const sp = 140 + rng() * 440;
        sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, color: col, sz: 4 + rng() * 5 });
      }
    }

    function executePocket(pocket, audio) {
      activeBanner = pocket;
      const a = pocket.angle;
      const px = CX + Math.cos(a) * (R * 0.72);
      const py = CY + Math.sin(a) * (R * 0.72);
      audio.push({ type: 'boom', intensity: 0.9, variant: rng() });
      spawnSparks(px, py, pocket.color, 20);

      const MAX_SHAPES = 560;
      if (pocket.id === 'circle' || pocket.id === 'square' || pocket.id === 'triangle') {
        const count = 8;
        const col = SHAPE_COLORS[Math.floor(rng() * SHAPE_COLORS.length)];
        for (let i = 0; i < count && shapes.length < MAX_SHAPES; i++) {
          const sa = a + Math.PI + (rng() - 0.5) * 1.1;
          const sp = 220 + rng() * 340;
          shapes.push({
            x: px + (rng() - 0.5) * 35, y: py + (rng() - 0.5) * 35,
            vx: Math.cos(sa) * sp, vy: Math.sin(sa) * sp,
            r: 22 + rng() * 10, shape: pocket.id, color: col,
            rot: rng() * 6, vrot: (rng() - 0.5) * 6,
          });
        }
      } else if (pocket.id === 'x5' || pocket.id === 'x20') {
        const mult = pocket.id === 'x20' ? 20 : 5;
        const addCount = Math.min(mult * 3, Math.max(mult, Math.min(180, shapes.length * (mult === 20 ? 3 : 1))));
        const col = SHAPE_COLORS[Math.floor(rng() * SHAPE_COLORS.length)];
        const shp = ['circle', 'square', 'triangle'][Math.floor(rng() * 3)];
        for (let i = 0; i < addCount && shapes.length < MAX_SHAPES; i++) {
          const sa = a + Math.PI + (rng() - 0.5) * 1.3;
          const sp = 240 + rng() * 440;
          shapes.push({
            x: px + (rng() - 0.5) * 50, y: py + (rng() - 0.5) * 50,
            vx: Math.cos(sa) * sp, vy: Math.sin(sa) * sp,
            r: 18 + rng() * 9, shape: shp, color: col,
            rot: rng() * 6, vrot: (rng() - 0.5) * 7,
          });
        }
      } else if (pocket.id === 'big') {
        for (let i = 0; i < shapes.length; i++) {
          shapes[i].r = Math.min(62, shapes[i].r * 1.42);
        }
      } else if (pocket.id === 'small') {
        for (let i = 0; i < shapes.length; i++) {
          shapes[i].r = Math.max(13, shapes[i].r * 0.72);
        }
      } else if (pocket.id === 'skull') {
        shockwave = { x: px, y: py, r: 30, maxR: 320, alpha: 1.0, color: '#ef4444' };
        for (let i = shapes.length - 1; i >= 0; i--) {
          if (Math.hypot(shapes[i].x - px, shapes[i].y - py) < 280 && shapes.length > 4) {
            spawnSparks(shapes[i].x, shapes[i].y, shapes[i].color, 4);
            shapes.splice(i, 1);
          }
        }
      }

      // Check area overflow -> SHATTER THE OCTAGON ARENA!
      const totalArea = shapes.reduce((acc, s) => acc + Math.PI * s.r * s.r, 0);
      if (totalArea > Math.PI * R * R * 0.68 || shapes.length >= 460) {
        broken = true;
        state = 'broken';
        breakT = 0;
        shockwave = { x: CX, y: CY, r: 60, maxR: 620, alpha: 1.0, color: '#ffffff' };
        audio.push({ type: 'shatter', intensity: 1.0 });
        for (const s of shapes) {
          const dx = s.x - CX, dy = s.y - CY;
          const d = Math.hypot(dx, dy) || 1;
          s.vx += (dx / d) * (420 + rng() * 480);
          s.vy += (dy / d) * (420 + rng() * 480) - 180;
        }
      }
    }

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const pace = Math.max(0.6, Math.min(1.8, config.pace || 1.0));
      const effDt = dt * pace;
      time += dt;

      if (state === 'spin') {
        stateT += effDt;
        const dur = 1.15;
        const u = Math.min(1, stateT / dur);
        // Smooth deceleration into exact target pocket
        const speedNow = armSpeed * (1.85 * (1 - u) + 0.15);
        armAngle += speedNow * effDt;

        // Tick audio every time arm crosses a pocket sector!
        const sector = Math.floor((((armAngle + Math.PI / 8) % (Math.PI * 2)) + Math.PI * 2) / (Math.PI / 4)) % 8;
        if (sector !== lastTickPocket) {
          lastTickPocket = sector;
          activeBanner = POCKETS[sector];
          audio.push({ type: 'tick', intensity: 0.58, pitchBoost: sector / 8, variant: rng() });
        }

        if (u >= 1) {
          armAngle = POCKETS[targetPocket].angle;
          activeBanner = POCKETS[targetPocket];
          state = 'fire';
          stateT = 0;
        }
      } else if (state === 'fire') {
        stateT += effDt;
        armExt = Math.min(1, stateT / 0.18);
        if (armExt >= 1) {
          executePocket(POCKETS[targetPocket], audio);
          if (!broken) {
            state = 'retract';
            stateT = 0;
          }
        }
      } else if (state === 'retract') {
        stateT += effDt;
        armExt = Math.max(0, 1 - stateT / 0.30);
        if (stateT >= 0.45) {
          pickNextSpin();
        }
      } else if (state === 'broken') {
        breakT += dt;
        if (breakT > 2.8) finished = true;
      }

      // Physics update for shapes inside arena
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        s.vy += (broken ? 1150 : 280) * dt;
        s.vx *= 0.996;
        s.vy *= 0.996;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vrot * dt;

        if (!broken) {
          const dx = s.x - CX, dy = s.y - CY;
          const maxD = R - s.r;
          const d = Math.hypot(dx, dy);
          if (d > maxD && d > 0.001) {
            const nx = -dx / d, ny = -dy / d;
            s.x = CX - nx * maxD;
            s.y = CY - ny * maxD;
            const vn = s.vx * nx + s.vy * ny;
            if (vn < 0) {
              s.vx -= 1.72 * vn * nx;
              s.vy -= 1.72 * vn * ny;
            }
          }
        }
      }

      // Pairwise separation (fast gridless up to 560 items)
      for (let i = 0; i < shapes.length; i++) {
        const a = shapes[i];
        for (let j = i + 1; j < shapes.length; j++) {
          const b = shapes[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const minD = a.r + b.r;
          const dSq = dx * dx + dy * dy;
          if (dSq < minD * minD && dSq > 0.001) {
            const d = Math.sqrt(dSq);
            const ux = dx / d, uy = dy / d;
            const ov = (minD - d) * 0.5;
            a.x -= ux * ov; a.y -= uy * ov;
            b.x += ux * ov; b.y += uy * ov;
            const vn = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
            if (vn < 0) {
              const imp = -0.82 * vn;
              a.vx -= imp * ux; a.vy -= imp * uy;
              b.vx += imp * ux; b.vy += imp * uy;
            }
          }
        }
      }

      if (shockwave) {
        shockwave.r += (shockwave.maxR - shockwave.r) * 0.16;
        shockwave.alpha -= dt * 2.1;
        if (shockwave.alpha <= 0) shockwave = null;
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt; sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) sparks.splice(i, 1);
      }

      return audio;
    }

    function render(ctx, W, H, liveCfg) {
      ctx.save();
      ctx.fillStyle = '#040507';
      ctx.fillRect(0, 0, W, H);

      // Top Active Pocket Banner (glows in active pocket color!)
      if (activeBanner) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 102px "Inter", system-ui, sans-serif';
        ctx.fillStyle = activeBanner.color;
        ctx.shadowColor = activeBanner.color;
        ctx.shadowBlur = 24;
        ctx.fillText(activeBanner.label, W / 2, 340);
        ctx.shadowBlur = 0;
      }

      // 8-Notched Octagon Arena Outline & Glowing Pockets
      if (!broken) {
        POCKETS.forEach((p, idx) => {
          const isLit = activeBanner && activeBanner.id === p.id;
          const a = p.angle;
          const px = CX + Math.cos(a) * (R - 54);
          const py = CY + Math.sin(a) * (R - 54);

          if (isLit) {
            ctx.save();
            const g = ctx.createRadialGradient(px, py, 8, px, py, 125);
            g.addColorStop(0, p.color);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.globalAlpha = state === 'fire' ? 0.65 : 0.38;
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(px, py, 125, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Pocket label
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = p.label.length > 3 ? '800 32px "Inter", sans-serif' : '900 44px "Inter", sans-serif';
          ctx.fillStyle = p.color;
          ctx.fillText(p.label, px, py);
          ctx.restore();
        });

        // Crisp notched arena perimeter path (matching reference!)
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const aMid = POCKETS[i].angle;
          const a1 = aMid - 0.16;
          const a2 = aMid + 0.16;
          const aNext = POCKETS[(i + 1) % 8].angle - 0.16;
          const p1x = CX + Math.cos(a1) * R, p1y = CY + Math.sin(a1) * R;
          const p2x = CX + Math.cos(a1) * (R + 38), p2y = CY + Math.sin(a1) * (R + 38);
          const p3x = CX + Math.cos(a2) * (R + 38), p3y = CY + Math.sin(a2) * (R + 38);
          const p4x = CX + Math.cos(a2) * R, p4y = CY + Math.sin(a2) * R;
          if (i === 0) ctx.moveTo(p1x, p1y);
          else ctx.lineTo(p1x, p1y);
          ctx.lineTo(p2x, p2y);
          ctx.lineTo(p3x, p3y);
          ctx.lineTo(p4x, p4y);
          ctx.arc(CX, CY, R, a2, aNext);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Draw Colorful Glossy Shapes (Circles, Squares, Triangles)
      for (let i = 0; i < shapes.length; i++) {
        const s = shapes[i];
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.rot);
        ctx.fillStyle = s.color;
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 3;

        if (s.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, s.r, 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.arc(-s.r * 0.28, -s.r * 0.28, s.r * 0.25, 0, Math.PI * 2);
          ctx.fill();
        } else if (s.shape === 'square') {
          const sz = s.r * 1.72;
          ctx.beginPath();
          ctx.roundRect(-sz / 2, -sz / 2, sz, sz, 6);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.fillRect(-4, -4, 8, 8);
        } else {
          ctx.beginPath();
          for (let k = 0; k < 3; k++) {
            const ta = (k / 3) * Math.PI * 2 - Math.PI / 2;
            const tx = Math.cos(ta) * s.r * 1.18, ty = Math.sin(ta) * s.r * 1.18;
            if (k === 0) ctx.moveTo(tx, ty); else ctx.lineTo(tx, ty);
          }
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      // Central Rotating Steel Hydraulic Ram
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(armAngle);
      const extDist = 92 + armExt * (R - 115);
      // Piston shaft
      ctx.fillStyle = '#5c6678';
      ctx.fillRect(0, -10, extDist, 20);
      // Heavy steel T-head ram plate
      window.TRD.CAD.drawSteelBar(ctx, extDist - 14, -76, 30, 152, { vertical: true, radius: 5, rivets: 3, rivetSize: 4 });
      ctx.restore();
      window.TRD.CAD.drawPivotHub(ctx, CX, CY, 32);

      // Shockwave ring & sparks
      if (shockwave) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(shockwave.x, shockwave.y, shockwave.r, 0, Math.PI * 2);
        ctx.strokeStyle = shockwave.color;
        ctx.globalAlpha = Math.max(0, shockwave.alpha);
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.restore();
      }

      for (const sp of sparks) {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life / 0.45);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.sz, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Watermark
      const ch = (liveCfg.channelName || '').trim();
      if (ch) {
        ctx.textAlign = 'center';
        ctx.font = '700 30px "Inter", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillText(ch, W / 2, 1740);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished: () => finished,
      getStats: () => ({ time, label: `${shapes.length} şekil · Tur ${spinCount}`, progress: Math.min(1, spinCount / 13) }),
      updateConfig(next) { Object.assign(config, next); },
      dispose() {},
    };
  }

  window.TRD.machines['spin-arena'] = {
    id: 'spin-arena',
    category: 'viral-oyunlar',
    name: 'Çarklı Fizik Arena (Every Spin)',
    badge: 'Viral',
    isCustom: true,
    desc: '8 bölmeli arenada dönen hidrolik kol her turda x5, x20, BÜYÜT, KÜÇÜLT veya 💀 patlaması tetikler.',
    defaultQuestion: 'Her dönüş farklı bir olay!',
    defaults: { pace: 1.0 },
    createSession,
  };
})();
