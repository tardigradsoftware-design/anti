// Kategori: Motor & Mekanizmalar — 5 Silindirli Radyal Motor (Radial Engine)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getRadial(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const count = 5;
    const omega = 3.2 * speedMult;
    const theta = simPhase * 3.2;
    const starRot = simPhase * 0.75; // smooth tumbling radial star sweeps the entire ring!
    const crankR = 78;
    const pinX = CX + Math.cos(theta) * crankR;
    const pinY = CY + Math.sin(theta) * crankR;
    const rodLen = 308;

    const pistons = [];
    for (let i = 0; i < count; i++) {
      const a = starRot - Math.PI / 2 + (i / count) * Math.PI * 2;
      const ax = Math.cos(a), ay = Math.sin(a);
      const relX = pinX - CX, relY = pinY - CY;
      const proj = relX * ax + relY * ay;
      const perp = relX * (-ay) + relY * ax;
      const root = Math.sqrt(Math.max(100, rodLen * rodLen - perp * perp));
      const dist = proj + root;

      const dPinX = -Math.sin(theta) * crankR * omega;
      const dPinY = Math.cos(theta) * crankR * omega;
      const dProj = dPinX * ax + dPinY * ay;
      const dPerp = dPinX * (-ay) + dPinY * ax;
      const dDist = dProj - (perp * dPerp) / root;

      const px = CX + ax * dist;
      const py = CY + ay * dist;
      const faceDist = Math.min(R - 4, dist + 46);
      pistons.push({
        a, ax, ay, dist,
        px, py,
        faceX: CX + ax * faceDist,
        faceY: CY + ay * faceDist,
        vx: ax * dDist,
        vy: ay * dDist,
      });
    }
    return { pinX, pinY, pistons };
  }

  window.TRD.machines['radial-engine'] = {
    id: 'radial-engine',
    category: 'motor-ve-mekanizmalar',
    name: 'Radyal Motor (5 Silindir)',
    badge: 'Viral',
    desc: 'Yıldız dizilimli 5 piston sırayla dış çelik halkaya vurarak topları böler.',
    defaultQuestion: 'Radyal motor {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1400, pace: 1.05, palette: 'ember', ballStyle: 'chrome' },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX + 130, world.CY - 220, -40, 60, r, 0);
      world.addBall(world.CX - 180, world.CY + 180, 40, -60, r, 3);
    },

    getColliders(world) {
      const { CX, CY } = world;
      const rad = getRadial(world);
      const cols = [{ type: 'circle', x: CX, y: CY, r: 58, role: 'anvil' }];

      for (const p of rad.pistons) {
        const tx = -p.ay, ty = p.ax;
        cols.push({
          type: 'segment',
          x1: p.faceX - tx * 78, y1: p.faceY - ty * 78,
          x2: p.faceX + tx * 78, y2: p.faceY + ty * 78,
          radius: 22, vx: p.vx, vy: p.vy, role: 'mover',
        });
        cols.push({
          type: 'segment',
          x1: rad.pinX, y1: rad.pinY, x2: p.px, y2: p.py,
          radius: 12, vx: p.vx * 0.5, vy: p.vy * 0.5, role: 'deflector',
        });
      }
      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const rad = getRadial(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // Connecting rods
      for (const p of rad.pistons) {
        CAD.drawSteelCapsule(ctx, rad.pinX, rad.pinY, p.px, p.py, 18, { radius: 6 });
      }

      // 5 Radial steel pistons with yellow faces
      for (const p of rad.pistons) {
        ctx.save();
        ctx.translate(p.px, p.py);
        ctx.rotate(p.a - Math.PI / 2);

        CAD.drawSteelBar(ctx, -56, -24, 112, 62, { vertical: true, radius: 7 });
        CAD.drawPivotHub(ctx, 0, 0, 14, '#a7b0bf');

        // Yellow striking crown
        ctx.fillStyle = CAD.getAccent();
        ctx.beginPath();
        ctx.roundRect(-64, 34, 128, 18, 5);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0e1015';
        ctx.stroke();
        CAD.drawRivet(ctx, -40, 43, 3.8);
        CAD.drawRivet(ctx, 40, 43, 3.8);

        ctx.restore();
      }

      // Central hub & crankpin
      CAD.drawPivotHub(ctx, CX, CY, 56, CAD.getAccent());
      CAD.drawSteelCapsule(ctx, CX, CY, rad.pinX, rad.pinY, 20, { radius: 8 });
      CAD.drawPivotHub(ctx, rad.pinX, rad.pinY, 17, '#ffd166');

      ctx.restore();
    },
  };
})();
