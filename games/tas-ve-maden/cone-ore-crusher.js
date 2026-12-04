// Kategori: Taş & Maden Kırma — Konik Maden Kırıcı (Gyratory Cone Ore & Crystal Crusher)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getCone(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const coneR = 236;
    const orbitR = R - coneR - 14; // sweeps right up to the steel mantle wall all 360°!
    const omega = 2.75 * speedMult;
    const theta = simPhase * 2.75;
    const cx = CX + Math.cos(theta) * orbitR;
    const cy = CY + Math.sin(theta) * orbitR;
    const vx = -Math.sin(theta) * orbitR * omega;
    const vy = Math.cos(theta) * orbitR * omega;
    const spin = -theta * 0.45;
    return { cx, cy, coneR, orbitR, theta, vx, vy, spin, omega };
  }

  window.TRD.machines['cone-ore-crusher'] = {
    id: 'cone-ore-crusher',
    category: 'tas-ve-maden',
    name: 'Konik Maden Kırıcı',
    badge: 'Viral',
    desc: 'Eksantrik dönen zırhlı çelik kırma konisi 360° boyunca mücevher ve taşları öğütür.',
    defaultQuestion: 'Konik kırıcı {N} taşı öğütebilir mi?',
    defaults: {
      targetCount: 1200,
      ballStyle: 'diamond',
      palette: 'gemstone',
      background: 'obsidian',
      machineTheme: 'carbon',
      soundPack: 'glass',
      splitCount: 2,
    },

    spawnInitial(world) {
      // Spawn initial faceted gems around the annular crushing gap
      world.addBall(world.CX - 280, world.CY - 120, 40, 80, 42, 0);
      world.addBall(world.CX + 260, world.CY + 80, -40, -60, 38, 3);
    },

    getColliders(world) {
      const c = getCone(world);
      const cols = [
        {
          type: 'circle',
          x: c.cx, y: c.cy, r: c.coneR,
          vx: c.vx, vy: c.vy, omega: -c.omega * 0.35,
          role: 'mover',
        },
      ];
      // 8 Hardened crushing ribs protruding slightly around the cone mantle
      for (let i = 0; i < 8; i++) {
        const a = c.spin + (i / 8) * Math.PI * 2;
        const rx = c.cx + Math.cos(a) * (c.coneR - 2);
        const ry = c.cy + Math.sin(a) * (c.coneR - 2);
        cols.push({
          type: 'circle',
          x: rx, y: ry, r: 16,
          vx: c.vx, vy: c.vy,
          role: 'mover',
        });
      }
      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const c = getCone(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // Eccentric drive shaft linking center to cone hub
      CAD.drawSteelCapsule(ctx, CX, CY, c.cx, c.cy, 36, { radius: 12 });

      // Heavy machined armored crushing cone (top-down radial conical metallic shading!)
      ctx.save();
      ctx.translate(c.cx, c.cy);
      ctx.rotate(c.spin);
      ctx.shadowColor = 'rgba(0,0,0,0.68)';
      ctx.shadowBlur = 24;

      // Outer fluted mantle edge
      ctx.beginPath();
      const teeth = 16;
      for (let i = 0; i < teeth; i++) {
        const a0 = (i / teeth) * Math.PI * 2;
        const a1 = ((i + 0.5) / teeth) * Math.PI * 2;
        const rOut = c.coneR + 8;
        const rIn = c.coneR - 4;
        if (i === 0) ctx.moveTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
        else ctx.lineTo(Math.cos(a0) * rOut, Math.sin(a0) * rOut);
        ctx.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
      }
      ctx.closePath();

      const cg = ctx.createRadialGradient(-c.coneR * 0.25, -c.coneR * 0.28, 22, 0, 0, c.coneR + 8);
      cg.addColorStop(0, '#eef3fa');
      cg.addColorStop(0.28, '#9aa6ba');
      cg.addColorStop(0.68, '#4a5364');
      cg.addColorStop(1, '#1a1e26');
      ctx.fillStyle = cg;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0d1016';
      ctx.stroke();

      // Radial armor ribs on cone face
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        CAD.drawSteelBar(ctx, 54, -9, c.coneR - 64, 18, { radius: 5 });
        ctx.restore();
      }

      // Machined accent collar ring & central locknut cap
      ctx.beginPath();
      ctx.arc(0, 0, 96, 0, Math.PI * 2);
      ctx.lineWidth = 10;
      ctx.strokeStyle = CAD.getAccent();
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        CAD.drawRivet(ctx, Math.cos(a) * 145, Math.sin(a) * 145, 6);
      }

      CAD.drawPivotHub(ctx, 0, 0, 56);
      ctx.restore();

      ctx.restore();
    },
  };
})();
