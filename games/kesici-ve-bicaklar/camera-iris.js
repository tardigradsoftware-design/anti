// Kategori: Kesici & Bıçaklar — Dev Kamera İrisi (Giant Camera Iris — Viral Yeni Stil)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getIris(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const blades = 8;
    const freq = 1.65;
    const phase = simPhase * freq;
    // Aperture cycles between wide open and tight crushing pinch!
    const close = 0.5 - 0.5 * Math.cos(phase);
    const dClose = 0.5 * Math.sin(phase) * freq * speedMult;

    const pivotR = R - 18;
    const bladeLen = R * 0.88;
    const baseTilt = 0.36; // wide open angle
    const closeSpan = 0.72; // swings inward toward center!
    const swing = baseTilt + close * closeSpan;
    const omega = dClose * closeSpan;
    const slowSpin = simPhase * 0.28;

    const list = [];
    for (let i = 0; i < blades; i++) {
      const a = slowSpin + (i / blades) * Math.PI * 2;
      const px = CX + Math.cos(a) * pivotR;
      const py = CY + Math.sin(a) * pivotR;
      const bladeAngle = a + Math.PI / 2 + swing;
      const tx = px + Math.cos(bladeAngle) * bladeLen;
      const ty = py + Math.sin(bladeAngle) * bladeLen;
      list.push({ px, py, tx, ty, bladeAngle, omega, a });
    }
    return { list, blades, close, bladeLen };
  }

  window.TRD.machines['camera-iris'] = {
    id: 'camera-iris',
    category: 'kesici-ve-bicaklar',
    name: 'Dev Kamera İrisi',
    badge: 'Viral',
    desc: '8 kavisli çelik diyafram bıçağı merkeze doğru kapanıp topları sıkıştırır.',
    defaultQuestion: 'İris {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1500, palette: 'neon', ballStyle: 'neon', background: 'midnight' },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX + (world.rng() - 0.5) * 40, world.CY - 50, (world.rng() - 0.5) * 160, 120, r, 0);
    },

    getColliders(world) {
      const iris = getIris(world);
      return iris.list.map((b) => ({
        type: 'segment',
        x1: b.px, y1: b.py,
        x2: b.tx, y2: b.ty,
        radius: 15,
        px: b.px, py: b.py,
        omega: b.omega,
        role: 'mover',
      }));
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const iris = getIris(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      for (let i = 0; i < iris.list.length; i++) {
        const b = iris.list[i];
        ctx.save();
        ctx.translate(b.px, b.py);
        ctx.rotate(b.bladeAngle);
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 12;

        // Curved sleek iris aperture blade
        ctx.beginPath();
        ctx.moveTo(-12, -16);
        ctx.quadraticCurveTo(iris.bladeLen * 0.52, -34, iris.bladeLen, -6);
        ctx.lineTo(iris.bladeLen - 16, 16);
        ctx.quadraticCurveTo(iris.bladeLen * 0.45, 22, -12, 18);
        ctx.closePath();

        const g = ctx.createLinearGradient(0, -24, iris.bladeLen, 20);
        g.addColorStop(0, '#3a4252');
        g.addColorStop(0.4, '#a6b2c6');
        g.addColorStop(0.85, '#dce4f0');
        g.addColorStop(1, '#5d677a');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = '#0e1118';
        ctx.stroke();

        // Gold accent edge on leading cutting curve
        ctx.beginPath();
        ctx.moveTo(10, -14);
        ctx.quadraticCurveTo(iris.bladeLen * 0.52, -30, iris.bladeLen - 2, -6);
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = '#f5a623';
        ctx.stroke();

        ctx.restore();

        // Outer hinge pin rivet
        CAD.drawPivotHub(ctx, b.px, b.py, 15, '#f5a623');
      }

      ctx.restore();
    },
  };
})();
