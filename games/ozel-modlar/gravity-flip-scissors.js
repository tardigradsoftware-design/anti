// Kategori: Özel Viral Modlar — Ters Yerçekimi + Dev Makas (Gravity Flip Scissors)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  window.TRD.machines['gravity-flip-scissors'] = {
    id: 'gravity-flip-scissors',
    category: 'ozel-modlar',
    name: 'Ters Yerçekimi + Makas',
    badge: 'Viral',
    desc: 'Yerçekimi her 2.6 saniyede ters dönerken dev makas topları biçer.',
    defaultQuestion: 'Ters çekimde {N} top olur mu?',
    defaults: { targetCount: 1100, pace: 1.05, palette: 'candy', ballStyle: 'glossy' },

    init(world) {
      world.machineState.flipDir = 1;
      world.machineState.lastFlipIdx = 0;
    },

    update(world) {
      const idx = Math.floor(world.time / 2.6);
      if (idx !== world.machineState.lastFlipIdx) {
        world.machineState.lastFlipIdx = idx;
        world.machineState.flipDir = idx % 2 === 0 ? 1 : -1;
        world.emitAudio('thud', 0.55);
      }
      world.gx = 0;
      world.gy = world.config.gravity * world.machineState.flipDir;
    },

    spawnInitial(world) {
      window.TRD.machines['giant-scissors'].spawnInitial(world);
    },

    getColliders(world) {
      return window.TRD.machines['giant-scissors'].getColliders(world);
    },

    draw(ctx, world, CAD) {
      window.TRD.machines['giant-scissors'].draw(ctx, world, CAD);

      // Clean gravity arrow badge on bottom-left inside canvas
      const dir = world.machineState.flipDir || 1;
      ctx.save();
      ctx.translate(world.CX, world.CY + world.R + 78);
      ctx.fillStyle = 'rgba(245, 166, 35, 0.14)';
      ctx.strokeStyle = 'rgba(245, 166, 35, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-145, -24, 290, 48, 24);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = CAD.getAccent();
      ctx.font = '700 24px "Inter", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(dir > 0 ? '↓ YERÇEKİMİ AŞAĞI' : '↑ YERÇEKİMİ YUKARI', 0, 1);
      ctx.restore();
    },
  };
})();
