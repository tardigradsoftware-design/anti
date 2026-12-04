// Kategori: 3D Kesim Stüdyosu — 3D 8 Bardak 1 Zar (Which Cup Is Hiding the Die?)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // 8 Oval Cup Slot Positions in 3D XZ plane (matching reference oval!)
  const SLOTS = [
    { x:  0.00, z: -2.75 }, // 1: Top
    { x:  1.65, z: -1.45 }, // 2: Upper Right
    { x:  2.00, z:  0.45 }, // 3: Mid Right
    { x:  1.45, z:  2.25 }, // 4: Lower Right
    { x:  0.00, z:  2.95 }, // 5: Bottom
    { x: -1.45, z:  2.25 }, // 6: Lower Left
    { x: -2.00, z:  0.45 }, // 7: Mid Left
    { x: -1.65, z: -1.45 }, // 8: Upper Left
  ];

  function createRedCupMesh() {
    const g = new THREE.Group();
    const cupMat = new THREE.MeshStandardMaterial({
      color: 0xcc1818,
      roughness: 0.24,
      metalness: 0.08,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: 0xe63535,
      roughness: 0.18,
      metalness: 0.12,
    });

    // Upside-down glossy Solo cup profile
    const pts = [
      new THREE.Vector2(0.00, 1.18),
      new THREE.Vector2(0.38, 1.18),
      new THREE.Vector2(0.41, 1.12),
      new THREE.Vector2(0.45, 0.72),
      new THREE.Vector2(0.43, 0.68),
      new THREE.Vector2(0.48, 0.30),
      new THREE.Vector2(0.47, 0.26),
      new THREE.Vector2(0.55, 0.04),
      new THREE.Vector2(0.58, 0.00),
    ];
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 36), cupMat);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Rolled bottom lip rim
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.036, 10, 32), rimMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 0.036;
    g.add(lip);

    return g;
  }

  function createGoldenDieMesh() {
    const g = new THREE.Group();
    const dieMat = new THREE.MeshStandardMaterial({
      color: 0xf5b82e,
      metalness: 0.55,
      roughness: 0.25,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), dieMat);
    body.position.y = 0.21;
    body.castShadow = true;
    g.add(body);

    // Dark pips on top & front faces
    const pipMat = new THREE.MeshStandardMaterial({ color: 0x1a1206, roughness: 0.6 });
    const pipGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.02, 10);
    const topPips = [[-0.1, -0.1], [0.1, -0.1], [0, 0], [-0.1, 0.1], [0.1, 0.1]];
    topPips.forEach(([px, pz]) => {
      const p = new THREE.Mesh(pipGeo, pipMat);
      p.position.set(px, 0.42, pz);
      g.add(p);
    });
    return g;
  }

  function createSession(config, seed) {
    const S3D = window.TRD.THREE_STUDIO;
    const rng = window.TRD.prng.create(seed);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x060a14);

    // Dramatic angled top-down studio camera framing the entire oval cleanly!
    const camera = new THREE.PerspectiveCamera(38, 1080 / 1920, 0.1, 50);
    camera.position.set(0, 11.2, 5.2);
    camera.lookAt(0, 0.2, 0.15);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0a0f1c, 0.75);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 1.45);
    key.position.set(4, 12, 6);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.left = -5; key.shadow.camera.right = 5;
    key.shadow.camera.top = 5; key.shadow.camera.bottom = -5;
    scene.add(key);

    // Dark matte stage table
    const table = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0x080e1a, roughness: 0.82, metalness: 0.15 })
    );
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    scene.add(table);

    // Sleek glowing blue-violet oval arena outline on table
    const ovalPts = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      ovalPts.push(new THREE.Vector3(Math.cos(a) * 2.95, 0.015, Math.sin(a) * 4.1));
    }
    const ovalLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ovalPts),
      new THREE.LineBasicMaterial({ color: 0x3b82f6 })
    );
    scene.add(ovalLine);

    // Golden highlight ring around die during reveal
    const dieRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.54, 32),
      new THREE.MeshBasicMaterial({ color: 0xf5b82e, side: THREE.DoubleSide })
    );
    dieRing.rotation.x = -Math.PI / 2;
    dieRing.position.set(SLOTS[0].x, 0.02, SLOTS[0].z);
    scene.add(dieRing);

    // Golden 3D Die
    const dieMesh = createGoldenDieMesh();
    dieMesh.position.set(SLOTS[0].x, 0, SLOTS[0].z);
    scene.add(dieMesh);

    // 8 Glossy 3D Red Cups
    const cups = SLOTS.map((slot, idx) => {
      const mesh = createRedCupMesh();
      mesh.position.set(slot.x, 0, slot.z);
      scene.add(mesh);
      return { id: idx, slot: idx, mesh };
    });

    // Cup 0 starts over the golden die!
    const dieCupId = 0;

    // Pre-generate 20 smooth deterministic multi-pair shell-game swaps!
    const swaps = [];
    const totalSwaps = 20;
    for (let s = 0; s < totalSwaps; s++) {
      // Pick 2 non-overlapping pairs to swap simultaneously for exciting visual motion!
      const pool = [0, 1, 2, 3, 4, 5, 6, 7];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      const pairs = s < 3
        ? [[pool[0], pool[1]]]
        : [[pool[0], pool[1]], [pool[2], pool[3]]];
      // Ensure die cup moves frequently so viewer must stay sharp!
      const dur = Math.max(0.32, 0.72 - s * 0.019);
      swaps.push({ pairs, dur, arcDir: rng() < 0.5 ? 1 : -1 });
    }

    let time = 0;
    let phase = 'intro'; // 'intro' -> 'shuffle' -> 'result'
    let swapIdx = 0;
    let swapT = 0;
    let currentPairs = null;
    let finished = false;
    let showNumbers = false;
    let revealed = false;

    const introDur = 2.6;
    const resultDur = 4.2;

    function startSwap(idx) {
      swapIdx = idx;
      swapT = 0;
      const sw = swaps[idx];
      currentPairs = sw.pairs.map(([slotA, slotB]) => {
        const cupA = cups.find((c) => c.slot === slotA);
        const cupB = cups.find((c) => c.slot === slotB);
        return { cupA, cupB, fromA: SLOTS[slotA], fromB: SLOTS[slotB], slotA, slotB, arcDir: sw.arcDir };
      });
    }

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const pace = Math.max(0.6, Math.min(1.8, config.pace || 1.0));
      time += dt * pace;

      if (phase === 'intro') {
        // Lift Cup 0 smoothly to show the golden die, hold, then lower it down!
        const u = time / introDur;
        let liftY = 0;
        if (u < 0.25) liftY = Math.sin((u / 0.25) * Math.PI * 0.5) * 1.45;
        else if (u < 0.72) liftY = 1.45;
        else liftY = Math.cos(((u - 0.72) / 0.28) * Math.PI * 0.5) * 1.45;

        cups[dieCupId].mesh.position.y = liftY;
        dieMesh.rotation.y += dt * 1.8;
        dieMesh.visible = true;
        dieRing.visible = true;

        if (time >= introDur) {
          cups[dieCupId].mesh.position.y = 0;
          dieMesh.visible = false;
          dieRing.visible = false;
          phase = 'shuffle';
          startSwap(0);
          audio.push({ type: 'tick', intensity: 0.7, variant: rng() });
        }
      } else if (phase === 'shuffle') {
        const sw = swaps[swapIdx];
        swapT += (dt * pace) / sw.dur;
        const t = Math.min(1, swapT);
        // Smooth easeInOutCubic
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

        for (const pr of currentPairs) {
          const mx = (pr.fromA.x + pr.fromB.x) * 0.5;
          const mz = (pr.fromA.z + pr.fromB.z) * 0.5;
          const dx = pr.fromB.x - pr.fromA.x;
          const dz = pr.fromB.z - pr.fromA.z;
          const len = Math.hypot(dx, dz) || 1;
          const px = (-dz / len) * 0.85 * pr.arcDir;
          const pz = (dx / len) * 0.85 * pr.arcDir;
          const bulge = Math.sin(e * Math.PI);

          pr.cupA.mesh.position.set(
            pr.fromA.x + dx * e + px * bulge,
            0,
            pr.fromA.z + dz * e + pz * bulge
          );
          pr.cupB.mesh.position.set(
            pr.fromB.x - dx * e - px * bulge,
            0,
            pr.fromB.z - dz * e - pz * bulge
          );
        }

        if (swapT >= 1) {
          for (const pr of currentPairs) {
            pr.cupA.slot = pr.slotB;
            pr.cupB.slot = pr.slotA;
            pr.cupA.mesh.position.set(SLOTS[pr.cupA.slot].x, 0, SLOTS[pr.cupA.slot].z);
            pr.cupB.mesh.position.set(SLOTS[pr.cupB.slot].x, 0, SLOTS[pr.cupB.slot].z);
          }

          if (swapIdx + 1 < swaps.length) {
            startSwap(swapIdx + 1);
            audio.push({ type: 'tick', intensity: 0.65, pitchBoost: swapIdx / swaps.length, variant: rng() });
          } else {
            phase = 'result';
            swapT = 0;
            showNumbers = true;
            const winSlot = SLOTS[cups[dieCupId].slot];
            dieMesh.position.set(winSlot.x, 0, winSlot.z);
            dieRing.position.set(winSlot.x, 0.02, winSlot.z);
            audio.push({ type: 'marimba', noteIdx: 9, intensity: 0.85, variant: rng() });
          }
        }
      } else {
        // Result hold: numbers 1–8 displayed! Optional answer reveal if config.cupReveal is enabled
        swapT += dt;
        if (config.cupReveal && swapT > 1.8) {
          const ru = Math.min(1, (swapT - 1.8) / 0.7);
          cups[dieCupId].mesh.position.y = Math.sin(ru * Math.PI * 0.5) * 1.45;
          dieMesh.visible = true;
          dieRing.visible = true;
          dieMesh.rotation.y += dt * 2.2;
          if (!revealed) {
            revealed = true;
            audio.push({ type: 'fanfare', intensity: 0.85 });
          }
        }
        if (swapT >= resultDur) finished = true;
      }

      return audio;
    }

    // Project 3D cup top to 2D 1080x1920 screen coords for razor-sharp 1–8 numbers!
    function project2D(v3, W, H) {
      const p = v3.clone().project(camera);
      return [(p.x * 0.5 + 0.5) * W, (-p.y * 0.5 + 0.5) * H];
    }

    function render(ctx, W, H, liveCfg) {
      const { renderer, canvas: glCanvas } = S3D.getSharedRenderer();
      renderer.render(scene, camera);
      ctx.drawImage(glCanvas, 0, 0, W, H);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 18;

      // Top Title
      ctx.font = '900 68px "Inter", system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      const title = showNumbers ? 'HANGİ BARDAKTA?' : '8 BARDAK. 1 ZAR.';
      ctx.fillText(title, W / 2, 200);

      // Subtle instruction at bottom
      if (phase === 'intro') {
        ctx.font = '700 34px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#f5a623';
        ctx.fillText('ZARI TAKİP ET 👀', W / 2, 1740);
      } else if (showNumbers) {
        ctx.font = '700 34px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#f5a623';
        ctx.fillText(revealed ? `CEVAP: ${cups[dieCupId].slot + 1} NUMARA!` : 'YORUMA YAZ: 1 – 8', W / 2, 1740);

        // Crisp 1–8 numbers projected cleanly onto each cup!
        ctx.font = '900 58px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        for (let s = 0; s < SLOTS.length; s++) {
          const [sx, sy] = project2D(new THREE.Vector3(SLOTS[s].x, 0.72, SLOTS[s].z), W, H);
          ctx.fillText(String(s + 1), sx, sy);
        }
      }

      const ch = (liveCfg.channelName || '').trim();
      if (ch) {
        ctx.font = '700 28px "Inter", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fillText(ch, W / 2, 1825);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished: () => finished,
      getStats: () => {
        const estTotal = introDur + swaps.reduce((a, s) => a + s.dur, 0) + resultDur;
        return {
          time,
          label: showNumbers ? `Sonuç · #${cups[dieCupId].slot + 1}` : `Karıştırma ${swapIdx + 1}/${swaps.length}`,
          progress: Math.min(1, time / estTotal),
        };
      },
      updateConfig(nextCfg) { Object.assign(config, nextCfg); },
      dispose() {},
    };
  }

  window.TRD.machines['cup-shuffle-3d'] = {
    id: 'cup-shuffle-3d',
    category: '3d-kesim-studyo',
    name: '3D 8 Bardak 1 Zar',
    badge: 'Viral',
    isCustom: true,
    desc: '8 parlak 3D kırmızı bardak altında altın zar karıştırma — yorum toplayan viral dikkat testi.',
    defaultQuestion: 'Zar hangi bardakta? (1–8)',
    defaults: { pace: 1.0, cupReveal: false },
    createSession,
  };
})();
