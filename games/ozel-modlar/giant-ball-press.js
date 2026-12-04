// Kategori: Özel Viral Modlar — 1 Dev Top vs Hidrolik Pres (1 Big Ball Mode)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  window.TRD.machines['giant-ball-press'] = {
    id: 'giant-ball-press',
    category: 'ozel-modlar',
    name: '1 Dev Top vs Pres',
    badge: 'Viral',
    desc: 'Devasa ilk top her ezilmede küçülüp çoğalarak çığ gibi büyür.',
    defaultQuestion: 'Dev top {N} parçaya bölünebilir mi?',
    defaults: { targetCount: 1200, splitCount: 3, palette: 'ember', ballStyle: 'glossy' },

    spawnInitial(world) {
      // Spawn one massive mega-sphere (radius ~82px) right under the press!
      world.addBall(world.CX + (world.rng() - 0.5) * 40, world.CY - 20, (world.rng() - 0.5) * 90, 40, 82, 0);
    },

    getColliders(world) {
      return window.TRD.machines['hydraulic-press'].getColliders(world);
    },

    draw(ctx, world, CAD) {
      window.TRD.machines['hydraulic-press'].draw(ctx, world, CAD);
    },
  };
})();
