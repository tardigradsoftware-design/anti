// Kategori: Kesici & Bıçaklar — Dev Makas (Giant Pair of Scissors)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getScissors(world) {
    const { CX, CY, simPhase, speedMult } = world;
    const pivotX = CX;
    const pivotY = CY + 86;
    const bladeLen = 355;
    const handleLen = 185;

    const freq = 2.65;
    const phase = simPhase * freq;
    // Open wide and snap completely shut (crossing slightly like real shears!)
    const open = -0.03 + 0.50 * (0.5 + 0.5 * Math.sin(phase));
    const dOpen = 0.50 * 0.5 * Math.cos(phase) * freq * speedMult;

    // Blade angles measured from -PI/2 (pointing straight up)
    const leftAngle = -Math.PI / 2 - open;
    const rightAngle = -Math.PI / 2 + open;

    return {
      pivotX, pivotY, bladeLen, handleLen,
      open,
      leftAngle, rightAngle,
      leftOmega: -dOpen, rightOmega: dOpen,
      baseY: CY + 312,
    };
  }

  window.TRD.machines['giant-scissors'] = {
    id: 'giant-scissors',
    category: 'kesici-ve-bicaklar',
    name: 'Dev Makas',
    badge: 'Hit',
    desc: 'Altın kulplu devasa çelik makas bıçakları ve hassas orta mil.',
    defaultQuestion: 'Makas {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1200 },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX, world.CY - 60, (world.rng() - 0.5) * 40, 40, r, 0);
      world.addBall(world.CX - 18, world.CY - 130, 15, 60, r, 3);
    },

    getColliders(world) {
      const sc = getScissors(world);
      const lx = sc.pivotX + Math.cos(sc.leftAngle) * sc.bladeLen;
      const ly = sc.pivotY + Math.sin(sc.leftAngle) * sc.bladeLen;
      const rx = sc.pivotX + Math.cos(sc.rightAngle) * sc.bladeLen;
      const ry = sc.pivotY + Math.sin(sc.rightAngle) * sc.bladeLen;

      // Handles extend opposite to blades
      const lhx = sc.pivotX - Math.cos(sc.leftAngle) * sc.handleLen;
      const lhy = sc.pivotY - Math.sin(sc.leftAngle) * sc.handleLen;
      const rhx = sc.pivotX - Math.cos(sc.rightAngle) * sc.handleLen;
      const rhy = sc.pivotY - Math.sin(sc.rightAngle) * sc.handleLen;

      return [
        // Left cutting blade (mover)
        {
          type: 'segment',
          x1: sc.pivotX, y1: sc.pivotY, x2: lx, y2: ly,
          radius: 18, px: sc.pivotX, py: sc.pivotY, omega: sc.leftOmega, role: 'mover',
        },
        // Right cutting blade (mover — opposing blades pinch each other!)
        {
          type: 'segment',
          x1: sc.pivotX, y1: sc.pivotY, x2: rx, y2: ry,
          radius: 18, px: sc.pivotX, py: sc.pivotY, omega: sc.rightOmega, role: 'mover',
        },
        // Left & right handles (also crush against base/ring)
        {
          type: 'segment',
          x1: sc.pivotX, y1: sc.pivotY, x2: lhx, y2: lhy,
          radius: 16, px: sc.pivotX, py: sc.pivotY, omega: sc.leftOmega, role: 'mover',
        },
        {
          type: 'segment',
          x1: sc.pivotX, y1: sc.pivotY, x2: rhx, y2: rhy,
          radius: 16, px: sc.pivotX, py: sc.pivotY, omega: sc.rightOmega, role: 'mover',
        },
        // Pivot hub
        { type: 'circle', x: sc.pivotX, y: sc.pivotY, r: 30, role: 'anvil' },
        // Wall-to-wall hazard base bar at bottom so zero balls trap underneath!
        {
          type: 'segment',
          x1: sc.pivotX - 360, y1: sc.baseY,
          x2: sc.pivotX + 360, y2: sc.baseY,
          radius: 22, role: 'anvil',
        },
        {
          type: 'segment',
          x1: sc.pivotX - 360, y1: sc.baseY + 56,
          x2: sc.pivotX + 360, y2: sc.baseY + 56,
          radius: 52, role: 'anvil',
        },
      ];
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const sc = getScissors(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // Solid wall-to-wall hazard base platform
      CAD.drawSteelBar(ctx, sc.pivotX - R, sc.baseY, R * 2, R, { radius: 4 });
      CAD.drawHazardRect(ctx, sc.pivotX - 340, sc.baseY - 14, 680, 28, 16);

      const drawHalf = (angle, flipSign) => {
        ctx.save();
        ctx.translate(sc.pivotX, sc.pivotY);
        ctx.rotate(angle);
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 14;

        // Golden circular finger handle on negative X side
        const ringX = -sc.handleLen;
        const ringY = flipSign * 14;
        // Handle shank
        CAD.drawSteelBar(ctx, -sc.handleLen + 20, -10, sc.handleLen - 16, 20, { radius: 6 });

        // Finger ring loop in warm gold/amber
        ctx.beginPath();
        ctx.arc(ringX, ringY, 44, 0, Math.PI * 2);
        ctx.lineWidth = 16;
        ctx.strokeStyle = CAD.getAccent();
        ctx.stroke();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#11141a';
        ctx.beginPath();
        ctx.arc(ringX, ringY, 52, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ringX, ringY, 36, 0, Math.PI * 2);
        ctx.stroke();

        // Tapered heavy steel scissor blade on positive X side
        ctx.beginPath();
        ctx.moveTo(-18, -flipSign * 14);
        ctx.lineTo(sc.bladeLen, -flipSign * 4);
        ctx.lineTo(sc.bladeLen - 28, flipSign * 26);
        ctx.lineTo(-18, flipSign * 28);
        ctx.closePath();

        const bg = ctx.createLinearGradient(0, -28, 0, 28);
        bg.addColorStop(0, '#eef3fb');
        bg.addColorStop(0.4, '#9ea8ba');
        bg.addColorStop(1, '#363d49');
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = '#0e1117';
        ctx.stroke();

        // Honed cutting edge shine
        ctx.beginPath();
        ctx.moveTo(0, -flipSign * 12);
        ctx.lineTo(sc.bladeLen - 4, -flipSign * 3);
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.stroke();

        ctx.restore();
      };

      drawHalf(sc.leftAngle, -1);
      drawHalf(sc.rightAngle, 1);

      // Central machined pivot bolt
      CAD.drawPivotHub(ctx, sc.pivotX, sc.pivotY, 30, CAD.getAccent());

      ctx.restore();
    },
  };
})();
