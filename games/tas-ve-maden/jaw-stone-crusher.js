// Kategori: Taş & Maden Kırma — Çeneli Taş Kırıcı (Industrial Mining Jaw Stone Crusher)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getJawCrusher(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const freq = 2.9;
    const phase = simPhase * freq;

    // Eccentric flywheel pivot at top-left drives heavy oscillating jaw plate
    const pivotX = CX - 220;
    const pivotY = CY - 245;
    const jawLen = 470;
    const baseAngle = 1.24; // slanted steeply inward toward fixed right jaw
    const swingAmp = 0.24;
    const swing = Math.sin(phase) * swingAmp;
    const omega = Math.cos(phase) * swingAmp * freq * speedMult;
    const jawAngle = baseAngle + swing;

    const jx2 = pivotX + Math.cos(jawAngle) * jawLen;
    const jy2 = pivotY + Math.sin(jawAngle) * jawLen;

    // Fixed serrated steel jaw plate on right + bottom closing hopper floor
    const fx1 = CX + 225, fy1 = CY - 245;
    const fx2 = CX + 52,  fy2 = CY + 225;

    const floorY = CY + 235;
    return { pivotX, pivotY, jawLen, jawAngle, omega, jx2, jy2, fx1, fy1, fx2, fy2, floorY };
  }

  window.TRD.machines['jaw-stone-crusher'] = {
    id: 'jaw-stone-crusher',
    category: 'tas-ve-maden',
    name: 'Çeneli Taş Kırıcı',
    badge: 'Viral',
    desc: 'Dişli ağır dökme demir maden çenesi doğal kayaları ve maden taşlarını sıkıştırıp kırar.',
    defaultQuestion: 'Taş kırıcı {N} kayayı ezebilir mi?',
    defaults: {
      targetCount: 1000,
      ballStyle: 'stone',
      palette: 'mineral',
      background: 'quarry',
      machineTheme: 'titanium',
      soundPack: 'stone',
      splitCount: 2,
    },

    spawnInitial(world) {
      // Spawn 2 heavy starting granite boulders inside the crushing throat
      world.addBall(world.CX - 25, world.CY - 120, 20, 40, 56, 0);
      world.addBall(world.CX + 35, world.CY - 200, -15, 30, 46, 1);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const j = getJawCrusher(world);
      const cols = [
        // Moving serrated manganese steel jaw (mover)
        {
          type: 'segment',
          x1: j.pivotX, y1: j.pivotY,
          x2: j.jx2, y2: j.jy2,
          radius: 26, px: j.pivotX, py: j.pivotY, omega: j.omega, role: 'mover',
        },
        // Fixed opposing serrated jaw plate (anvil)
        {
          type: 'segment',
          x1: j.fx1, y1: j.fy1,
          x2: j.fx2, y2: j.fy2,
          radius: 26, role: 'anvil',
        },
        // Reinforced bottom rock bed (wall to wall so stones stay in crushing throat)
        {
          type: 'segment',
          x1: CX - R, y1: j.floorY,
          x2: CX + R, y2: j.floorY,
          radius: 24, role: 'anvil',
        },
        // Upper hopper funnel chutes guiding stones back into V-throat
        {
          type: 'segment',
          x1: CX - R, y1: CY - 150,
          x2: j.pivotX, y2: j.pivotY,
          radius: 20, role: 'anvil',
        },
        {
          type: 'segment',
          x1: CX + R, y1: CY - 150,
          x2: j.fx1, y2: j.fy1,
          radius: 20, role: 'anvil',
        },
      ];

      // Add serrated crusher teeth nodes along the moving jaw for authentic rock-crunching grip
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const tx = j.pivotX + (j.jx2 - j.pivotX) * t + Math.sin(j.jawAngle) * 18;
        const ty = j.pivotY + (j.jy2 - j.pivotY) * t - Math.cos(j.jawAngle) * 18;
        cols.push({
          type: 'circle',
          x: tx, y: ty, r: 16,
          vx: -j.omega * (ty - j.pivotY),
          vy: j.omega * (tx - j.pivotX),
          role: 'mover',
        });
      }
      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const j = getJawCrusher(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // 1. Heavy bedrock crusher base slab
      CAD.drawSteelBar(ctx, CX - R, j.floorY - 12, R * 2, R, { radius: 4, rivets: 7, rivetSize: 5 });
      CAD.drawHazardRect(ctx, CX - 260, j.floorY - 18, 520, 22, 18);

      // 2. Fixed right cast-iron ribbed jaw housing
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(j.fx1, j.fy1);
      ctx.lineTo(CX + R + 20, j.fy1 - 30);
      ctx.lineTo(CX + R + 20, j.floorY);
      ctx.lineTo(j.fx2, j.fy2);
      ctx.closePath();
      ctx.fillStyle = '#20252f';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0d1016';
      ctx.stroke();
      ctx.restore();
      CAD.drawSteelCapsule(ctx, j.fx1, j.fy1, j.fx2, j.fy2, 42, { radius: 8, rivets: 5 });

      // Serrated fixed jaw teeth
      const fAng = Math.atan2(j.fy2 - j.fy1, j.fx2 - j.fx1);
      ctx.save();
      ctx.translate(j.fx1, j.fy1);
      ctx.rotate(fAng);
      const fLen = Math.hypot(j.fx2 - j.fx1, j.fy2 - j.fy1);
      ctx.fillStyle = CAD.getAccent();
      for (let d = 55; d < fLen - 45; d += 56) {
        ctx.beginPath();
        ctx.moveTo(d - 16, 18);
        ctx.lineTo(d, 34);
        ctx.lineTo(d + 16, 18);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#0e1016';
        ctx.stroke();
      }
      ctx.restore();

      // 3. Moving oscillating heavy manganese-steel jaw with serrated crusher teeth
      ctx.save();
      ctx.translate(j.pivotX, j.pivotY);
      ctx.rotate(j.jawAngle);

      // Heavy cast steel backing arm
      CAD.drawSteelBar(ctx, -20, -42, j.jawLen + 20, 68, { radius: 10, rivets: 6, rivetSize: 5 });

      // Serrated hardened manganese teeth facing right (-Y side in local rotated frame)
      ctx.fillStyle = CAD.getAccent();
      for (let d = 62; d < j.jawLen - 40; d += 58) {
        ctx.beginPath();
        ctx.moveTo(d - 17, -40);
        ctx.lineTo(d, -58);
        ctx.lineTo(d + 17, -40);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#0d1016';
        ctx.stroke();
      }
      ctx.restore();

      // Heavy eccentric drive flywheel hub at top-left pivot
      CAD.drawPivotHub(ctx, j.pivotX, j.pivotY, 54);
      // Fixed upper bolster hub on right
      CAD.drawPivotHub(ctx, j.fx1, j.fy1, 32);

      ctx.restore();
    },
  };
})();
