// Kategori: Kesici & Bıçaklar — Giyotin (Angled Heavy Guillotine)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getGuillotine(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const freq = 2.3;
    // Start raised at t=0, drop sharply onto anvil, then hoist back up
    const raw = (((simPhase * freq + Math.PI * 1.15) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    let t = 0, dt = 0;
    if (raw < Math.PI * 1.25) {
      const u = raw / (Math.PI * 1.25);
      t = 1 - u;
      dt = -(1 / (Math.PI * 1.25)) * freq * speedMult;
    } else {
      const u = (raw - Math.PI * 1.25) / (Math.PI * 0.75);
      t = u * u * u;
      dt = (3 * u * u) / (Math.PI * 0.75) * freq * speedMult;
    }

    const halfW = 352;
    const slope = 84;
    const anvilMidY = CY + R * 0.44;
    const topMidY = CY - R * 0.45;
    const botMidY = anvilMidY - 8;
    const bladeMidY = topMidY + t * (botMidY - topMidY);
    const bladeVy = dt * (botMidY - topMidY);

    return {
      halfW,
      slope,
      bladeMidY,
      bladeVy,
      anvilMidY,
      bx1: CX - halfW, by1: bladeMidY - slope * 0.5,
      bx2: CX + halfW, by2: bladeMidY + slope * 0.5,
      ax1: CX - halfW - 45, ay1: anvilMidY - slope * 0.5,
      ax2: CX + halfW + 45, ay2: anvilMidY + slope * 0.5,
    };
  }

  window.TRD.machines['guillotine'] = {
    id: 'guillotine',
    category: 'kesici-ve-bicaklar',
    name: 'Giyotin',
    badge: 'Klasik',
    desc: 'Açılı ağır çelik giyotin bıçağı ve eğimli sarı-siyah kesim örsü.',
    defaultQuestion: 'Giyotin {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1000 },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX - 70, world.CY + 80, 60, 40, r, 0);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const g = getGuillotine(world);
      return [
        // Moving slanted cutting edge (full width, zero corner escape)
        {
          type: 'segment',
          x1: g.bx1 - 12, y1: g.by1,
          x2: g.bx2 + 12, y2: g.by2,
          radius: 22, vx: 0, vy: g.bladeVy, role: 'mover',
        },
        // Blade carriage body
        {
          type: 'segment',
          x1: g.bx1 + 14, y1: g.bladeMidY - 90,
          x2: g.bx2 - 14, y2: g.bladeMidY - 90,
          radius: 26, vx: 0, vy: g.bladeVy, role: 'deflector',
        },
        // Vertical side guide rails
        {
          type: 'segment',
          x1: CX - g.halfW - 14, y1: CY - R,
          x2: CX - g.halfW - 14, y2: g.ay1,
          radius: 14, role: 'anvil',
        },
        {
          type: 'segment',
          x1: CX + g.halfW + 14, y1: CY - R,
          x2: CX + g.halfW + 14, y2: g.ay2,
          radius: 14, role: 'anvil',
        },
        // Slanted lower hazard anvil
        {
          type: 'segment',
          x1: g.ax1, y1: g.ay1 + 14,
          x2: g.ax2, y2: g.ay2 + 14,
          radius: 18, role: 'anvil',
        },
      ];
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const g = getGuillotine(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // 1. Vertical steel guide rails on left & right
      CAD.drawSteelBar(ctx, CX - g.halfW - 26, CY - R - 10, 24, R * 1.65, { vertical: true, radius: 3 });
      CAD.drawSteelBar(ctx, CX + g.halfW + 2, CY - R - 10, 24, R * 1.65, { vertical: true, radius: 3 });

      // 2. Lower slanted anvil base
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(g.ax1, g.ay1);
      ctx.lineTo(g.ax2, g.ay2);
      ctx.lineTo(g.ax2, CY + R + 10);
      ctx.lineTo(g.ax1, CY + R + 10);
      ctx.closePath();
      ctx.fillStyle = '#1b2029';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0e1015';
      ctx.stroke();
      ctx.restore();
      CAD.drawSteelCapsule(ctx, g.ax1, g.ay1 + 12, g.ax2, g.ay2 + 12, 30, { hazard: true, stripeW: 18 });

      // 3. Heavy trapezoidal guillotine blade
      const topY = g.bladeMidY - 120;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.moveTo(g.bx1, topY);
      ctx.lineTo(g.bx2, topY);
      ctx.lineTo(g.bx2, g.by2);
      ctx.lineTo(g.bx1, g.by1);
      ctx.closePath();

      const bladeG = ctx.createLinearGradient(g.bx1, topY, g.bx2, g.by2);
      bladeG.addColorStop(0, '#5d6676');
      bladeG.addColorStop(0.35, '#cfd7e4');
      bladeG.addColorStop(0.65, '#8c96a8');
      bladeG.addColorStop(1, '#39404d');
      ctx.fillStyle = bladeG;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0f1218';
      ctx.stroke();

      // Razor honed silver bevel along slanted cutting edge
      ctx.beginPath();
      ctx.moveTo(g.bx1 + 3, g.by1 - 16);
      ctx.lineTo(g.bx2 - 3, g.by2 - 16);
      ctx.lineTo(g.bx2 - 3, g.by2);
      ctx.lineTo(g.bx1 + 3, g.by1);
      ctx.closePath();
      ctx.fillStyle = 'rgba(240, 246, 255, 0.72)';
      ctx.fill();
      ctx.restore();

      // 4. Riveted hazard-striped upper weight crossbar on blade
      CAD.drawHazardRect(ctx, g.bx1 - 6, topY - 26, g.halfW * 2 + 12, 32, 18);
      for (let i = 0; i < 6; i++) {
        const rx = g.bx1 + 32 + (i / 5) * (g.halfW * 2 - 64);
        CAD.drawRivet(ctx, rx, topY + 22, 5);
      }

      ctx.restore();
    },
  };
})();
