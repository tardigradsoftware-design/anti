// Kategori: Motor & Mekanizmalar — 3 Çeneli Torna Aynası (Three-Jaw Lathe Chuck)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getChuck(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const freq = 2.4;
    const phase = simPhase * freq;
    const close = 0.5 - 0.5 * Math.cos(phase);
    const dClose = 0.5 * Math.sin(phase) * freq * speedMult;
    const spin = simPhase * 1.15;
    const omegaSpin = 1.15 * speedMult;

    const minTipR = 54; // closes tightly right onto the 46px central steel mandrel!
    const maxTipR = R * 0.68;
    const tipR = maxTipR - close * (maxTipR - minTipR);
    const vRad = -dClose * (maxTipR - minTipR);

    const jaws = [];
    for (let i = 0; i < 3; i++) {
      const a = spin + (i / 3) * Math.PI * 2;
      const ax = Math.cos(a), ay = Math.sin(a);
      jaws.push({
        a, ax, ay,
        tipR,
        tx: CX + ax * tipR,
        ty: CY + ay * tipR,
        ox: CX + ax * (R + 20),
        oy: CY + ay * (R + 20),
        vx: ax * vRad - omegaSpin * (ay * tipR),
        vy: ay * vRad + omegaSpin * (ax * tipR),
        omegaSpin,
      });
    }
    return { jaws, tipR };
  }

  window.TRD.machines['three-jaw-chuck'] = {
    id: 'three-jaw-chuck',
    category: 'motor-ve-mekanizmalar',
    name: '3 Çeneli Torna Aynası',
    badge: 'Klasik',
    desc: '120° açılı üç kademeli çelik torna çenesi dönerek merkez mile sıkıştırır.',
    defaultQuestion: 'Torna {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1200, gravity: 450, bounce: 0.72, palette: 'ocean', ballStyle: 'chrome' },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX + 95, world.CY - 90, -80, 90, r, 0);
      world.addBall(world.CX - 95, world.CY + 70, 80, -70, r, 3);
    },

    getColliders(world) {
      const { CX, CY } = world;
      const ch = getChuck(world);
      const cols = [
        // Central steel lathe mandrel anvil
        { type: 'circle', x: CX, y: CY, r: 46, role: 'anvil' },
      ];
      for (const j of ch.jaws) {
        const px = -j.ay, py = j.ax;
        // Front clamping face of jaw (mover)
        cols.push({
          type: 'segment',
          x1: j.tx - px * 54, y1: j.ty - py * 54,
          x2: j.tx + px * 54, y2: j.ty + py * 54,
          radius: 20, vx: j.vx, vy: j.vy, role: 'mover',
        });
        // Jaw body rails sweeping around chamber (mover — pinches against outer steel ring!)
        cols.push({
          type: 'segment',
          x1: j.tx, y1: j.ty, x2: j.ox, y2: j.oy,
          radius: 48, vx: j.vx, vy: j.vy, role: 'mover',
        });
      }
      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const ch = getChuck(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // Central steel lathe mandrel
      CAD.drawPivotHub(ctx, CX, CY, 46);

      for (const j of ch.jaws) {
        ctx.save();
        ctx.translate(CX, CY);
        ctx.rotate(j.a);

        const x0 = j.tipR;
        const len = R - x0 + 40;
        CAD.drawSteelBar(ctx, x0, -48, len, 96, { radius: 7, rivets: 3, rivetSize: 5 });
        CAD.drawSteelBar(ctx, x0 - 4, -38, 54, 76, { radius: 5 });
        CAD.drawHazardRect(ctx, x0 - 12, -46, 18, 92, 12);

        ctx.restore();
      }

      ctx.restore();
    },
  };
})();
