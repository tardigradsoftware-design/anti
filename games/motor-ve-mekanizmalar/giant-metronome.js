// Kategori: Motor & Mekanizmalar — Dev Metronom (Giant Metronome)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getMetronome(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const pivotX = CX;
    const pivotY = CY + R * 0.72;
    const armLen = R * 1.56;
    const freq = 2.55;
    const maxSweep = 0.62; // swings right up to both angled hazard V-walls!
    const phase = simPhase * freq;
    const swing = Math.sin(phase) * maxSweep;
    const omega = Math.cos(phase) * maxSweep * freq * speedMult;
    const angle = -Math.PI / 2 + swing;

    const tipX = pivotX + Math.cos(angle) * armLen;
    const tipY = pivotY + Math.sin(angle) * armLen;

    // Angled V-shaped hazard walls
    const wallAngle = 0.67;
    const wallLen = R * 1.38;
    const leftWall = {
      x1: pivotX - 42, y1: pivotY - 12,
      x2: pivotX - 42 + Math.cos(-Math.PI / 2 - wallAngle) * wallLen,
      y2: pivotY - 12 + Math.sin(-Math.PI / 2 - wallAngle) * wallLen,
    };
    const rightWall = {
      x1: pivotX + 42, y1: pivotY - 12,
      x2: pivotX + 42 + Math.cos(-Math.PI / 2 + wallAngle) * wallLen,
      y2: pivotY - 12 + Math.sin(-Math.PI / 2 + wallAngle) * wallLen,
    };

    return { pivotX, pivotY, armLen, angle, omega, tipX, tipY, leftWall, rightWall };
  }

  window.TRD.machines['giant-metronome'] = {
    id: 'giant-metronome',
    category: 'motor-ve-mekanizmalar',
    name: 'Dev Metronom',
    badge: 'Klasik',
    desc: 'V-şekilli sarı-siyah duvarlar arasında salınan ağır sarkaç kolu.',
    defaultQuestion: 'Metronom {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1100 },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX - 110, world.CY - 120, 60, 40, r, 0);
    },

    getColliders(world) {
      const m = getMetronome(world);
      const ca = Math.cos(m.angle), sa = Math.sin(m.angle);
      const wtDist = m.armLen * 0.62;
      const wx = m.pivotX + ca * wtDist;
      const wy = m.pivotY + sa * wtDist;

      return [
        // Sweeping steel pendulum shaft (mover)
        {
          type: 'segment',
          x1: m.pivotX, y1: m.pivotY,
          x2: m.tipX, y2: m.tipY,
          radius: 17, px: m.pivotX, py: m.pivotY, omega: m.omega, role: 'mover',
        },
        // Sliding heavy trapezoidal counterweight block (mover)
        {
          type: 'circle',
          x: wx, y: wy, r: 44,
          vx: -m.omega * (wy - m.pivotY),
          vy: m.omega * (wx - m.pivotX),
          role: 'mover',
        },
        // Left & right angled V hazard walls (anvils)
        {
          type: 'segment',
          x1: m.leftWall.x1, y1: m.leftWall.y1, x2: m.leftWall.x2, y2: m.leftWall.y2,
          radius: 18, role: 'anvil',
        },
        {
          type: 'segment',
          x1: m.rightWall.x1, y1: m.rightWall.y1, x2: m.rightWall.x2, y2: m.rightWall.y2,
          radius: 18, role: 'anvil',
        },
        { type: 'circle', x: m.pivotX, y: m.pivotY, r: 42, role: 'anvil' },
      ];
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const m = getMetronome(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // V-shaped hazard walls
      CAD.drawSteelCapsule(ctx, m.leftWall.x1, m.leftWall.y1, m.leftWall.x2, m.leftWall.y2, 30, { hazard: true, stripeW: 16 });
      CAD.drawSteelCapsule(ctx, m.rightWall.x1, m.rightWall.y1, m.rightWall.x2, m.rightWall.y2, 30, { hazard: true, stripeW: 16 });

      // Sweeping pendulum rod + sliding golden counterweight
      ctx.save();
      ctx.translate(m.pivotX, m.pivotY);
      ctx.rotate(m.angle);

      CAD.drawSteelBar(ctx, 0, -14, m.armLen, 28, { radius: 8, rivets: 5, rivetSize: 4 });

      // Sliding golden counterweight trapezoid
      const wDist = m.armLen * 0.62;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(wDist - 40, -44);
      ctx.lineTo(wDist + 42, -32);
      ctx.lineTo(wDist + 42, 32);
      ctx.lineTo(wDist - 40, 44);
      ctx.closePath();
      const wg = ctx.createLinearGradient(wDist - 40, -44, wDist + 42, 44);
      wg.addColorStop(0, '#ffd166');
      wg.addColorStop(0.5, CAD.getAccent());
      wg.addColorStop(1, '#b87209');
      ctx.fillStyle = wg;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#101319';
      ctx.stroke();
      CAD.drawRivet(ctx, wDist - 12, -18, 4.5);
      CAD.drawRivet(ctx, wDist - 12, 18, 4.5);
      CAD.drawRivet(ctx, wDist + 16, 0, 4.5);
      ctx.restore();

      ctx.restore();

      // Base pivot hub
      CAD.drawPivotHub(ctx, m.pivotX, m.pivotY, 42, CAD.getAccent());

      ctx.restore();
    },
  };
})();
