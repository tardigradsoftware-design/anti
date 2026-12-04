// Kategori: Pres & Eziciler — Kırma Değirmeni (4-Shoe Stamp Mill)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function getStamps(world) {
    const { CX, CY, R, simPhase, speedMult } = world;
    const anvilY = CY + R * 0.44;
    const topBarY = CY - R * 0.46;
    const restY = CY - R * 0.14;
    const hitY = anvilY - 24;
    const offsets = [-240, -80, 80, 240];
    const phaseOffsets = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
    const freq = 2.85;

    const stamps = offsets.map((dx, i) => {
      const ph = simPhase * freq + phaseOffsets[i];
      // Cam lift + gravity drop wave
      const raw = (ph % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      let t = 0, dt = 0;
      if (raw < Math.PI * 1.25) {
        const u = raw / (Math.PI * 1.25);
        t = 1 - u;
        dt = -1 / (Math.PI * 1.25) * freq * speedMult;
      } else {
        const u = (raw - Math.PI * 1.25) / (Math.PI * 0.75);
        t = u * u;
        dt = (2 * u) / (Math.PI * 0.75) * freq * speedMult;
      }
      const y = restY + t * (hitY - restY);
      const vy = dt * (hitY - restY);
      return { x: CX + dx, y, vy, shoeW: 136, shoeH: 46 };
    });

    return { stamps, anvilY, topBarY, anvilHalfW: 398, anvilH: 34 };
  }

  window.TRD.machines['stamp-mill'] = {
    id: 'stamp-mill',
    category: 'pres-ve-eziciler',
    name: 'Kırma Değirmeni',
    badge: 'Klasik',
    desc: 'Sırayla inen 4 ağır çelik tokmak ve kam mekanizmalı ezme yatağı.',
    defaultQuestion: 'Değirmen {N} topu taşıyabilir mi?',
    defaults: { targetCount: 1100 },

    spawnInitial(world) {
      const r = world.config.ballRadius;
      world.addBall(world.CX - 60 + (world.rng() - 0.5) * 140, world.CY + 40, (world.rng() - 0.5) * 180, -40, r, 0);
    },

    getColliders(world) {
      const { CX, CY, R } = world;
      const s = getStamps(world);
      const cols = [];

      // Horizontal anvil floor
      cols.push({
        type: 'segment',
        x1: CX - s.anvilHalfW + 14, y1: s.anvilY + s.anvilH * 0.5,
        x2: CX + s.anvilHalfW - 14, y2: s.anvilY + s.anvilH * 0.5,
        radius: s.anvilH * 0.5, vx: 0, vy: 0, role: 'anvil',
      });

      // Upper cam crossbar
      cols.push({
        type: 'segment',
        x1: CX - 260, y1: s.topBarY,
        x2: CX + 260, y2: s.topBarY,
        radius: 18, vx: 0, vy: 0, role: 'deflector',
      });

      // 4 Stamp shoes + vertical rods
      for (const st of s.stamps) {
        cols.push({
          type: 'segment',
          x1: st.x - st.shoeW * 0.5 + 16, y1: st.y,
          x2: st.x + st.shoeW * 0.5 - 16, y2: st.y,
          radius: st.shoeH * 0.5, vx: 0, vy: st.vy, role: 'mover',
        });
        cols.push({
          type: 'segment',
          x1: st.x, y1: CY - R,
          x2: st.x, y2: st.y - st.shoeH * 0.5,
          radius: 13, vx: 0, vy: st.vy * 0.5, role: 'deflector',
        });
      }
      return cols;
    },

    draw(ctx, world, CAD) {
      const { CX, CY, R } = world;
      const s = getStamps(world);

      ctx.save();
      if (!world.broken) {
        ctx.beginPath();
        ctx.arc(CX, CY, R - 1, 0, Math.PI * 2);
        ctx.clip();
      }

      // Lower support base
      for (const rx of [-210, -70, 70, 210]) {
        CAD.drawSteelBar(ctx, CX + rx - 14, s.anvilY + s.anvilH - 4, 28, R, { vertical: true, radius: 3 });
      }
      CAD.drawHazardRect(ctx, CX - s.anvilHalfW, s.anvilY, s.anvilHalfW * 2, s.anvilH, 18);

      // 4 Vertical stamp rods & heavy bolted shoes
      for (const st of s.stamps) {
        // Steel shaft
        CAD.drawSteelBar(ctx, st.x - 12, CY - R - 10, 24, st.y - (CY - R - 10) - 12, { vertical: true, radius: 2 });
        // Cam collar on shaft
        ctx.fillStyle = CAD.getAccent();
        ctx.fillRect(st.x - 20, st.y - 98, 40, 18);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#11141a';
        ctx.strokeRect(st.x - 20, st.y - 98, 40, 18);

        // Heavy steel stamp shoe
        CAD.drawSteelBar(ctx, st.x - st.shoeW * 0.5, st.y - st.shoeH * 0.5, st.shoeW, st.shoeH, {
          radius: 6, rivets: 3, rivetSize: 4.2,
        });
        // Yellow striking lip
        ctx.fillStyle = CAD.getAccent();
        ctx.fillRect(st.x - st.shoeW * 0.5 + 5, st.y + st.shoeH * 0.5 - 8, st.shoeW - 10, 6);
      }

      // Upper horizontal cam beam with yellow end-caps
      CAD.drawSteelBar(ctx, CX - 265, s.topBarY - 16, 530, 32, { radius: 6, rivets: 6, rivetSize: 4.2 });
      for (const ex of [CX - 275, CX + 255]) {
        ctx.fillStyle = CAD.getAccent();
        ctx.fillRect(ex, s.topBarY - 22, 20, 44);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#11141a';
        ctx.strokeRect(ex, s.topBarY - 22, 20, 44);
      }

      ctx.restore();
    },
  };
})();
