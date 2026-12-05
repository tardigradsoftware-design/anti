// Studio UI Controller — Manual Play/Pause, 7 Category Folders, Shared 3D Object Picker & Anytime HD MP4 Export
(function () {
  const $ = (id) => document.getElementById(id);

  let engine = null;
  let activeCategoryId = '3d-kesim-studyo';
  let activeMachineId = 'cube-slicer-3d';
  let exportAbort = null;

  function init() {
    const canvas = $('stage-canvas');
    engine = new window.TRD.StudioEngine(canvas, onEngineTick, onPlayStateChange);

    populateSharedSelectors();
    renderFolderDrawer();
    renderQuickStrip();
    renderPalettes();
    bindControls();

    // Start cleanly PAUSED at Frame 0 on flagship 3D Küp Doğrama (does NOT auto-play until user clicks Başlat!)
    selectMachine('cube-slicer-3d', false);
    engine.start();
  }

  function populateSharedSelectors() {
    // 1. Shared 12-Object 3D Library Dropdown (Food + Everyday Objects!)
    const sel3d = $('sel-object-3d');
    if (sel3d && window.TRD.THREE_STUDIO) {
      sel3d.innerHTML = '';
      const groups = {};
      window.TRD.THREE_STUDIO.OBJECTS_3D.forEach((o) => {
        if (!groups[o.group]) groups[o.group] = [];
        groups[o.group].push(o);
      });
      Object.entries(groups).forEach(([grpName, items]) => {
        const og = document.createElement('optgroup');
        og.label = grpName;
        items.forEach((o) => {
          const opt = document.createElement('option');
          opt.value = o.id;
          opt.textContent = o.name;
          og.appendChild(opt);
        });
        sel3d.appendChild(og);
      });
    }

    // 2. Pixel Subject Dropdown
    const selPx = $('sel-pixel-subject');
    if (selPx && window.TRD.PIXEL_SUBJECTS) {
      selPx.innerHTML = '';
      window.TRD.PIXEL_SUBJECTS.forEach((s) => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name;
        selPx.appendChild(opt);
      });
    }
  }

  function onEngineTick(state, seed) {
    const fmt = window.TRD.prng.formatNumberTR;
    if (state.isCustom) {
      $('live-readout').textContent = `${state.time.toFixed(1)} sn · ${state.label} · #${seed}`;
    } else {
      const count = state.broken ? state.breakCount : state.balls.length;
      $('live-readout').textContent = `${state.time.toFixed(1)} sn · ${fmt(count)} top · #${seed}`;
    }
  }

  function onPlayStateChange({ paused, hasStarted }) {
    const btnPlay = $('btn-play-pause');
    const overlay = $('play-overlay-btn');
    if (btnPlay) {
      btnPlay.textContent = paused ? '▶ Başlat' : '⏸ Durdur';
    }
    if (overlay) {
      overlay.classList.toggle('hidden', !paused);
      overlay.querySelector('span').textContent = hasStarted ? 'Devam Et' : 'Başlat';
    }
  }

  function badgeClass(badge) {
    if (badge === 'Viral') return 'badge badge-viral';
    if (badge === 'Hit') return 'badge badge-hit';
    if (badge === 'Yeni Stil') return 'badge badge-new';
    return 'badge';
  }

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

    engine.config.questionText = '';
    engine.loadMachine(m, false);

    const cat = window.TRD.CATEGORIES.find((c) => c.id === m.category);
    $('crumb-cat').textContent = cat ? cat.short : '';
    $('crumb-game').textContent = m.name;
    $('info-name').textContent = m.name;
    $('info-desc').textContent = m.desc;

    // Show game-specific contextual pickers cleanly (zero clutter!)
    $('wrap-object-3d').style.display = m.uses3DObject ? 'flex' : 'none';
    if ($('wrap-studio-3d-opts')) $('wrap-studio-3d-opts').style.display = m.usesStudioOptions ? 'flex' : 'none';
    $('wrap-pixel-subject').style.display = m.usesPixelSubject ? 'flex' : 'none';
    $('wrap-cup-reveal').style.display = m.id === 'cup-shuffle-3d' ? 'flex' : 'none';

    // Hide classic 2D bouncing-ball sliders on 3D & custom viral games (keep Hız / Tempo always visible!)
    const show2D = !m.isCustom;
    ['sel-preset', 'sel-split', 'rng-size', 'rng-gravity', 'rng-bounce', 'rng-speedup', 'rng-cooldown'].forEach((id) => {
      const el = $(id);
      const wrap = el && (el.closest('.field-row') || el.closest('.field'));
      if (wrap) wrap.style.display = show2D ? '' : 'none';
    });

    renderFolderDrawer($('drawer-search-input').value);
    renderQuickStrip();
    syncUIWithConfig();
  }

  function syncUIWithConfig() {
    const c = engine.config;
    $('sel-preset').value = c.preset || 'heap';
    $('sel-split').value = String(c.splitCount || 2);
    if ($('sel-object-3d')) $('sel-object-3d').value = c.object3d || 'avocado';
    if ($('sel-studio-theme')) $('sel-studio-theme').value = c.studioTheme || 'rustic-kitchen';
    if ($('sel-knife-style')) $('sel-knife-style').value = c.knifeStyle || 'chef';
    if ($('sel-material-style')) $('sel-material-style').value = c.materialStyle || 'realistic';
    if ($('sel-cut-duration')) $('sel-cut-duration').value = c.cutDuration || '40s';
    if ($('sel-pixel-subject')) $('sel-pixel-subject').value = c.pixelSubject || 'banana';
    if ($('chk-cup-reveal')) $('chk-cup-reveal').checked = !!c.cupReveal;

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
    $('btn-sound').textContent = muted ? 'Ses: Kapalı' : 'Ses: Açık';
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
    $('btn-menu').onclick = openDrawer;
    $('btn-close-drawer').onclick = closeAllOverlays;
    $('btn-open-settings').onclick = openSettingsSheet;
    $('btn-close-sheet').onclick = closeAllOverlays;
    $('drawer-backdrop').onclick = closeAllOverlays;

    $('drawer-search-input').oninput = (e) => renderFolderDrawer(e.target.value);

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.onclick = () => {
        const target = btn.dataset.tab;
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-pane').forEach((p) => p.classList.toggle('active', p.id === target));
      };
    });

    // Manual Play / Pause + Reset + Seed!
    const handlePlayToggle = () => {
      if (!window.TRD.audio.muted) window.TRD.audio.ensureContext();
      engine.togglePlay();
    };
    $('btn-play-pause').onclick = handlePlayToggle;
    $('play-overlay-btn').onclick = handlePlayToggle;
    $('stage-canvas').onclick = handlePlayToggle;
    $('btn-replay').onclick = () => engine.restart(true, true); // resets cleanly to Frame 0 paused
    $('btn-seed').onclick = () => engine.restart(false, true);  // new seed at Frame 0 paused

    // Spacebar toggles Play/Pause when not typing in an input
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
        e.preventDefault();
        handlePlayToggle();
      }
    });

    const toggleAudio = () => {
      const next = !window.TRD.audio.muted;
      window.TRD.audio.setMuted(next);
      updateSoundButtons();
    };
    $('btn-sound').onclick = toggleAudio;
    $('tap-sound-pill').onclick = (e) => {
      e.stopPropagation();
      window.TRD.audio.setMuted(false);
      updateSoundButtons();
    };
    updateSoundButtons();

    // Shared 3D Object, Studio Theme, Knife Style, Duration & Pixel Subject Pickers
    $('sel-object-3d').onchange = (e) => {
      engine.updateConfig({ object3d: e.target.value }, true);
    };
    if ($('sel-studio-theme')) {
      $('sel-studio-theme').onchange = (e) => {
        engine.updateConfig({ studioTheme: e.target.value }, true);
      };
    }
    if ($('sel-knife-style')) {
      $('sel-knife-style').onchange = (e) => {
        engine.updateConfig({ knifeStyle: e.target.value }, true);
      };
    }
    if ($('sel-material-style')) {
      $('sel-material-style').onchange = (e) => {
        engine.updateConfig({ materialStyle: e.target.value }, true);
      };
    }
    if ($('sel-cut-duration')) {
      $('sel-cut-duration').onchange = (e) => {
        engine.updateConfig({ cutDuration: e.target.value }, true);
      };
    }
    $('sel-pixel-subject').onchange = (e) => {
      engine.updateConfig({ pixelSubject: e.target.value }, true);
    };
    $('chk-cup-reveal').onchange = (e) => {
      engine.updateConfig({ cupReveal: e.target.checked }, false);
    };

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
        $(id).onchange = () => engine.restart(true, engine.paused);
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

    // Export Modal (Works even if NEVER watched!)
    $('btn-export-open').onclick = openExportModal;
    $('btn-export-close').onclick = closeExportModal;
    $('btn-export-start').onclick = runExport;
  }

  function updateExportSpecText() {
    const q = $('sel-export-quality') ? $('sel-export-quality').value : 'fast';
    const p = (window.TRD.exporter && window.TRD.exporter.PRESETS && window.TRD.exporter.PRESETS[q])
      || { label: '720 × 1280 · 30 FPS (Hızlı)' };
    $('export-meta-spec').textContent = `Format: ${p.label} · MP4 + Ses · Seed #${engine.seed}`;
  }

  function openExportModal() {
    const m = engine.machineDef;
    $('export-meta-machine').textContent = `Oyun: ${m.name}`;
    updateExportSpecText();
    if ($('sel-export-quality')) $('sel-export-quality').onchange = updateExportSpecText;
    $('export-progress-fill').style.width = '0%';
    $('export-phase').textContent = 'Hazır — videoyu izlemeden bile doğrudan baştan sona MP4 indirir.';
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
    $('export-modal').classList.remove('open');
  }

  async function runExport() {
    const btn = $('btn-export-start');
    btn.disabled = true;
    btn.textContent = 'Render alınıyor...';
    const wasPaused = engine.paused;
    engine.setPaused(true);

    exportAbort = new AbortController();
    const maxDuration = Number($('sel-export-dur').value) || 32;
    const quality = $('sel-export-quality') ? $('sel-export-quality').value : 'fast';

    try {
      const res = await window.TRD.exporter.exportVideo({
        machineDef: engine.machineDef,
        config: Object.assign({}, engine.config),
        seed: engine.seed,
        maxDuration,
        quality,
        signal: exportAbort.signal,
        onProgress: ({ pct, phase }) => {
          $('export-progress-fill').style.width = `${pct}%`;
          $('export-pct').textContent = `${pct}%`;
          $('export-phase').textContent = phase;
        },
      });

      const fname = `${engine.machineDef.id}_seed${engine.seed}_${res.width || 720}x${res.height || 1280}.${res.ext}`;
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
      if (!wasPaused) engine.setPaused(false);
    }
  }

  function initPWA() {
    if ('serviceWorker' in navigator && location.hostname !== '127.0.0.1' && location.hostname !== 'localhost') {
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
