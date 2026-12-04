// Studio UI Controller — Mobile Drawer Menu, Category Folders, Clean Tabs & HD MP4 Export
(function () {
  const $ = (id) => document.getElementById(id);

  let engine = null;
  let activeCategoryId = 'tas-ve-maden';
  let activeMachineId = 'jaw-stone-crusher';
  let exportAbort = null;

  function init() {
    const canvas = $('stage-canvas');
    engine = new window.TRD.StudioEngine(canvas, onEngineTick);

    renderFolderDrawer();
    renderQuickStrip();
    renderPalettes();
    bindControls();

    // Start on flagship original Stone Crusher
    selectMachine('jaw-stone-crusher', false);
    engine.start();
  }

  function onEngineTick(world, seed) {
    const count = world.broken ? world.breakCount : world.balls.length;
    const fmt = window.TRD.prng.formatNumberTR;
    $('live-readout').textContent = `${world.time.toFixed(1)} sn · ${fmt(count)} top · #${seed}`;
  }

  function badgeClass(badge) {
    if (badge === 'Viral') return 'badge badge-viral';
    if (badge === 'Hit') return 'badge badge-hit';
    if (badge === 'Yeni Stil') return 'badge badge-new';
    return 'badge';
  }

  // Render Collapsible Category Folder Tree in Mobile/Desktop Drawer
  function renderFolderDrawer(filter = '') {
    const container = $('folder-list');
    container.innerHTML = '';
    const q = filter.trim().toLowerCase();

    window.TRD.CATEGORIES.forEach((cat) => {
      const machines = cat.machines
        .map((id) => window.TRD.machines[id])
        .filter((m) => m && (!q || m.name.toLowerCase().includes(q) || cat.name.toLowerCase().includes(q)));

      if (q && machines.length === 0) return;

      const group = document.createElement('div');
      const isOpen = !!q || cat.id === activeCategoryId;
      group.className = 'folder-group' + (isOpen ? ' open' : '');

      const toggle = document.createElement('button');
      toggle.className = 'folder-toggle';
      toggle.innerHTML = `
        <span class="folder-toggle-left">
          <svg class="folder-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          <span>${cat.name}</span>
        </span>
        <span class="folder-count">${machines.length}</span>
      `;
      toggle.onclick = () => group.classList.toggle('open');

      const items = document.createElement('div');
      items.className = 'folder-items';

      machines.forEach((m) => {
        const btn = document.createElement('button');
        btn.className = 'game-item' + (m.id === activeMachineId ? ' active' : '');
        btn.innerHTML = `
          <span>${m.name}</span>
          ${m.badge ? `<span class="${badgeClass(m.badge)}">${m.badge}</span>` : ''}
        `;
        btn.onclick = () => {
          selectMachine(m.id, true);
          closeAllOverlays();
        };
        items.appendChild(btn);
      });

      group.appendChild(toggle);
      group.appendChild(items);
      container.appendChild(group);
    });
  }

  // Horizontal quick switcher showing games in active category
  function renderQuickStrip() {
    const strip = $('quick-strip');
    strip.innerHTML = '';
    const cat = window.TRD.CATEGORIES.find((c) => c.id === activeCategoryId) || window.TRD.CATEGORIES[0];
    cat.machines.forEach((id) => {
      const m = window.TRD.machines[id];
      if (!m) return;
      const chip = document.createElement('button');
      chip.className = 'chip' + (m.id === activeMachineId ? ' active' : '');
      chip.textContent = m.name;
      chip.onclick = () => selectMachine(m.id, true);
      strip.appendChild(chip);
    });
  }

  function renderPalettes() {
    const grid = $('palette-grid');
    grid.innerHTML = '';
    Object.entries(window.TRD.PALETTES).forEach(([id, pal]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-btn' + (engine.config.palette === id ? ' active' : '');
      btn.dataset.palette = id;
      btn.innerHTML = `
        <div class="palette-dots">${pal.colors.map((c) => `<span style="background:${c}"></span>`).join('')}</div>
        <span class="palette-name">${pal.name}</span>
      `;
      btn.onclick = () => {
        engine.updateConfig({ palette: id }, false);
        syncUIWithConfig();
      };
      grid.appendChild(btn);
    });
  }

  function selectMachine(machineId, unlockAudio) {
    const m = window.TRD.machines[machineId];
    if (!m) return;
    activeMachineId = m.id;
    activeCategoryId = m.category;

    if (unlockAudio && !window.TRD.audio.muted) {
      window.TRD.audio.ensureContext();
    }

    // Reset question override so each machine uses its crisp default question unless customized
    engine.config.questionText = '';
    engine.loadMachine(m, false);

    const cat = window.TRD.CATEGORIES.find((c) => c.id === m.category);
    $('crumb-cat').textContent = cat ? cat.short : '';
    $('crumb-game').textContent = m.name;
    $('info-name').textContent = m.name;
    $('info-desc').textContent = m.desc;

    renderFolderDrawer($('drawer-search-input').value);
    renderQuickStrip();
    syncUIWithConfig();
  }

  function syncUIWithConfig() {
    const c = engine.config;
    $('sel-preset').value = c.preset || 'heap';
    $('sel-split').value = String(c.splitCount || 2);

    $('rng-size').value = c.ballRadius;
    $('val-size').textContent = `${c.ballRadius * 2}px`;

    $('rng-gravity').value = c.gravity;
    $('val-gravity').textContent = String(c.gravity);

    $('rng-bounce').value = c.bounce;
    $('val-bounce').textContent = Number(c.bounce).toFixed(2);

    $('rng-pace').value = c.pace;
    $('val-pace').textContent = `${Number(c.pace).toFixed(2)}x`;

    $('rng-speedup').value = c.speedup;
    $('val-speedup').textContent = `${Number(c.speedup).toFixed(1)}%`;

    $('rng-cooldown').value = c.cooldown;
    $('val-cooldown').textContent = `${Number(c.cooldown).toFixed(2)}x`;

    $('sel-bg').value = c.background || 'obsidian';
    $('sel-theme').value = c.machineTheme || 'titanium';
    $('sel-sound').value = c.soundPack || 'pop';

    document.querySelectorAll('#palette-grid .palette-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.palette === c.palette);
    });
    document.querySelectorAll('#ball-style-group .seg-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.style === c.ballStyle);
    });

    $('chk-question').checked = c.showQuestion !== false;
    $('inp-target').value = c.targetCount || 1000;
    $('inp-question').placeholder = engine.machineDef ? engine.machineDef.defaultQuestion : '';
    $('inp-question').value = c.questionText || '';
    $('chk-counter').checked = c.showCounter !== false;
    $('inp-channel').value = c.channelName || '';
  }

  function updateSoundButtons() {
    const muted = window.TRD.audio.muted;
    $('btn-sound').textContent = muted ? 'Ses Kapalı' : 'Ses Açık';
    $('tap-sound-pill').classList.toggle('hidden', !muted);
  }

  function openDrawer() {
    $('cat-drawer').classList.add('open');
    $('drawer-backdrop').classList.add('open');
  }

  function openSettingsSheet() {
    $('settings-panel').classList.add('open');
    $('drawer-backdrop').classList.add('open');
  }

  function closeAllOverlays() {
    $('cat-drawer').classList.remove('open');
    $('settings-panel').classList.remove('open');
    $('drawer-backdrop').classList.remove('open');
  }

  function bindControls() {
    // Mobile menu & settings sheet
    $('btn-menu').onclick = openDrawer;
    $('btn-close-drawer').onclick = closeAllOverlays;
    $('btn-open-settings').onclick = openSettingsSheet;
    $('btn-close-sheet').onclick = closeAllOverlays;
    $('drawer-backdrop').onclick = closeAllOverlays;

    $('drawer-search-input').oninput = (e) => renderFolderDrawer(e.target.value);

    // Settings Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.onclick = () => {
        const target = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('active', p.id === target));
      };
    });

    // Stage Actions
    $('btn-replay').onclick = () => engine.restart(true);
    $('btn-seed').onclick = () => engine.restart(false);

    const toggleAudio = () => {
      const next = !window.TRD.audio.muted;
      window.TRD.audio.setMuted(next);
      updateSoundButtons();
    };
    $('btn-sound').onclick = toggleAudio;
    $('tap-sound-pill').onclick = () => {
      window.TRD.audio.setMuted(false);
      updateSoundButtons();
    };
    updateSoundButtons();

    // Physics Controls
    $('sel-preset').onchange = (e) => {
      engine.applyPreset(e.target.value);
      syncUIWithConfig();
    };
    $('sel-split').onchange = (e) => {
      engine.updateConfig({ splitCount: Number(e.target.value) }, true);
    };

    const bindRange = (id, key, valId, fmt, restart) => {
      $(id).oninput = (e) => {
        const v = Number(e.target.value);
        $(valId).textContent = fmt(v);
        engine.updateConfig({ [key]: v }, false);
      };
      if (restart) {
        $(id).onchange = () => engine.restart(true);
      }
    };
    bindRange('rng-size', 'ballRadius', 'val-size', (v) => `${v * 2}px`, true);
    bindRange('rng-gravity', 'gravity', 'val-gravity', (v) => `${v}`, false);
    bindRange('rng-bounce', 'bounce', 'val-bounce', (v) => v.toFixed(2), false);
    bindRange('rng-pace', 'pace', 'val-pace', (v) => `${v.toFixed(2)}x`, false);
    bindRange('rng-speedup', 'speedup', 'val-speedup', (v) => `${v.toFixed(1)}%`, false);
    bindRange('rng-cooldown', 'cooldown', 'val-cooldown', (v) => `${v.toFixed(2)}x`, false);

    // Appearance
    $('sel-bg').onchange = (e) => engine.updateConfig({ background: e.target.value }, false);
    $('sel-theme').onchange = (e) => engine.updateConfig({ machineTheme: e.target.value }, false);
    document.querySelectorAll('#ball-style-group .seg-btn').forEach((btn) => {
      btn.onclick = () => {
        engine.updateConfig({ ballStyle: btn.dataset.style }, false);
        syncUIWithConfig();
      };
    });

    // Text & Audio
    $('chk-question').onchange = (e) => engine.updateConfig({ showQuestion: e.target.checked }, false);
    $('inp-target').onchange = (e) => {
      const n = Math.max(100, Math.min(2400, Number(e.target.value) || 1000));
      e.target.value = n;
      engine.updateConfig({ targetCount: n }, true);
    };
    $('inp-question').oninput = (e) => engine.updateConfig({ questionText: e.target.value }, false);
    $('chk-counter').onchange = (e) => engine.updateConfig({ showCounter: e.target.checked }, false);
    $('inp-channel').oninput = (e) => engine.updateConfig({ channelName: e.target.value }, false);
    $('sel-sound').onchange = (e) => engine.updateConfig({ soundPack: e.target.value }, false);

    // Export Modal
    $('btn-export-open').onclick = openExportModal;
    $('btn-export-close').onclick = closeExportModal;
    $('btn-export-start').onclick = runExport;
  }

  function openExportModal() {
    const m = engine.machineDef;
    $('export-meta-machine').textContent = `Makine: ${m.name}`;
    $('export-meta-spec').textContent = `Format: 1080 × 1920 · 60 FPS · MP4 + Ses · Seed #${engine.seed}`;
    $('export-progress-fill').style.width = '0%';
    $('export-phase').textContent = 'Hazır — başlattığında birebir bu seed HD olarak render edilir.';
    $('export-pct').textContent = '0%';
    $('btn-export-start').disabled = false;
    $('btn-export-start').textContent = 'MP4 Oluştur ve İndir';
    $('export-modal').classList.add('open');
  }

  function closeExportModal() {
    if (exportAbort) {
      exportAbort.abort();
      exportAbort = null;
    }
    engine.setPaused(false);
    $('export-modal').classList.remove('open');
  }

  async function runExport() {
    const btn = $('btn-export-start');
    btn.disabled = true;
    btn.textContent = 'Render alınıyor...';
    engine.setPaused(true);

    exportAbort = new AbortController();
    const maxDuration = Number($('sel-export-dur').value) || 32;

    try {
      const res = await window.TRD.exporter.exportVideo({
        machineDef: engine.machineDef,
        config: Object.assign({}, engine.config),
        seed: engine.seed,
        maxDuration,
        signal: exportAbort.signal,
        onProgress: ({ pct, phase }) => {
          $('export-progress-fill').style.width = `${pct}%`;
          $('export-pct').textContent = `${pct}%`;
          $('export-phase').textContent = phase;
        },
      });

      const fname = `${engine.machineDef.id}_seed${engine.seed}_1080x1920.${res.ext}`;
      window.TRD.exporter.triggerDownload(res.blob, fname);

      $('export-progress-fill').style.width = '100%';
      $('export-pct').textContent = '100%';
      $('export-phase').textContent = `Tamamlandı! (${res.duration.toFixed(1)} sn · ${(res.blob.size / 1024 / 1024).toFixed(1)} MB)`;
      btn.disabled = false;
      btn.textContent = 'Tekrar İndir';
    } catch (err) {
      if (err && err.name === 'AbortError') {
        $('export-phase').textContent = 'Render iptal edildi.';
      } else {
        $('export-phase').textContent = 'Hata: ' + (err && err.message ? err.message : 'Render başarısız.');
      }
      btn.disabled = false;
      btn.textContent = 'Tekrar Dene';
    } finally {
      exportAbort = null;
      engine.setPaused(false);
    }
  }

  // PWA Service Worker & One-Tap Native Install Button
  function initPWA() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    let deferredPrompt = null;
    const installBtn = $('btn-pwa-install');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      if (installBtn) installBtn.style.display = 'inline-flex';
    });
    if (installBtn) {
      installBtn.onclick = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice.catch(() => {});
        deferredPrompt = null;
        installBtn.style.display = 'none';
      };
    }
    window.addEventListener('appinstalled', () => {
      if (installBtn) installBtn.style.display = 'none';
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    init();
    initPWA();
  });
})();
