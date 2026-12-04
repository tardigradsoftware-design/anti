// Category Folder Registry & Machine Catalog (5 Clean Category Folders · 20 Machines)
(function () {
  const CATEGORIES = [
    {
      id: 'tas-ve-maden',
      folder: 'games/tas-ve-maden',
      name: 'Taş & Maden Kırma',
      short: 'Taş & Maden',
      icon: 'stone',
      machines: ['jaw-stone-crusher', 'cone-ore-crusher', 'hydraulic-boulder-breaker', 'diamond-roller-mill'],
    },
    {
      id: 'pres-ve-eziciler',
      folder: 'games/pres-ve-eziciler',
      name: 'Pres & Eziciler',
      short: 'Pres & Ezici',
      icon: 'press',
      machines: ['hydraulic-press', 'trip-hammer', 'gear-crusher', 'stamp-mill'],
    },
    {
      id: 'kesici-ve-bicaklar',
      folder: 'games/kesici-ve-bicaklar',
      name: 'Kesici & Bıçaklar',
      short: 'Kesiciler',
      icon: 'blade',
      machines: ['giant-scissors', 'guillotine', 'camera-iris', 'spinning-pinwheels'],
    },
    {
      id: 'motor-ve-mekanizmalar',
      folder: 'games/motor-ve-mekanizmalar',
      name: 'Motor & Mekanizmalar',
      short: 'Motorlar',
      icon: 'engine',
      machines: ['v-twin-engine', 'radial-engine', 'giant-metronome', 'three-jaw-chuck'],
    },
    {
      id: 'ozel-modlar',
      folder: 'games/ozel-modlar',
      name: 'Özel Viral Modlar',
      short: 'Özel Modlar',
      icon: 'spark',
      machines: ['giant-ball-press', 'steel-rams', 'gravity-flip-scissors', 'duel-press-vs-guillotine'],
    },
  ];

  window.TRD = window.TRD || {};
  window.TRD.CATEGORIES = CATEGORIES;
})();
