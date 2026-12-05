// Studio UI Controller — Manual Play/Pause, 7 Category Folders, Shared 3D Object Picker & Anytime HD MP4 Export
(function () {
  const $ = (id) => document.getElementById(id);

  let engine = null;
  let activeCategoryId = '3d-kesim-studyo';
  let activeMachineId = 'cube-slicer-3d';
  let exportAbort = null;

  // 24/7 Live Shuffle Stream State
  let liveStreamActive = false;
  let liveNextTimer = null;
  let liveRecentIds = [];

  function init() {
    const canvas = $('stage-canvas');
    engine = new window.TRD.StudioEngine(canvas, onEngineTick, onPlayStateChange, onSessionFinished);

    populateSharedSelectors();
    renderFolderDrawer();
    renderQuickStrip();
    renderPalettes();
    bindControls();

    // Support URL auto-launch for automated 24/7 live streaming: ?live=1&pool=all&clean=1
    const params = new URLSearchParams(location.search);
    if (params.get('pool') && $('sel-live-pool')) {
      $('sel-live-pool').value = params.get('pool');
    }
    if (params.get('live') === '1') {
      engine.start();
      startLiveStream(params.get('clean') === '1');
      return;
    }

    // Start cleanly PAUSED at Frame 0 on flagship 3D Küp Doğrama
    selectMachine('cube-slicer-3d', false);
    engine.start();
  }

  function pickRand(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function randomizeVariation(autoPlay = false) {
    const m = engine.machineDef;
    if (!m) return;
    const is3D = m.category === '3d-kesim-studyo' || m.uses3DObject;
    const patch = {};

    if (is3D && window.TRD.THREE_STUDIO) {
      const S3D = window.TRD.THREE_STUDIO;
      if (m.uses3DObject) patch.object3d = pickRand(S3D.OBJECTS_3D).id;
      if (m.usesStudioOptions) {
        patch.studioTheme = pickRand(S3D.STUDIO_THEMES).id;
        patch.studioPattern = pickRand(['brick', 'herringbone', 'marble-vein', 'wood-slats', 'hex-tile']);
        patch.studioDecor = pickRand(['minimal-herb', 'chef-tools', 'warm-candle', 'neon-accent']);
        patch.lightMood = pickRand(['studio', 'golden-hour', 'cool-crisp', 'dramatic-rim']);
        patch.cameraAngle = 'auto';
        patch.knifeStyle = pickRand(S3D.KNIFE_STYLES).id;
        patch.materialStyle = pickRand(['realistic', 'realistic', 'jelly', 'glass']);
      }
    } else {
      patch.background = pickRand(Object.keys(window.TRD.BACKGROUNDS || { obsidian: 1 }));
      patch.bgPattern = pickRand(['grid', 'hex', 'diagonal', 'radial-rings', 'bokeh-sparks', 'clean']);
      patch.palette = pickRand(Object.keys(window.TRD.PALETTES || { gemstone: 1 }));
      if (!m.isCustom) {
        patch.machineTheme = pickRand(Object.keys(window.TRD.MACHINE_THEMES || { titanium: 1 }));
        patch.ballStyle = pickRand(['crystal', 'stone', 'diamond', 'chrome', 'glossy', 'neon']);
        patch.soundPack = pickRand(['pop', 'stone', 'glass', 'wood', 'bubble', 'bell']);
      } else if (m.usesPixelSubject && window.TRD.PIXEL_SUBJECTS) {
        patch.pixelSubject = pickRand(window.TRD.PIXEL_SUBJECTS).id;
      }
    }

    Object.assign(engine.config, patch);
    if (patch.soundPack) window.TRD.audio.setPack(patch.soundPack);
    engine.restart(false, !autoPlay);
    syncUIWithConfig();
  }

  function getLivePoolMachines() {
    const pool = $('sel-live-pool') ? $('sel-live-pool').value : 'all';
    const all = Object.values(window.TRD.machines || {});
    if (pool === '3d') return all.filter((m) => m.category === '3d-kesim-studyo');
    if (pool === 'physics') return all.filter((m) => m.category !== '3d-kesim-studyo');
    return all;
  }

  function playNextLiveSegment() {
    if (!liveStreamActive) return;
    if (liveNextTimer) { clearTimeout(liveNextTimer); liveNextTimer = null; }

    const pool = getLivePoolMachines();
    if (!pool.length) return;
    let candidates = pool.filter((m) => !liveRecentIds.includes(m.id));
    if (!candidates.length) {
      liveRecentIds = [];
      candidates = pool;
    }
    const chosen = pickRand(candidates);
    liveRecentIds.push(chosen.id);
    if (liveRecentIds.length > Math.min(6, Math.floor(pool.length / 2))) liveRecentIds.shift();

    selectMachine(chosen.id, true, true);
    randomizeVariation(true);
  }

  function startLiveStream(cleanMode = false) {
    liveStreamActive = true;
    window.TRD.audio.setMuted(false);
    window.TRD.audio.ensureContext();
    updateSoundButtons();
    if ($('btn-live-stream')) $('btn-live-stream').classList.add('active');
    if ($('live-bar')) $('live-bar').style.display = 'flex';
    if (cleanMode) setCleanMode(true);
    playNextLiveSegment();
  }

  function stopLiveStream() {
    liveStreamActive = false;
    if (liveNextTimer) { clearTimeout(liveNextTimer); liveNextTimer = null; }
    if ($('btn-live-stream')) $('btn-live-stream').classList.remove('active');
    if ($('live-bar')) $('live-bar').style.display = 'none';
    setCleanMode(false);
    engine.setPaused(true);
  }

  function setCleanMode(on) {
    document.body.classList.toggle('clean-stream', !!on);
  }

  function onSessionFinished() {
    if (!liveStreamActive) return;
    if (liveNextTimer) clearTimeout(liveNextTimer);
    liveNextTimer = setTimeout(() => {
      playNextLiveSegment();
    }, 1100);
  }

  function populateSharedSelectors() {
    // 1. Shared 20-Object 3D Library Dropdown (Food + Everyday Objects!)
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
    const prefix = liveStreamActive ? '🔴 CANLI · ' : '';
    if (state.isCustom) {
      $('live-readout').textContent = `${prefix}${state.time.toFixed(1)} sn · ${state.label} · #${seed}`;
    } else {
      const count = state.broken ? state.breakCount : state.balls.length;
      $('live-readout').textContent = `${prefix}${state.time.toFixed(1)} sn · ${fmt(count)} top · #${seed}`;
    }
  }

  function onPlayStateChange({ paused, hasStarted }) {
    const btnPlay = $('btn-play-pause');
    const overlay = $('play-overlay-btn');
    if (btnPlay) {
      btnPlay.textContent = paused ? '▶ Başlat' : '⏸ Durdur';
    }
    if (overlay) {
      overlay.classList.toggle('hidden', !paused || liveStreamActive);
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

    // External Integrated Module Folder: RainbowASMR001 Studio (9 Games + 11 Local .GLB Models)
    const RAINBOW_GAMES = [
      { name: '🏠 Rainbow Ana Menü', url: 'rainbow-studio/index.html', badge: 'MODÜL' },
      { name: '🥑 3D Meyve Doğrama (.GLB)', url: 'rainbow-studio/games/fruit-3d.html', badge: '11 GLB' },
      { name: '🍉 Havadaki Meyve Kesme', url: 'rainbow-studio/games/air-slice.html', badge: '3D' },
      { name: '🍌 Piksel Meyve Tahmin', url: 'rainbow-studio/games/pixel-fruit.html', badge: 'Viral' },
      { name: '🔨 1 Top vs Makine (6 Makine)', url: 'rainbow-studio/games/machine-split.html', badge: 'Hit' },
      { name: '⭕ Halka Kaçışı (Ring Escape)', url: 'rainbow-studio/games/ring-escape.html', badge: 'Yeni Stil' },
      { name: '🏁 Bilye Yarışı (Marble Race)', url: 'rainbow-studio/games/marble-race.html', badge: 'Yeni Stil' },
      { name: '🎵 Müzikli Neon Toplar', url: 'rainbow-studio/games/musical-balls.html', badge: 'Yeni Stil' },
      { name: '⚔️ Yörünge Savaşı (Orbit Brawl)', url: 'rainbow-studio/games/orbit-brawl.html', badge: 'Yeni Stil' },
      { name: '🥤 Hangi Bardakta Zar Var?', url: 'rainbow-studio/games/cup-shuffle.html', badge: 'Viral' },
    ].filter((g) => !q || g.name.toLowerCase().includes(q) || 'rainbow'.includes(q));

    if (RAINBOW_GAMES.length > 0) {
      const rGroup = document.createElement('div');
      rGroup.className = 'folder-group' + (q ? ' open' : '');
      const rToggle = document.createElement('button');
      rToggle.className = 'folder-toggle';
      rToggle.innerHTML = `
        <span class="folder-toggle-left">
          <svg class="folder-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          <span>🌈 RainbowASMR Modülü</span>
        </span>
        <span class="folder-count">${RAINBOW_GAMES.length}</span>
      `;
      rToggle.onclick = () => rGroup.classList.toggle('open');
      const rItems = document.createElement('div');
      rItems.className = 'folder-items';
      RAINBOW_GAMES.forEach((g) => {
        const btn = document.createElement('button');
        btn.className = 'game-item';
        btn.innerHTML = `<span>${g.name}</span><span class="${badgeClass(g.badge)}">${g.badge}</span>`;
        btn.onclick = () => {
          closeAllOverlays();
          openRainbowModule(g.url, g.name);
        };
        rItems.appendChild(btn);
      });
      rGroup.appendChild(rToggle);
      rGroup.appendChild(rItems);
      container.appendChild(rGroup);
    }
  }

  function openRainbowModule(url = 'rainbow-studio/index.html', title = '🌈 RainbowASMR001 Modülü') {
    if (liveStreamActive) stopLiveStream();
    if (engine) engine.setPaused(true);
    const viewer = $('module-viewer');
    const frame = $('module-frame');
    const titleEl = $('module-title');
    const sel = $('sel-rainbow-jump');
    const lnk = $('lnk-module-newtab');
    if (titleEl) titleEl.textContent = title;
    if (sel) sel.value = url;
    if (lnk) lnk.href = url;
    if (frame) frame.src = url;
    if (viewer) viewer.style.display = 'flex';
  }

  function closeRainbowModule() {
    const viewer = $('module-viewer');
    const frame = $('module-frame');
    if (viewer) viewer.style.display = 'none';
    if (frame) frame.src = 'about:blank';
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

  function selectMachine(machineId, unlockAudio, autoPlay = false) {
    const m = window.TRD.machines[machineId];
    if (!m) return;
    activeMachineId = m.id;
    activeCategoryId = m.category;

    if (unlockAudio && !window.TRD.audio.muted) {
      window.TRD.audio.ensureContext();
    }

    engine.config.questionText = '';
    engine.loadMachine(m, false, autoPlay);

    const cat = window.TRD.CATEGORIES.find((c) => c.id === m.category);
    $('crumb-cat').textContent = cat ? cat.short : '';
    $('crumb-game').textContent = m.name;
    $('info-name').textContent = m.name;
    $('info-desc').textContent = m.desc;

    const is3D = m.category === '3d-kesim-studyo' || !!m.uses3DObject;
    const isClassic2D = !m.isCustom;

    // TAB 1 (Oyun): Strictly show ONLY controls relevant to this game!
    $('wrap-object-3d').style.display = m.uses3DObject ? 'flex' : 'none';
    if ($('wrap-studio-3d-opts')) $('wrap-studio-3d-opts').style.display = m.usesStudioOptions ? 'flex' : 'none';
    $('wrap-pixel-subject').style.display = m.usesPixelSubject ? 'flex' : 'none';
    $('wrap-cup-reveal').style.display = m.id === 'cup-shuffle-3d' ? 'flex' : 'none';
    if ($('wrap-physics-2d')) $('wrap-physics-2d').style.display = isClassic2D ? 'flex' : 'none';

    // TAB 2 (Görünüm): Strictly separate 3D Studio Look vs 2D Studio Look (zero ball controls on fruit games!)
    if ($('wrap-look-3d')) $('wrap-look-3d').style.display = m.usesStudioOptions ? 'flex' : 'none';
    if ($('wrap-look-2d')) $('wrap-look-2d').style.display = is3D ? 'none' : 'flex';
    if ($('wrap-ball-style')) $('wrap-ball-style').style.display = isClassic2D ? 'flex' : 'none';
    if ($('wrap-machine-theme')) $('wrap-machine-theme').style.display = isClassic2D ? 'flex' : 'none';

    // TAB 3 (Yazı & Ses): Hide 2D ball target count & 2D ball sound pack on 3D / custom games!
    if ($('wrap-target')) $('wrap-target').style.display = isClassic2D ? 'flex' : 'none';
    if ($('wrap-sound-pack')) $('wrap-sound-pack').style.display = isClassic2D ? 'flex' : 'none';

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
    if ($('sel-studio-pattern')) $('sel-studio-pattern').value = c.studioPattern || 'auto';
    if ($('sel-studio-decor')) $('sel-studio-decor').value = c.studioDecor || 'auto';
    if ($('sel-camera-angle')) $('sel-camera-angle').value = c.cameraAngle || 'auto';
    if ($('sel-light-mood')) $('sel-light-mood').value = c.lightMood || 'studio';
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
    if ($('sel-bg-pattern')) $('sel-bg-pattern').value = c.bgPattern || 'auto';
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

    // Manual Play / Pause + Reset + Randomize Variation!
    const handlePlayToggle = () => {
      if (!window.TRD.audio.muted) window.TRD.audio.ensureContext();
      engine.togglePlay();
    };
    $('btn-play-pause').onclick = handlePlayToggle;
    $('play-overlay-btn').onclick = handlePlayToggle;
    $('stage-canvas').onclick = handlePlayToggle;
    $('btn-replay').onclick = () => engine.restart(true, true);
    if ($('btn-randomize')) $('btn-randomize').onclick = () => randomizeVariation(!engine.paused);
    if ($('btn-randomize-panel')) $('btn-randomize-panel').onclick = () => randomizeVariation(!engine.paused);

    // 24/7 Live Shuffle Stream & OBS Clean Fullscreen Controls
    if ($('btn-live-stream')) {
      $('btn-live-stream').onclick = () => {
        if (liveStreamActive) stopLiveStream();
        else startLiveStream(false);
      };
    }
    if ($('btn-live-next')) $('btn-live-next').onclick = () => playNextLiveSegment();
    if ($('btn-live-stop')) $('btn-live-stop').onclick = () => stopLiveStream();
    if ($('btn-clean-mode')) $('btn-clean-mode').onclick = () => setCleanMode(!document.body.classList.contains('clean-stream'));
    if ($('btn-exit-clean')) $('btn-exit-clean').onclick = () => setCleanMode(false);
    if ($('sel-live-pool')) {
      $('sel-live-pool').onchange = () => {
        if (liveStreamActive) playNextLiveSegment();
      };
    }

    // RainbowASMR001 Module Viewer Controls
    if ($('btn-rainbow-hub')) $('btn-rainbow-hub').onclick = () => openRainbowModule('rainbow-studio/index.html', '🌈 RainbowASMR001 Modülü');
    if ($('btn-module-back')) $('btn-module-back').onclick = () => closeRainbowModule();
    if ($('sel-rainbow-jump')) {
      $('sel-rainbow-jump').onchange = (e) => {
        const opt = e.target.options[e.target.selectedIndex];
        openRainbowModule(e.target.value, opt ? opt.textContent : '🌈 RainbowASMR001 Modülü');
      };
    }

    // Spacebar toggles Play/Pause; F toggles Clean Stream; Escape exits Clean Stream
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handlePlayToggle();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        setCleanMode(!document.body.classList.contains('clean-stream'));
      } else if (e.code === 'Escape' && document.body.classList.contains('clean-stream')) {
        setCleanMode(false);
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

    // Shared 3D Object, Studio Theme, Wall Pattern, Decor, Camera Angle, Light Mood, Knife, Material, Duration & Pixel Subject Pickers
    $('sel-object-3d').onchange = (e) => {
      engine.updateConfig({ object3d: e.target.value }, true);
    };
    if ($('sel-studio-theme')) {
      $('sel-studio-theme').onchange = (e) => engine.updateConfig({ studioTheme: e.target.value }, true);
    }
    if ($('sel-studio-pattern')) {
      $('sel-studio-pattern').onchange = (e) => engine.updateConfig({ studioPattern: e.target.value }, true);
    }
    if ($('sel-studio-decor')) {
      $('sel-studio-decor').onchange = (e) => engine.updateConfig({ studioDecor: e.target.value }, true);
    }
    if ($('sel-camera-angle')) {
      $('sel-camera-angle').onchange = (e) => engine.updateConfig({ cameraAngle: e.target.value }, false);
    }
    if ($('sel-light-mood')) {
      $('sel-light-mood').onchange = (e) => engine.updateConfig({ lightMood: e.target.value }, true);
    }
    if ($('sel-knife-style')) {
      $('sel-knife-style').onchange = (e) => engine.updateConfig({ knifeStyle: e.target.value }, true);
    }
    if ($('sel-material-style')) {
      $('sel-material-style').onchange = (e) => engine.updateConfig({ materialStyle: e.target.value }, true);
    }
    if ($('sel-cut-duration')) {
      $('sel-cut-duration').onchange = (e) => engine.updateConfig({ cutDuration: e.target.value }, true);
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

    // 2D Appearance
    $('sel-bg').onchange = (e) => engine.updateConfig({ background: e.target.value }, false);
    if ($('sel-bg-pattern')) $('sel-bg-pattern').onchange = (e) => engine.updateConfig({ bgPattern: e.target.value }, false);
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
