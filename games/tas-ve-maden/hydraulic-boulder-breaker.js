// Kategori: Taş & Maden Kırma — Kaya Kırıcı Çekiç (Hydraulic Mining Boulder Breaker)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getBreaker(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const freq = 3.4;
    const raw = ((simPhase * freq) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);

    // Pneumatic jackhammer cadence: quick cocking pull-up + explosive pneumatic slam down!
    let t = 0, dt = 0;
    if (raw < Math.PI * 1.15) {
      const u = raw / (Math.PI * 1.15);
      t = Math.sin(u * Math.PI * 0.5);
      dt = (Math.cos(u * Math.PI * 0.5) * Math.PI * 0.5) / (Math.PI * 1.15) * freq * speedMult;
    } else {
      const u = (raw - Math.PI * 1.15) / (Math.PI * 0.85);
      t = 1 - u * u * u;
      dt = -(3 * u * u) / (Math.PI * 0.85) * freq * speedMult;
    }

    const anvilY = CY + R * 0.44;
    const topY = CY - R * 0.38;
    const hitY = anvilY - 22;
    const sweepX = CX + Math.sin(simPhase * 1.45) * 185;
    const sweepVx = Math.cos(simPhase * 1.45) * 185 * 1.45 * speedMult;
    const tipY = hitY - t * (hitY - topY);
    const tipVy = -dt * (hitY - topY);

    return { sweepX, sweepVx, tipY, tipVy, anvilY };
  }

  window.TRD.machines['hydraulic-boulder-breaker'] = {
    id: 'hydraulic-boulder-breaker',
    category: 'tas-ve-maden',
    name: 'Kaya Kırıcı Çekiç',
    badge: 'Viral',
    desc: 'Ray üzerinde kayarak dev kayaları parçalayan hidrolik maden kırıcı keski.',
    defaultQuestion: 'Kaya kırıcı {N} parçaya bölebilir mi?',
    defaults: {
      targetCount: 1200,
      ballStyle: 'stone',
      palette: 'mineral',
      background: 'quarry',
      machineTheme: 'carbon',
      soundPack: 'stone',
      splitCount: 3,
    },

    spawnInitial(world) {
      world.addBall(world.CX, world.CY + 40, (world.rng() - 0.5) * 60, 40, 84, 0);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const b = getBreaker(world);
      return [
        // Wide hardened breaker hammer head & chisel tip (mover)
        {
          type: 'segment',
          x1: b.sweepX - 118, y1: b.tipY,
          x2: b.sweepX + 118, y2: b.tipY,
          radius: 26, vx: b.sweepVx, vy: b.tipVy, role: 'mover',
        },
        {
          type: 'segment',
          x1: b.sweepX, y1: CY - R,
          x2: b.sweepX, y2: b.tipY - 10,
          radius: 44, vx: b.sweepVx, vy: b.tipVy * 0.4, role: 'mover',
        },
        // Wall-to-wall ribbed granite crushing floor (anvil)
        {
          type: 'segment',
          x1: CX - R, y1: b.anvilY + 14,
          x2: CX + R, y2: b.anvilY + 14,
          radius: 24, role: 'anvil',
        },
      ];
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const b = getBreaker(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // 1. Overhead steel gantry rail carrying the traversing breaker
      CAD.drawSteelBar(ctx, CX - R, CY - R + 55, R * 2, 34, { radius: 4, rivets: 8, rivetSize: 4.5 });

      // 2. Heavy ribbed mining bedrock anvil slab
      CAD.drawSteelBar(ctx, CX - R, b.anvilY + 8, R * 2, R, { radius: 4, rivets: 7, rivetSize: 5 });
      CAD.drawHazardRect(ctx, CX - 360, b.anvilY - 8, 720, 26, 20);

      // 3. Traversing Hydraulic Breaker Housing + Heat Fins + Chisel Hammer Head
      const bx = b.sweepX;
      // Piston upper guide column
      CAD.drawSteelBar(ctx, bx - 30, CY - R + 70, 60, Math.max(40, b.tipY - (CY - R + 70) - 90), { vertical: true, radius: 4 });

      // Armored pneumatic breaker cylinder body with cooling ribs
      const bodyTop = b.tipY - 185;
      CAD.drawSteelBar(ctx, bx - 54, bodyTop, 108, 128, { vertical: true, radius: 8 });
      // Cooling fins & accent band
      ctx.fillStyle = CAD.getAccent();
      ctx.fillRect(bx - 56, bodyTop + 18, 112, 22);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0d1016';
      ctx.strokeRect(bx - 56, bodyTop + 18, 112, 22);
      for (let fy = bodyTop + 56; fy < bodyTop + 114; fy += 18) {
        ctx.fillStyle = '#181c24';
        ctx.fillRect(bx - 48, fy, 96, 7);
      }

      // Wide reinforced tungsten striking shoe + tapered chisel point
      CAD.drawSteelBar(ctx, bx - 92, b.tipY - 56, 184, 48, { radius: 7, rivets: 4, rivetSize: 4.5 });
      // Tapered hardened tungsten impact face
      ctx.beginPath();
      ctx.moveTo(bx - 84, b.tipY - 8);
      ctx.lineTo(bx + 84, b.tipY - 8);
      ctx.lineTo(bx + 62, b.tipY + 22);
      ctx.lineTo(bx - 62, b.tipY + 22);
      ctx.closePath();
      ctx.fillStyle = CAD.getAccent();
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0d1016';
      ctx.stroke();

      ctx.restore();
    },
  };
})();
