// Kategori: Motor & Mekanizmalar — 3 Çeneli Torna Aynası (Three-Jaw Lathe Chuck)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getChuck(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const freq = 2.0;
    const phase = simPhase * freq;
    const close = 0.5 - 0.5 * Math.cos(phase);
    const dClose = 0.5 * Math.sin(phase) * freq * speedMult;
    const spin = simPhase * 0.55;
    const omegaSpin = 0.55 * speedMult;

    const minTipR = 26;
    const maxTipR = R * 0.62;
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
    desc: '120° açılı üç kademeli çelik torna çenesi dönerek merkeze kapanır.',
    defaultQuestion: 'Torna {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1200, palette: 'ocean', ballStyle: 'glossy' },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX + 20, world.CY - 30, -80, 90, r, 0);
    },

    getColliders(world) {
      const ch = getChuck(world);
      const cols = [];
      for (const j of ch.jaws) {
        const px = -j.ay, py = j.ax;
        // Front clamping face of jaw (mover)
        cols.push({
          type: 'segment',
          x1: j.tx - px * 42, y1: j.ty - py * 42,
          x2: j.tx + px * 42, y2: j.ty + py * 42,
          radius: 18, vx: j.vx, vy: j.vy, role: 'mover',
        });
        // Jaw body rails
        cols.push({
          type: 'segment',
          x1: j.tx, y1: j.ty, x2: j.ox, y2: j.oy,
          radius: 44, vx: j.vx, vy: j.vy, role: 'mover',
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

      for (const j of ch.jaws) {
        ctx.save();
        ctx.translate(CX, CY);
        ctx.rotate(j.a);

        // Stepped heavy machined lathe jaw
        const x0 = j.tipR;
        const len = R - x0 + 40;
        CAD.drawSteelBar(ctx, x0, -44, len, 88, { radius: 7, rivets: 3, rivetSize: 5 });
        // Stepped inner precision grip block
        CAD.drawSteelBar(ctx, x0 - 4, -34, 52, 68, { radius: 5 });
        // Hazard clamping grip pad on leading face
        CAD.drawHazardRect(ctx, x0 - 12, -40, 18, 80, 12);

        ctx.restore();
      }

      ctx.restore();
    },
  };
})();
