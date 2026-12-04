// Kategori: Motor & Mekanizmalar — V-Twin Motor (Viral Flagship Machine)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getVTwin(world) {
    const { CX, CY, simPhase, speedMult } = world;
    const crankX = CX;
    const crankY = CY - 24;
    const crankR = 70;
    const omega = 3.4 * speedMult;
    const theta = simPhase * 3.4;

    // Eccentric crankpin position
    const pinX = crankX + Math.cos(theta) * crankR;
    const pinY = crankY + Math.sin(theta) * crankR;

    // Two angled V-cylinders pointing down-left and down-right at +/- 38 deg from vertical
    const spread = 0.66;
    const dirs = [
      { ax: -Math.sin(spread), ay: Math.cos(spread), angle: Math.PI / 2 + spread }, // Left cylinder
      { ax:  Math.sin(spread), ay: Math.cos(spread), angle: Math.PI / 2 - spread }, // Right cylinder
    ];

    const rodLen = 188;
    const anvilDist = 318; // exact BDC pinch clearance against V-cradle!

    const pistons = dirs.map((d) => {
      const relX = pinX - crankX;
      const relY = pinY - crankY;
      const proj = relX * d.ax + relY * d.ay;
      const perp = relX * (-d.ay) + relY * d.ax;
      const root = Math.sqrt(Math.max(100, rodLen * rodLen - perp * perp));
      const dist = proj + root;

      const dPinX = -Math.sin(theta) * crankR * omega;
      const dPinY = Math.cos(theta) * crankR * omega;
      const dProj = dPinX * d.ax + dPinY * d.ay;
      const dPerp = dPinX * (-d.ay) + dPinY * d.ax;
      const dDist = dProj - (perp * dPerp) / root;

      const px = crankX + d.ax * dist;
      const py = crankY + d.ay * dist;
      const faceX = crankX + d.ax * (dist + 44);
      const faceY = crankY + d.ay * (dist + 44);

      return {
        ax: d.ax, ay: d.ay, angle: d.angle,
        dist, px, py, faceX, faceY,
        vx: d.ax * dDist, vy: d.ay * dDist,
        anvilX: crankX + d.ax * anvilDist,
        anvilY: crankY + d.ay * anvilDist,
      };
    });

    return { crankX, crankY, crankR, theta, pinX, pinY, pistons, anvilDist };
  }

  window.TRD.machines['v-twin-engine'] = {
    id: 'v-twin-engine',
    category: 'motor-ve-mekanizmalar',
    name: 'V-Twin Motor',
    badge: 'Viral',
    desc: 'Krank miline bağlı iki açılı çelik piston ve V-şekilli sarı-siyah hazne.',
    defaultQuestion: 'Motor {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1000, palette: 'neon', ballStyle: 'neon', background: 'midnight' },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      // Drop straight into the active crushing pocket between piston crown & V-cradle
      world.addBall(world.CX - 140, world.CY + 150, 20, 40, r, 0);
      world.addBall(world.CX + 140, world.CY + 150, -20, 40, r, 2);
    },

    getColliders(world) {
      const v = getVTwin(world);
      const cols = [];

      // Central crank hub + lower V-vertex splitter cone funneling balls under both piston crowns!
      cols.push({ type: 'circle', x: v.crankX, y: v.crankY, r: 58, role: 'anvil' });
      cols.push({ type: 'circle', x: v.crankX, y: v.crankY + 345, r: 62, role: 'anvil' });

      for (const p of v.pistons) {
        const tx = -p.ay, ty = p.ax;
        const headHalfW = 104;

        // Moving piston crown striking face (mover!)
        cols.push({
          type: 'segment',
          x1: p.faceX - tx * headHalfW, y1: p.faceY - ty * headHalfW,
          x2: p.faceX + tx * headHalfW, y2: p.faceY + ty * headHalfW,
          radius: 26, vx: p.vx, vy: p.vy, role: 'mover',
        });

        // Piston body cylinder sides
        cols.push({
          type: 'segment',
          x1: p.px - tx * 62, y1: p.py - ty * 62,
          x2: p.faceX - tx * 62, y2: p.faceY - ty * 62,
          radius: 16, vx: p.vx, vy: p.vy, role: 'mover',
        });
        cols.push({
          type: 'segment',
          x1: p.px + tx * 62, y1: p.py + ty * 62,
          x2: p.faceX + tx * 62, y2: p.faceY + ty * 62,
          radius: 16, vx: p.vx, vy: p.vy, role: 'mover',
        });

        // Connecting rod
        cols.push({
          type: 'segment',
          x1: v.pinX, y1: v.pinY, x2: p.px, y2: p.py,
          radius: 13, vx: p.vx * 0.5, vy: p.vy * 0.5, role: 'deflector',
        });

        // Wide reinforced V-shaped hazard cradle anvil wall (solid backing prevents punch-through!)
        cols.push({
          type: 'segment',
          x1: p.anvilX - tx * 220, y1: p.anvilY - ty * 220,
          x2: p.anvilX + tx * 220, y2: p.anvilY + ty * 220,
          radius: 28, role: 'anvil',
        });
        // Solid lower backing block behind each V-wall so balls never slip underneath
        cols.push({
          type: 'segment',
          x1: p.anvilX + p.ax * 58 - tx * 220, y1: p.anvilY + p.ay * 58 - ty * 220,
          x2: p.anvilX + p.ax * 58 + tx * 220, y2: p.anvilY + p.ay * 58 + ty * 220,
          radius: 48, role: 'anvil',
        });
      }
      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const v = getVTwin(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // 1. Lower V-shaped hazard-striped anvil cradle walls (wall-to-vertex)
      for (const p of v.pistons) {
        const tx = -p.ay, ty = p.ax;
        const x1 = p.anvilX - tx * 212;
        const y1 = p.anvilY - ty * 212;
        const x2 = p.anvilX + tx * 212;
        const y2 = p.anvilY + ty * 212;

        // Dark backing under cradle
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2 + p.ax * 140, y2 + p.ay * 140);
        ctx.lineTo(x1 + p.ax * 140, y1 + p.ay * 140);
        ctx.closePath();
        ctx.fillStyle = '#141821';
        ctx.fill();
        ctx.restore();

        CAD.drawSteelCapsule(ctx, x1, y1, x2, y2, 32, { hazard: true, stripeW: 16 });
      }
      // Central machined V-vertex steel splitter hub
      CAD.drawPivotHub(ctx, v.crankX, v.crankY + 345, 58);

      // 2. Connecting rods (from crankpin to each piston wrist pin)
      for (const p of v.pistons) {
        CAD.drawSteelCapsule(ctx, v.pinX, v.pinY, p.px, p.py, 22, { radius: 8, rivets: 0 });
      }

      // 3. Machined cylindrical steel pistons with yellow riveted crown flange!
      for (const p of v.pistons) {
        ctx.save();
        ctx.translate(p.px, p.py);
        ctx.rotate(p.angle - Math.PI / 2);

        // Brushed cylindrical steel body (horizontal gradient across cylinder width -> true 3D metal cylinder!)
        const cylW = 132;
        const cylH = 98;
        const cg = ctx.createLinearGradient(-cylW / 2, 0, cylW / 2, 0);
        cg.addColorStop(0, '#363d4a');
        cg.addColorStop(0.24, '#b8c2d2');
        cg.addColorStop(0.45, '#eef3fa');
        cg.addColorStop(0.75, '#6c7688');
        cg.addColorStop(1, '#242932');

        ctx.shadowColor = 'rgba(0,0,0,0.6)';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.roundRect(-cylW / 2, -48, cylW, cylH, 8);
        ctx.fillStyle = cg;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = '#0f1218';
        ctx.stroke();

        // Piston compression rings
        ctx.strokeStyle = 'rgba(20, 24, 32, 0.55)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-cylW / 2 + 4, 18); ctx.lineTo(cylW / 2 - 4, 18);
        ctx.moveTo(-cylW / 2 + 4, 28); ctx.lineTo(cylW / 2 - 4, 28);
        ctx.stroke();

        // Wrist pin bearing hole in piston center
        CAD.drawPivotHub(ctx, 0, -6, 17, '#a7b0bf');

        // Wide golden-amber riveted striking plate flange (matching Splitworks V-Twin look!)
        const plateW = 196;
        const plateH = 22;
        ctx.fillStyle = CAD.getAccent();
        ctx.beginPath();
        ctx.roundRect(-plateW / 2, 38, plateW, plateH, 5);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0e1015';
        ctx.stroke();

        // Crisp silver rivets along the yellow flange
        for (const rx of [-76, -32, 32, 76]) {
          CAD.drawRivet(ctx, rx, 49, 4.4);
        }

        ctx.restore();
      }

      // 4. Central rotating golden-ringed crank hub + eccentric counterweight pin
      CAD.drawPivotHub(ctx, v.crankX, v.crankY, 58, CAD.getAccent());
      // Crank arm highlight & pin
      CAD.drawSteelCapsule(ctx, v.crankX, v.crankY, v.pinX, v.pinY, 22, { radius: 9 });
      CAD.drawPivotHub(ctx, v.pinX, v.pinY, 18, '#ffd166');

      ctx.restore();
    },
  };
})();
