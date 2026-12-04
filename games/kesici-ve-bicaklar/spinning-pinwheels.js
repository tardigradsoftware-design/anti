// Kategori: Kesici & Bıçaklar — Dönen Çarklar (Two Spinning Pinwheels)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getRotors(world) {
    const { CX, CY, simPhase, speedMult } = world;
    const sep = 168;
    const len = 242;
    const omega = 3.25 * speedMult;
    const angle = simPhase * 3.25;
    return [
      { x: CX - sep, y: CY + 120, angle: angle, omega: omega, len },
      { x: CX + sep, y: CY + 120, angle: -angle + Math.PI / 4, omega: -omega, len },
    ];
  }

  window.TRD.machines['spinning-pinwheels'] = {
    id: 'spinning-pinwheels',
    category: 'kesici-ve-bicaklar',
    name: 'Dönen Çarklar',
    badge: 'Hit',
    desc: 'Ters yönde hızla dönen ikiz 4 kanatlı keskin çelik rotorlar.',
    defaultQuestion: 'Çarklar {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1300 },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX, world.CY - 210, (world.rng() - 0.5) * 100, 80, r, 0);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const rotors = getRotors(world);
      const cols = [
        // Fixed shear stator ridge directly under & between the rotors so blades physically shear balls!
        { type: 'segment', x1: CX - 135, y1: CY + 315, x2: CX, y2: CY + 145, radius: 22, role: 'anvil' },
        { type: 'segment', x1: CX + 135, y1: CY + 315, x2: CX, y2: CY + 145, radius: 22, role: 'anvil' },
        { type: 'segment', x1: CX - R, y1: CY - 140, x2: CX - R + 115, y2: CY - 20, radius: 18, role: 'anvil' },
        { type: 'segment', x1: CX + R, y1: CY - 140, x2: CX + R - 115, y2: CY - 20, radius: 18, role: 'anvil' },
      ];
      for (const rt of rotors) {
        cols.push({ type: 'circle', x: rt.x, y: rt.y, r: 34, omega: rt.omega, role: 'anvil' });
        for (let i = 0; i < 4; i++) {
          const a = rt.angle + (i * Math.PI) / 2;
          cols.push({
            type: 'segment',
            x1: rt.x, y1: rt.y,
            x2: rt.x + Math.cos(a) * rt.len,
            y2: rt.y + Math.sin(a) * rt.len,
            radius: 17,
            px: rt.x, py: rt.y, omega: rt.omega,
            role: 'mover',
          });
        }
      }
      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const rotors = getRotors(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // Draw fixed shear stator anvils
      CAD.drawSteelCapsule(ctx, CX - 140, CY + 320, CX, CY + 145, 26, { hazard: true, stripeW: 14 });
      CAD.drawSteelCapsule(ctx, CX + 140, CY + 320, CX, CY + 145, 26, { hazard: true, stripeW: 14 });
      CAD.drawSteelCapsule(ctx, CX - R, CY - 140, CX - R + 115, CY - 20, 26, { hazard: true, stripeW: 14 });
      CAD.drawSteelCapsule(ctx, CX + R, CY - 140, CX + R - 115, CY - 20, 26, { hazard: true, stripeW: 14 });

      for (const rt of rotors) {
        ctx.save();
        ctx.translate(rt.x, rt.y);
        ctx.rotate(rt.angle);
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 2);
          // Tapered industrial rotor blade with yellow tip
          ctx.beginPath();
          ctx.moveTo(18, -14);
          ctx.lineTo(rt.len, -8);
          ctx.lineTo(rt.len + 6, 0);
          ctx.lineTo(rt.len - 10, 14);
          ctx.lineTo(18, 14);
          ctx.closePath();

          const g = ctx.createLinearGradient(0, -14, 0, 14);
          g.addColorStop(0, '#dfe6f2');
          g.addColorStop(0.5, '#8a94a6');
          g.addColorStop(1, '#313742');
          ctx.fillStyle = g;
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#101319';
          ctx.stroke();

          // Yellow safety tip stripe
          ctx.fillStyle = CAD.getAccent();
          ctx.fillRect(rt.len - 34, -8, 22, 16);
          ctx.lineWidth = 2;
          ctx.strokeRect(rt.len - 34, -8, 22, 16);
          ctx.restore();
        }
        ctx.restore();
        CAD.drawPivotHub(ctx, rt.x, rt.y, 34, CAD.getAccent());
      }

      ctx.restore();
    },
  };
})();
