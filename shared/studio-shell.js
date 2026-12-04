// Shared Studio Shell: Top Nav, Tabs (Oyun | Marka/Arka Plan/Reklam), Export Overlay
(function () {
  function initStudioShell(opts) {
    const { title, icon, onBrandChange } = opts;
    const nav = document.getElementById('top-nav');
    if (nav) {
      nav.innerHTML = `
        <div class="nav-left">
          <a href="../index.html" class="back-btn">← Ana Menü</a>
          <div class="brand-title"><span>${icon}</span> <span>${title}</span></div>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <button id="rs-mute-btn" class="btn btn-sm">🔊 Ses Açık</button>
        </div>
      `;
      const mb = nav.querySelector('#rs-mute-btn');
      mb.onclick = () => {
        const next = !window.RS.audio.muted;
        window.RS.audio.setMuted(next);
        mb.textContent = next ? '🔇 Sessiz' : '🔊 Ses Açık';
      };
    }

    // Wire Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.onclick = () => {
        const target = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.toggle('hidden', p.id !== target));
      };
    });

    // Mount global brand/theme/ad panel into #tab-brand
    const brandPane = document.getElementById('tab-brand');
    if (brandPane) {
      window.RS.mountBrandPanel(brandPane, (cfg) => {
        applyCanvasAspect();
        if (onBrandChange) onBrandChange(cfg);
      });
    }

    function applyCanvasAspect() {
      const box = document.querySelector('.preview-box');
      const foot = document.querySelector('.stage-footer');
      const isLand = window.RS.cfg.aspect === '16:9';
      if (box) box.classList.toggle('landscape', isLand);
      if (foot) foot.classList.toggle('landscape', isLand);
      const canvas = document.getElementById('stage-canvas');
      if (canvas) {
        const dim = window.RS.getDimensions();
        if (canvas.width !== dim.w || canvas.height !== dim.h) {
          canvas.width = dim.w; canvas.height = dim.h;
        }
      }
    }
    applyCanvasAspect();

    // Export Overlay helper
    const overlay = document.getElementById('export-overlay');
    const bar = document.getElementById('export-bar');
    const msg = document.getElementById('export-msg');
    return {
      applyCanvasAspect,
      showExport(show, pct = 0, text = 'Hazırlanıyor...') {
        if (!overlay) return;
        overlay.classList.toggle('hidden', !show);
        if (bar) bar.style.width = pct + '%';
        if (msg) msg.textContent = text;
      },
    };
  }

  window.RS = Object.assign(window.RS || {}, { initStudioShell });
})();
