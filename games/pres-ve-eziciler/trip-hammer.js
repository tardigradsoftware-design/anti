// Kategori: Pres & Eziciler — Şahmerdan (Giant Trip Hammer)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function computeHammer(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const pivotX = CX + R * 0.56;
    const pivotY = CY - R * 0.08;
    const armLen = 365;
    const anvilX = CX - 52;
    const anvilY = CY + R * 0.36;

    const freq = 2.95;
    const raw = ((simPhase * freq) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    // Slow cam lift up, explosive gravity slam down!
    let lift = 0, dLift = 0;
    if (raw < Math.PI * 1.35) {
      const u = raw / (Math.PI * 1.35);
      lift = Math.sin(u * Math.PI * 0.5);
      dLift = (Math.cos(u * Math.PI * 0.5) * Math.PI * 0.5) / (Math.PI * 1.35) * freq * speedMult;
    } else {
      const u = (raw - Math.PI * 1.35) / (Math.PI * 0.65);
      lift = Math.max(0, 1 - u * u * u);
      dLift = -(3 * u * u) / (Math.PI * 0.65) * freq * speedMult;
    }

    const baseAngle = Math.PI - 0.59; // slams squarely flush onto anvil top
    const maxLiftAngle = 0.86;
    const angle = baseAngle + lift * maxLiftAngle;
    const omega = dLift * maxLiftAngle;

    const headX = pivotX + Math.cos(angle) * armLen;
    const headY = pivotY + Math.sin(angle) * armLen;

    return { pivotX, pivotY, armLen, angle, omega, headX, headY, anvilX, anvilY };
  }

  window.TRD.machines['trip-hammer'] = {
    id: 'trip-hammer',
    category: 'pres-ve-eziciler',
    name: 'Şahmerdan',
    badge: 'Hit',
    desc: 'Dev döner çekiç kolu, besleme rampası ve kavisli çelik örs.',
    defaultQuestion: 'Şahmerdan {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1100 },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX - 160, world.CY - 90, 90, 40, r, 0);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const h = computeHammer(world);
      const ca = Math.cos(h.angle), sa = Math.sin(h.angle);
      const px = -sa, py = ca;

      const headLen = 166;
      const faceOff = 44;
      const fx = h.headX - px * faceOff;
      const fy = h.headY - py * faceOff;

      return [
        // Hammer head striking bar (mover with exact angular velocity)
        {
          type: 'segment',
          x1: fx - ca * (headLen * 0.48),
          y1: fy - sa * (headLen * 0.48),
          x2: fx + ca * (headLen * 0.48),
          y2: fy + sa * (headLen * 0.48),
          radius: 36,
          px: h.pivotX, py: h.pivotY, omega: h.omega,
          role: 'mover',
        },
        // Hammer arm shaft
        {
          type: 'segment',
          x1: h.pivotX, y1: h.pivotY,
          x2: h.headX, y2: h.headY,
          radius: 20,
          px: h.pivotX, py: h.pivotY, omega: h.omega,
          role: 'mover',
        },
        // Pivot hub
        { type: 'circle', x: h.pivotX, y: h.pivotY, r: 44, role: 'anvil' },
        // Massive lower anvil top face
        {
          type: 'segment',
          x1: h.anvilX - 160, y1: h.anvilY,
          x2: h.anvilX + 165, y2: h.anvilY,
          radius: 24, role: 'anvil',
        },
        // Left sloped feed ramp funneling balls onto anvil
        {
          type: 'segment',
          x1: CX - R, y1: CY + 12,
          x2: h.anvilX - 150, y2: h.anvilY + 6,
          radius: 18, role: 'anvil',
        },
        // Right sloped containment ramp preventing balls from falling behind anvil
        {
          type: 'segment',
          x1: h.anvilX + 155, y1: h.anvilY + 6,
          x2: CX + R, y2: CY + 45,
          radius: 18, role: 'anvil',
        },
      ];
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const h = computeHammer(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // 1. Sloped hazard feed ramp on left
      CAD.drawSteelCapsule(ctx, CX - R * 0.96, CY + 6, h.anvilX - 132, h.anvilY + 4, 28, { hazard: true, stripeW: 16 });

      // 2. Massive steel anvil block with yellow top striking strip
      CAD.drawSteelBar(ctx, h.anvilX - 155, h.anvilY - 14, 310, R * 0.72, { vertical: false, radius: 12, rivets: 5, rivetSize: 5 });
      ctx.fillStyle = CAD.getAccent();
      ctx.fillRect(h.anvilX - 148, h.anvilY - 18, 296, 14);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#101319';
      ctx.strokeRect(h.anvilX - 148, h.anvilY - 18, 296, 14);

      // 3. Rotating hammer arm & heavy hazard-faced hammer head
      ctx.save();
      ctx.translate(h.pivotX, h.pivotY);
      ctx.rotate(h.angle);

      // Arm beam
      CAD.drawSteelBar(ctx, -30, -18, h.armLen + 20, 36, { radius: 8, rivets: 5, rivetSize: 4.5 });

      // Massive hammer head at tip
      CAD.drawSteelBar(ctx, h.armLen - 78, -62, 156, 98, { radius: 10, rivets: 4, rivetSize: 5 });
      // Hazard striking plate on the anvil-facing side (-Y in local rotated space since angle ~ PI)
      CAD.drawHazardRect(ctx, h.armLen - 72, -80, 144, 24, 16);

      ctx.restore();

      // 4. Pivot bearing hub
      CAD.drawPivotHub(ctx, h.pivotX, h.pivotY, 44, CAD.getAccent());

      ctx.restore();
    },
  };
})();
