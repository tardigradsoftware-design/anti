// Kategori: Pres & Eziciler — Dişli Kırıcı (Twin Gear Crusher)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getGears(world) {
    const { CX, CY, simPhase, speedMult } = world;
    const outerR = 196;
    const teeth = 12;
    const sep = 186; // gears mesh closely at center and brush close to ring walls!
    const gy = CY + 115;
    const omega = 2.45 * speedMult;
    const angle = simPhase * 2.45;
    return {
      left: { x: CX - sep, y: gy, r: outerR, teeth, angle: angle, omega: omega },
      right: { x: CX + sep, y: gy, r: outerR, teeth, angle: -angle + Math.PI / teeth, omega: -omega },
    };
  }

  window.TRD.machines['gear-crusher'] = {
    id: 'gear-crusher',
    category: 'pres-ve-eziciler',
    name: 'Dişli Kırıcı',
    badge: 'Klasik',
    desc: 'Ters yönlü dönen dev 8 kollu çelik dişliler ve altın yönlendirici takozlar.',
    defaultQuestion: 'Dişli {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1000 },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX + (world.rng() - 0.5) * 40, world.CY - 220, (world.rng() - 0.5) * 80, 60, r, 0);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const g = getGears(world);
      const cols = [];

      // Core circular bodies of both gears + physical tooth capsules
      for (const gear of [g.left, g.right]) {
        cols.push({
          type: 'circle',
          x: gear.x, y: gear.y,
          r: gear.r * 0.82,
          omega: gear.omega,
          role: 'mover',
        });
        const step = (Math.PI * 2) / gear.teeth;
        for (let i = 0; i < gear.teeth; i++) {
          const a = gear.angle + i * step + step * 0.31;
          const tx = gear.x + Math.cos(a) * (gear.r * 0.92);
          const ty = gear.y + Math.sin(a) * (gear.r * 0.92);
          const vx = -gear.omega * (ty - gear.y);
          const vy = gear.omega * (tx - gear.x);
          cols.push({
            type: 'circle',
            x: tx, y: ty,
            r: 25,
            vx, vy,
            role: 'mover',
          });
        }
      }

      // Lower central anvil block directly below meshing bite so balls never trap underneath
      cols.push({
        type: 'segment',
        x1: CX - 130, y1: CY + 295,
        x2: CX, y2: CY + 195,
        radius: 22, role: 'anvil',
      });
      cols.push({
        type: 'segment',
        x1: CX + 130, y1: CY + 295,
        x2: CX, y2: CY + 195,
        radius: 22, role: 'anvil',
      });

      // Twin golden triangular deflector wedges on ring walls funneling balls into bite
      cols.push({
        type: 'segment',
        x1: CX - R + 6, y1: CY - 150,
        x2: CX - R + 104, y2: CY - 45,
        radius: 16, role: 'anvil',
      });
      cols.push({
        type: 'segment',
        x1: CX + R - 6, y1: CY - 150,
        x2: CX + R - 104, y2: CY - 45,
        radius: 16, role: 'anvil',
      });

      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const g = getGears(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // Central bottom triangular steel anvil ridge under gear bite
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(CX - 175, CY + R + 10);
      ctx.lineTo(CX, CY + 188);
      ctx.lineTo(CX + 175, CY + R + 10);
      ctx.closePath();
      ctx.fillStyle = '#242934';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#101319';
      ctx.stroke();
      ctx.restore();
      CAD.drawSteelCapsule(ctx, CX - 135, CY + 305, CX, CY + 195, 22, { hazard: true, stripeW: 14 });
      CAD.drawSteelCapsule(ctx, CX + 135, CY + 305, CX, CY + 195, 22, { hazard: true, stripeW: 14 });

      // Golden wall deflector wedges
      const drawWedge = (sign) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(CX + sign * (R + 4), CY - 175);
        ctx.lineTo(CX + sign * (R - 96), CY - 55);
        ctx.lineTo(CX + sign * (R + 4), CY + 10);
        ctx.closePath();
        const wg = ctx.createLinearGradient(CX + sign * R, CY - 160, CX + sign * (R - 90), CY);
        wg.addColorStop(0, CAD.getAccent());
        wg.addColorStop(1, '#c47b0c');
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = '#11141a';
        ctx.stroke();
        CAD.drawRivet(ctx, CX + sign * (R - 32), CY - 70, 5);
        ctx.restore();
      };
      drawWedge(-1);
      drawWedge(1);

      // Draw both precision toothed 8-spoke industrial gears
      CAD.drawGear(ctx, g.left.x, g.left.y, g.left.r, g.left.teeth, g.left.angle, 8);
      CAD.drawGear(ctx, g.right.x, g.right.y, g.right.r, g.right.teeth, g.right.angle, 8);

      ctx.restore();
    },
  };
})();
