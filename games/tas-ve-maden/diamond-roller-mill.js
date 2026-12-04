// Kategori: Taş & Maden Kırma — Silindirli Taş Ezici (Twin Spiked Quarry Roller Mill)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getRollers(world) {
    const { CX, CY, simPhase, speedMult } = world;
    const drumR = 178;
    // Slight breathing oscillation in roller gap so stones get fed and crushed continuously!
    const pulse = 8 * Math.sin(simPhase * 3.1);
    const sep = 186 + pulse;
    const gy = CY + 96;
    const omega = 2.6 * speedMult;
    const angle = simPhase * 2.6;
    return {
      left: { x: CX - sep, y: gy, r: drumR, angle, omega, vx: -8 * 3.1 * Math.cos(simPhase * 3.1) * speedMult },
      right: { x: CX + sep, y: gy, r: drumR, angle: -angle + Math.PI / 10, omega: -omega, vx: 8 * 3.1 * Math.cos(simPhase * 3.1) * speedMult },
    };
  }

  window.TRD.machines['diamond-roller-mill'] = {
    id: 'diamond-roller-mill',
    category: 'tas-ve-maden',
    name: 'Silindirli Taş Ezici',
    badge: 'Hit',
    desc: 'Çivili ikiz maden tamburları kayaları ve kristalleri yüksek basınçla ezer.',
    defaultQuestion: 'Silindir {N} taşı parçalayabilir mi?',
    defaults: {
      targetCount: 1100,
      ballStyle: 'stone',
      palette: 'mineral',
      background: 'quarry',
      machineTheme: 'titanium',
      soundPack: 'stone',
      splitCount: 2,
    },

    spawnInitial(world) {
      world.addBall(world.CX - 20, world.CY - 210, 30, 60, 52, 0);
      world.addBall(world.CX + 40, world.CY - 260, -20, 40, 44, 2);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const rl = getRollers(world);
      const cols = [];

      for (const drum of [rl.left, rl.right]) {
        cols.push({
          type: 'circle',
          x: drum.x, y: drum.y, r: drum.r * 0.88,
          vx: drum.vx, vy: 0, omega: drum.omega,
          role: 'mover',
        });
        // 10 hardened tungsten crusher lugs per drum
        const lugs = 10;
        for (let i = 0; i < lugs; i++) {
          const a = drum.angle + (i / lugs) * Math.PI * 2;
          const lx = drum.x + Math.cos(a) * (drum.r * 0.96);
          const ly = drum.y + Math.sin(a) * (drum.r * 0.96);
          cols.push({
            type: 'circle',
            x: lx, y: ly, r: 22,
            vx: drum.vx - drum.omega * (ly - drum.y),
            vy: drum.omega * (lx - drum.x),
            role: 'mover',
          });
        }
      }

      // Central tungsten anvil saddle below rollers + angled side feed chutes
      cols.push({ type: 'segment', x1: CX - 145, y1: CY + 295, x2: CX, y2: CY + 178, radius: 22, role: 'anvil' });
      cols.push({ type: 'segment', x1: CX + 145, y1: CY + 295, x2: CX, y2: CY + 178, radius: 22, role: 'anvil' });
      cols.push({ type: 'segment', x1: CX - R, y1: CY - 190, x2: CX - R + 125, y2: CY - 45, radius: 18, role: 'anvil' });
      cols.push({ type: 'segment', x1: CX + R, y1: CY - 190, x2: CX + R - 125, y2: CY - 45, radius: 18, role: 'anvil' });

      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const rl = getRollers(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // Upper feed chutes
      CAD.drawSteelCapsule(ctx, CX - R - 10, CY - 198, CX - R + 125, CY - 45, 28, { hazard: true, stripeW: 16 });
      CAD.drawSteelCapsule(ctx, CX + R + 10, CY - 198, CX + R - 125, CY - 45, 28, { hazard: true, stripeW: 16 });

      // Lower reinforced saddle anvil
      ctx.beginPath();
      ctx.moveTo(CX - 180, CY + R + 10);
      ctx.lineTo(CX, CY + 172);
      ctx.lineTo(CX + 180, CY + R + 10);
      ctx.closePath();
      ctx.fillStyle = '#1d222c';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#0d1016';
      ctx.stroke();
      CAD.drawSteelCapsule(ctx, CX - 145, CY + 295, CX, CY + 178, 24, { hazard: true, stripeW: 14 });
      CAD.drawSteelCapsule(ctx, CX + 145, CY + 295, CX, CY + 178, 24, { hazard: true, stripeW: 14 });

      // Heavy spiked industrial crusher drums
      const drawDrum = (d) => {
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.angle);
        ctx.shadowColor = 'rgba(0,0,0,0.62)';
        ctx.shadowBlur = 18;

        // 10 hardened trapezoidal crusher spikes around drum perimeter
        const lugs = 10;
        for (let i = 0; i < lugs; i++) {
          ctx.save();
          ctx.rotate((i / lugs) * Math.PI * 2);
          ctx.beginPath();
          ctx.moveTo(d.r * 0.80, -18);
          ctx.lineTo(d.r * 1.04, -10);
          ctx.lineTo(d.r * 1.04, 10);
          ctx.lineTo(d.r * 0.80, 18);
          ctx.closePath();
          ctx.fillStyle = i % 2 === 0 ? CAD.getAccent() : '#98a4b8';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#0e1016';
          ctx.stroke();
          ctx.restore();
        }

        // Solid cast-steel drum body
        const g = ctx.createRadialGradient(-d.r * 0.25, -d.r * 0.25, 16, 0, 0, d.r * 0.86);
        g.addColorStop(0, '#cfd8e6');
        g.addColorStop(0.5, '#6a7487');
        g.addColorStop(1, '#1f242e');
        ctx.beginPath();
        ctx.arc(0, 0, d.r * 0.86, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#0d1016';
        ctx.stroke();

        // Recessed heavy bolt circle
        ctx.beginPath();
        ctx.arc(0, 0, d.r * 0.58, 0, Math.PI * 2);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.stroke();

        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          CAD.drawRivet(ctx, Math.cos(a) * d.r * 0.58, Math.sin(a) * d.r * 0.58, 6);
        }

        CAD.drawPivotHub(ctx, 0, 0, 48);
        ctx.restore();
      };

      drawDrum(rl.left);
      drawDrum(rl.right);

      ctx.restore();
    },
  };
})();
