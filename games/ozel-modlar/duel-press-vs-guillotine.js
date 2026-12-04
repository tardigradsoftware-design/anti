// Kategori: Özel Viral Modlar — Düello: Hidrolik Pres vs Giyotin (First to Target Wins!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getChambers(world) {
    const r = 242;
    return [
      { id: 0, name: 'PRES', cx: 282, cy: 1090, r },
      { id: 1, name: 'GİYOTİN', cx: 798, cy: 1090, r },
    ];
  }

  function getDualMotion(world, ch0, ch1) {
    const { simPhase, speedMult } = world;
    const freq = 2.4;

    // Chamber 0: Mini Hydraulic Press
    const pWave = 0.5 - 0.5 * Math.cos(simPhase * freq);
    const pDWave = 0.5 * Math.sin(simPhase * freq) * freq * speedMult;
    const pAnvilY = ch0.cy + ch0.r * 0.44;
    const pTopY = ch0.cy - ch0.r * 0.45;
    const pHeadY = pTopY + pWave * (pAnvilY - 18 - pTopY);
    const pHeadVy = pDWave * (pAnvilY - 18 - pTopY);

    // Chamber 1: Mini Angled Guillotine
    const raw = ((simPhase * freq + 1.1) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    let gt = 0, gdt = 0;
    if (raw < Math.PI * 1.35) {
      gt = 1 - raw / (Math.PI * 1.35);
      gdt = -(1 / (Math.PI * 1.35)) * freq * speedMult;
    } else {
      const u = (raw - Math.PI * 1.35) / (Math.PI * 0.65);
      gt = u * u * u;
      gdt = (3 * u * u) / (Math.PI * 0.65) * freq * speedMult;
    }
    const gAnvilY = ch1.cy + ch1.r * 0.44;
    const gTopY = ch1.cy - ch1.r * 0.45;
    const gMidY = gTopY + gt * (gAnvilY - 14 - gTopY);
    const gVy = gdt * (gAnvilY - 14 - gTopY);

    return { pAnvilY, pHeadY, pHeadVy, gAnvilY, gMidY, gVy, halfW: 224, slope: 44 };
  }

  window.TRD.machines['duel-press-vs-guillotine'] = {
    id: 'duel-press-vs-guillotine',
    category: 'ozel-modlar',
    name: 'Düello: Pres vs Giyotin',
    badge: 'Hit',
    desc: 'İki hazne yan yana yarışır — hedef top sayısına ilk ulaşan kazanır!',
    defaultQuestion: 'İlk {N} topa hangisi ulaşır?',
    dualChamber: true,
    defaults: { targetCount: 500, ballRadius: 10 },

    init(world) {
      world.machineState.winner = null;
      world.machineState.counts = [0, 0];
    },

    spawnInitial(world) {
      const [c0, c1] = getChambers(world);
      const r = Math.min(11, world.config.ballRadius);
      world.addBall(c0.cx + (world.rng() - 0.5) * 30, c0.cy - 20, (world.rng() - 0.5) * 80, 50, r, 0, { chamber: 0 });
      world.addBall(c1.cx + (world.rng() - 0.5) * 30, c1.cy - 20, (world.rng() - 0.5) * 80, 50, r, 3, { chamber: 1 });
    },

    update(world) {
      world.gx = 0;
      world.gy = world.config.gravity;
      let c0 = 0, c1 = 0;
      for (let i = 0; i < world.balls.length; i++) {
        if (world.balls[i]._chamber === 0) c0++;
        else c1++;
      }
      world.machineState.counts = [c0, c1];
      const goal = world.config.targetCount || 500;
      if (!world.broken && (c0 >= goal || c1 >= goal)) {
        world.machineState.winner = c0 >= goal ? 'PRES KAZANDI!' : 'GİYOTİN KAZANDI!';
        world.broken = true;
        world.breakTime = world.time;
        world.breakCount = Math.max(c0, c1);
        world.emitAudio('shatter', 0.9);
      }
    },

    getColliders(world) {
      const [c0, c1] = getChambers(world);
      const m = getDualMotion(world, c0, c1);
      return [
        // Two independent circular chambers
        { type: 'chamber', cx: c0.cx, cy: c0.cy, r: c0.r, chamber: 0 },
        { type: 'chamber', cx: c1.cx, cy: c1.cy, r: c1.r, chamber: 1 },
        // Chamber 0: Press head & anvil
        {
          type: 'segment', chamber: 0,
          x1: c0.cx - m.halfW, y1: m.pHeadY, x2: c0.cx + m.halfW, y2: m.pHeadY,
          radius: 18, vx: 0, vy: m.pHeadVy, role: 'mover',
        },
        {
          type: 'segment', chamber: 0,
          x1: c0.cx - m.halfW, y1: m.pAnvilY, x2: c0.cx + m.halfW, y2: m.pAnvilY,
          radius: 14, role: 'anvil',
        },
        // Chamber 1: Guillotine blade & slanted anvil
        {
          type: 'segment', chamber: 1,
          x1: c1.cx - m.halfW, y1: m.gMidY - m.slope * 0.5,
          x2: c1.cx + m.halfW, y2: m.gMidY + m.slope * 0.5,
          radius: 14, vx: 0, vy: m.gVy, role: 'mover',
        },
        {
          type: 'segment', chamber: 1,
          x1: c1.cx - m.halfW, y1: m.gAnvilY - m.slope * 0.5,
          x2: c1.cx + m.halfW, y2: m.gAnvilY + m.slope * 0.5,
          radius: 14, role: 'anvil',
        },
      ];
    },

    drawChamber(ctx, world, CAD) {
      const [c0, c1] = getChambers(world);
      const fakeWorld = { broken: false, stress: 0, cracks: [], shards: [] };
      window.TRD.renderer.drawSteelRing(ctx, c0.cx, c0.cy, c0.r, fakeWorld);
      window.TRD.renderer.drawSteelRing(ctx, c1.cx, c1.cy, c1.r, fakeWorld);
    },

    draw(ctx, world, CAD) {
      const [c0, c1] = getChambers(world);
      const m = getDualMotion(world, c0, c1);

      // Chamber 0: Press
      ctx.save();
      ctx.beginPath();
      ctx.arc(c0.cx, c0.cy, c0.r - 1, 0, Math.PI * 2);
      ctx.clip();
      CAD.drawHazardRect(ctx, c0.cx - m.halfW, m.pAnvilY - 10, m.halfW * 2, 22, 14);
      CAD.drawSteelBar(ctx, c0.cx - 80, c0.cy - c0.r - 10, 26, m.pHeadY - (c0.cy - c0.r - 10), { vertical: true });
      CAD.drawSteelBar(ctx, c0.cx + 54, c0.cy - c0.r - 10, 26, m.pHeadY - (c0.cy - c0.r - 10), { vertical: true });
      CAD.drawSteelBar(ctx, c0.cx - m.halfW, m.pHeadY - 18, m.halfW * 2, 34, { radius: 6, rivets: 5, rivetSize: 4 });
      ctx.restore();

      // Chamber 1: Guillotine
      ctx.save();
      ctx.beginPath();
      ctx.arc(c1.cx, c1.cy, c1.r - 1, 0, Math.PI * 2);
      ctx.clip();
      CAD.drawSteelCapsule(ctx, c1.cx - m.halfW, m.gAnvilY - m.slope * 0.5, c1.cx + m.halfW, m.gAnvilY + m.slope * 0.5, 22, { hazard: true, stripeW: 14 });
      const topY = m.gMidY - 72;
      ctx.beginPath();
      ctx.moveTo(c1.cx - m.halfW, topY);
      ctx.lineTo(c1.cx + m.halfW, topY);
      ctx.lineTo(c1.cx + m.halfW, m.gMidY + m.slope * 0.5);
      ctx.lineTo(c1.cx - m.halfW, m.gMidY - m.slope * 0.5);
      ctx.closePath();
      const bg = ctx.createLinearGradient(c1.cx - m.halfW, topY, c1.cx + m.halfW, m.gMidY);
      bg.addColorStop(0, '#5a6373');
      bg.addColorStop(0.5, '#d5dde9');
      bg.addColorStop(1, '#39404d');
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#11141a';
      ctx.stroke();
      CAD.drawHazardRect(ctx, c1.cx - m.halfW, topY - 20, m.halfW * 2, 22, 14);
      ctx.restore();
    },

    drawHUD(ctx, world) {
      const CAD = window.TRD.CAD;
      const [c0, c1] = getChambers(world);
      const counts = world.machineState.counts || [0, 0];
      const fmt = window.TRD.prng.formatNumberTR;

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Left & right live score headers above each ring
      const drawScore = (ch, cnt, leading) => {
        ctx.font = '800 34px "Inter", system-ui, sans-serif';
        ctx.fillStyle = leading ? CAD.getAccent() : 'rgba(255,255,255,0.72)';
        ctx.fillText(ch.name, ch.cx, 665);

        ctx.font = '900 84px "Inter", system-ui, sans-serif';
        ctx.fillStyle = leading ? '#ff9f1c' : '#ffffff';
        ctx.shadowColor = 'rgba(0,0,0,0.75)';
        ctx.shadowBlur = 14;
        ctx.fillText(fmt(cnt), ch.cx, 748);
        ctx.shadowBlur = 0;
      };

      drawScore(c0, counts[0], counts[0] >= counts[1]);
      drawScore(c1, counts[1], counts[1] > counts[0]);

      // VS badge between rings
      ctx.font = '900 44px "Inter", system-ui, sans-serif';
      ctx.fillStyle = CAD.getAccent();
      ctx.fillText('VS', 540, 748);

      if (world.machineState.winner) {
        ctx.fillStyle = CAD.getAccent();
        ctx.beginPath();
        ctx.roundRect(220, 1440, 640, 96, 20);
        ctx.fill();
        ctx.fillStyle = '#0d0f14';
        ctx.font = '900 46px "Inter", system-ui, sans-serif';
        ctx.fillText('🏆 ' + world.machineState.winner, 540, 1488);
      }

      ctx.restore();
    },
  };
})();
