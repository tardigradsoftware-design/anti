// Kategori: Pres & Eziciler — Hidrolik Pres (Hydraulic Press)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function computeMotion(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const freq = 2.05;
    const phase = simPhase * freq;
    // Asymmetric hydraulic stroke: steady downward crush, crisp retract
    const s = Math.sin(phase);
    const wave = 0.5 - 0.5 * Math.cos(phase + 0.25 * s);
    const dWave = (0.5 * Math.sin(phase + 0.25 * s) * (1 + 0.25 * Math.cos(phase))) * freq * speedMult;

    const topY = CY - R * 0.48;
    const anvilY = CY + R * 0.42;
    const strokeEnd = anvilY - 24;
    const headY = topY + wave * (strokeEnd - topY);
    const headVy = dWave * (strokeEnd - topY);

    return { headY, headVy, anvilY, headHalfW: 348, headH: 48, anvilHalfW: 398, anvilH: 34 };
  }

  window.TRD.machines['hydraulic-press'] = {
    id: 'hydraulic-press',
    category: 'pres-ve-eziciler',
    name: 'Hidrolik Pres',
    badge: 'Hit',
    desc: 'Çift silindirli ağır çelik hidrolik pres ve sarı-siyah örs tablası.',
    defaultQuestion: 'Pres {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1200 },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX + (world.rng() - 0.5) * 80, world.CY - 40, (world.rng() - 0.5) * 140, 90, r, 0);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const m = computeMotion(world);

      return [
        // Moving hydraulic press crossbeam (bottom crushing face)
        {
          type: 'segment',
          x1: CX - m.headHalfW + 16,
          y1: m.headY,
          x2: CX + m.headHalfW - 16,
          y2: m.headY,
          radius: m.headH * 0.5,
          vx: 0,
          vy: m.headVy,
          role: 'mover',
        },
        // Left & right hydraulic cylinder rods
        {
          type: 'segment',
          x1: CX - 135, y1: CY - R,
          x2: CX - 135, y2: m.headY - 12,
          radius: 26, vx: 0, vy: m.headVy * 0.4, role: 'deflector',
        },
        {
          type: 'segment',
          x1: CX + 135, y1: CY - R,
          x2: CX + 135, y2: m.headY - 12,
          radius: 26, vx: 0, vy: m.headVy * 0.4, role: 'deflector',
        },
        // Lower hazard anvil platform
        {
          type: 'segment',
          x1: CX - m.anvilHalfW + 14,
          y1: m.anvilY + m.anvilH * 0.5,
          x2: CX + m.anvilHalfW - 14,
          y2: m.anvilY + m.anvilH * 0.5,
          radius: m.anvilH * 0.5,
          vx: 0,
          vy: 0,
          role: 'anvil',
        },
      ];
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const m = computeMotion(world);

      ctx.save();
      // Clip cylinders neatly inside the steel ring interior
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // 1. Lower anvil support ribs (dark industrial substructure)
      const ribPositions = [-200, -100, 0, 100, 200];
      for (const rx of ribPositions) {
        CAD.drawSteelBar(ctx, CX + rx - 14, m.anvilY + m.anvilH - 4, 28, R, { vertical: true, radius: 3 });
      }

      // 2. Lower hazard-striped anvil bed + steel mounting rim
      CAD.drawHazardRect(ctx, CX - m.anvilHalfW, m.anvilY, m.anvilHalfW * 2, m.anvilH, 20);
      CAD.drawSteelBar(ctx, CX - m.anvilHalfW - 8, m.anvilY + m.anvilH - 4, m.anvilHalfW * 2 + 16, 16, { radius: 4, rivets: 7, rivetSize: 4 });

      // 3. Twin vertical hydraulic cylinders with yellow machined collars
      const cylXs = [CX - 135, CX + 135];
      for (const cx of cylXs) {
        // Outer upper housing cylinder
        CAD.drawSteelBar(ctx, cx - 32, CY - R - 10, 64, R * 0.55, { vertical: true, radius: 4 });
        // Inner chrome piston rod extending down to crossbeam
        const rodTop = CY - R * 0.48;
        const rodH = Math.max(10, m.headY - m.headH * 0.5 - rodTop + 8);
        CAD.drawSteelBar(ctx, cx - 20, rodTop, 40, rodH, { vertical: true, radius: 2 });
        // Yellow industrial hydraulic seal collar
        ctx.fillStyle = CAD.getAccent();
        ctx.fillRect(cx - 36, CY - R * 0.52, 72, 22);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#11141a';
        ctx.strokeRect(cx - 36, CY - R * 0.52, 72, 22);
        CAD.drawRivet(ctx, cx - 20, CY - R * 0.52 + 11, 3.8);
        CAD.drawRivet(ctx, cx + 20, CY - R * 0.52 + 11, 3.8);
      }

      // 4. Heavy riveted steel crossbeam head + yellow bottom warning edge
      const hx = CX - m.headHalfW;
      const hy = m.headY - m.headH * 0.5;
      CAD.drawSteelBar(ctx, hx, hy, m.headHalfW * 2, m.headH, { radius: 7, rivets: 8, rivetSize: 5 });
      // Thin amber striking face strip on bottom of press head
      ctx.fillStyle = CAD.getAccent();
      ctx.fillRect(hx + 8, hy + m.headH - 9, m.headHalfW * 2 - 16, 7);
      ctx.strokeStyle = '#101319';
      ctx.lineWidth = 2;
      ctx.strokeRect(hx + 8, hy + m.headH - 9, m.headHalfW * 2 - 16, 7);

      ctx.restore();
    },
  };
})();
