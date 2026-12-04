// Deterministic Mulberry32 PRNG for reproducible simulation & HD export
(function () {
  function mulberry32(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randomSeed() {
    return Math.floor(10000 + Math.random() * 89999);
  }

  function formatNumberTR(n) {
    return Math.round(n).toLocaleString('tr-TR');
  }

  window.TRD = window.TRD || {};
  window.TRD.prng = { create: mulberry32, randomSeed, formatNumberTR };
})();
