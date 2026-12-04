// Kategori: Özel Viral Modlar — 4 Çelik Koçbaşı (Four Steel Rams — Yeni Stil)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getRams(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const angles = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
    const phases = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
    const freq = 2.6;

    return angles.map((a, i) => {
      const ph = simPhase * freq + phases[i];
      // Punch sharply inward, retract smoothly
      const s = 0.5 - 0.5 * Math.cos(ph);
      const ext = Math.pow(s, 1.8);
      const dExt = 1.8 * Math.pow(Math.max(0.001, s), 0.8) * 0.5 * Math.sin(ph) * freq * speedMult;

      const restR = R - 18;
      const hitR = 38;
      const tipR = restR - ext * (restR - hitR);
      const vRad = -dExt * (restR - hitR);

      const ax = Math.cos(a), ay = Math.sin(a);
      return {
        a, ax, ay, tipR,
        tx: CX + ax * tipR,
        ty: CY + ay * tipR,
        ox: CX + ax * (R + 40),
        oy: CY + ay * (R + 40),
        vx: ax * vRad,
        vy: ay * vRad,
      };
    });
  }

  window.TRD.machines['steel-rams'] = {
    id: 'steel-rams',
    category: 'ozel-modlar',
    name: '4 Çelik Koçbaşı',
    badge: 'Yeni Stil',
    desc: 'Dört yönden sırayla merkeze vuran ağır çelik koçbaşları (Yeni Stil).',
    defaultQuestion: '4 Koçbaşı {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1400, splitCount: 3, palette: 'neon', ballStyle: 'neon', background: 'midnight' },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX + 25, world.CY - 20, -110, 90, r, 0);
    },

    getColliders(world) {
      const rams = getRams(world);
      const cols = [];
      for (const rm of rams) {
        const px = -rm.ay, py = rm.ax;
        // Ram head face (mover)
        cols.push({
          type: 'segment',
          x1: rm.tx - px * 56, y1: rm.ty - py * 56,
          x2: rm.tx + px * 56, y2: rm.ty + py * 56,
          radius: 22, vx: rm.vx, vy: rm.vy, role: 'mover',
        });
        // Ram piston shaft
        cols.push({
          type: 'segment',
          x1: rm.tx, y1: rm.ty, x2: rm.ox, y2: rm.oy,
          radius: 30, vx: rm.vx, vy: rm.vy, role: 'deflector',
        });
      }
      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const rams = getRams(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      for (const rm of rams) {
        ctx.save();
        ctx.translate(CX, CY);
        ctx.rotate(rm.a);

        // Heavy cylindrical hydraulic shaft
        CAD.drawSteelBar(ctx, rm.tipR + 24, -26, R - rm.tipR + 50, 52, { radius: 4 });
        // Massive ram striking head
        CAD.drawSteelBar(ctx, rm.tipR - 14, -64, 46, 128, { radius: 8, rivets: 3, rivetSize: 4.5 });
        // Hazard warning cap on striking surface
        CAD.drawHazardRect(ctx, rm.tipR - 20, -60, 16, 120, 12);

        ctx.restore();
      }

      ctx.restore();
    },
  };
})();
