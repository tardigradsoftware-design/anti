// Kategori: 3D Kesim Stüdyosu — 3D 8 Bardak 1 Zar (Exact 08_cup_die.mp4 Front-3/4 Upright Cups + 100% In-Frame Oval!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  function createSession(config, seed) {
    const S3D = window.TRD.THREE_STUDIO;
    const rng = window.TRD.prng.create(seed);

    const scene = new THREE.Scene();
    const gl = S3D.getSharedRenderer();
    if (gl.envMap) scene.environment = gl.envMap;
    scene.background = new THREE.Color(0x03050a);

    // Front-angled 3/4 view matching 08_cup_die.mp4:
    // Cups stand UPRIGHT (narrow closed base on top, wide flanged lip on floor),
    // and ALL 8 cups + swap arcs stay 100% INSIDE the 9:16 portrait screen!
    const camera = new THREE.PerspectiveCamera(30, 1080 / 1920, 0.1, 80);
    camera.position.set(0, 10.6, 15.8);
    camera.lookAt(0, 0.15, 0.25);

    // Dramatic dark studio lighting for deep glossy crimson Solo cups + gold die
    const hemi = new THREE.HemisphereLight(0x8aa4ff, 0x05070c, 0.28);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(4.5, 14, 9.5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.left = -7; key.shadow.camera.right = 7;
    key.shadow.camera.top = 9; key.shadow.camera.bottom = -9;
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rimL = new THREE.DirectionalLight(0x60a5fa, 0.45);
    rimL.position.set(-8, 6, 2);
    scene.add(rimL);

    const rimR = new THREE.DirectionalLight(0xf472b6, 0.40);
    rimR.position.set(8, 6, -2);
    scene.add(rimR);

    // Deep jet-black studio table (envMapIntensity: 0 prevents grey studio softbox washout!)
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 40),
      new THREE.MeshStandardMaterial({ color: 0x05070e, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.0 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const OVAL_RX = 1.62;
    const OVAL_RZ = 3.15;

    const slots = [];
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i / 8) * Math.PI * 2;
      slots.push({ x: Math.cos(a) * OVAL_RX, z: Math.sin(a) * OVAL_RZ });
    }

    // Glowing cyan-to-magenta gradient oval border ring (matching 08_cup_die.mp4)
    const RING_RX = OVAL_RX + 0.88;
    const RING_RZ = OVAL_RZ + 1.25;
    const ringSegs = 96;
    const ringPos = [];
    const ringCols = [];
    const cCyan = new THREE.Color(0x38bdf8);
    const cPink = new THREE.Color(0xc084fc);
    const cTmp = new THREE.Color();
    for (let i = 0; i <= ringSegs; i++) {
      const a = (i / ringSegs) * Math.PI * 2;
      ringPos.push(Math.cos(a) * RING_RX, 0.018, Math.sin(a) * RING_RZ);
      cTmp.copy(cCyan).lerp(cPink, 0.5 + 0.5 * Math.sin(a));
      ringCols.push(cTmp.r, cTmp.g, cTmp.b);
    }
    const ringGeo = new THREE.BufferGeometry();
    ringGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPos, 3));
    ringGeo.setAttribute('color', new THREE.Float32BufferAttribute(ringCols, 3));
    const ringMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 });
    scene.add(new THREE.Line(ringGeo, ringMat));

    // Build realistic upright-inverted glossy crimson Solo party cup via LatheGeometry
    // Points ordered BOTTOM (y=0) -> TOP (y=1.06) so Three.js outward normals face OUTWARD!
    function createRedPartyCup() {
      const pts = [
        new THREE.Vector2(0.45, 0.0),
        new THREE.Vector2(0.49, 0.0),     // rests flat on floor Y=0
        new THREE.Vector2(0.50, 0.04),    // rolled bottom lip flare
        new THREE.Vector2(0.46, 0.08),
        new THREE.Vector2(0.43, 0.36),    // mid grip ridge
        new THREE.Vector2(0.41, 0.42),    // tapered glossy body
        new THREE.Vector2(0.38, 0.82),
        new THREE.Vector2(0.36, 0.86),    // upper rib
        new THREE.Vector2(0.34, 1.02),    // rounded top shoulder
        new THREE.Vector2(0.30, 1.06),    // top flat radius
        new THREE.Vector2(0.0, 1.06),     // closed flat top center
      ];
      const geo = new THREE.LatheGeometry(pts, 48);
      const mat = new THREE.MeshStandardMaterial({
        color: 0xa40c14,
        roughness: 0.20,
        metalness: 0.10,
        envMapIntensity: 0.42,
      });
      const cup = new THREE.Mesh(geo, mat);
      cup.castShadow = true;
      cup.receiveShadow = true;

      // Crisp glossy red lip accent at base
      const lip = new THREE.Mesh(
        new THREE.TorusGeometry(0.485, 0.022, 12, 48),
        new THREE.MeshStandardMaterial({ color: 0xdf1d2a, roughness: 0.18, metalness: 0.12, envMapIntensity: 0.42 })
      );
      lip.rotation.x = Math.PI / 2;
      lip.position.y = 0.025;
      cup.add(lip);

      return cup;
    }

    // 3D Golden Die with recessed dark pips + glowing gold floor ring
    const dieGroup = new THREE.Group();
    const dieMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      new THREE.MeshStandardMaterial({
        color: 0xf5be3b,
        metalness: 0.86,
        roughness: 0.20,
        envMapIntensity: 1.35,
      })
    );
    dieMesh.position.y = 0.22;
    dieMesh.castShadow = true;
    dieGroup.add(dieMesh);

    const pipGeo = new THREE.SphereGeometry(0.036, 10, 10);
    const pipMat = new THREE.MeshStandardMaterial({ color: 0x1a1204, roughness: 0.4 });
    // Top face (5 pips) + front face (3 pips)
    const topPips = [[-0.1, -0.1], [0.1, -0.1], [0, 0], [-0.1, 0.1], [0.1, 0.1]];
    for (const [px, pz] of topPips) {
      const p = new THREE.Mesh(pipGeo, pipMat);
      p.position.set(px, 0.43, pz);
      dieGroup.add(p);
    }
    const frontPips = [[-0.1, 0.32], [0, 0.22], [0.1, 0.12]];
    for (const [px, py] of frontPips) {
      const p = new THREE.Mesh(pipGeo, pipMat);
      p.position.set(px, py, 0.215);
      dieGroup.add(p);
    }
    dieGroup.rotation.y = 0.35;

    // Golden spotlight ring under the die during intro reveal
    const goldRing = new THREE.Mesh(
      new THREE.RingGeometry(0.44, 0.49, 40),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    goldRing.rotation.x = -Math.PI / 2;
    goldRing.position.set(slots[0].x, 0.02, slots[0].z);
    scene.add(goldRing);

    const dieCupIdx = 0; // Die always starts under top cup (#1) for instant visual clarity!
    dieGroup.position.set(slots[dieCupIdx].x, 0, slots[dieCupIdx].z);
    scene.add(dieGroup);

    const cups = [];
    for (let i = 0; i < 8; i++) {
      const mesh = createRedPartyCup();
      mesh.position.set(slots[i].x, 0, slots[i].z);
      scene.add(mesh);
      cups.push({ mesh, slot: i, x: slots[i].x, y: 0, z: slots[i].z });
    }

    // Generate 18 clean, 100% trackable pairwise swaps (strictly inside the oval!)
    const swaps = [];
    const totalSwaps = 18;
    const slotOwner = [0, 1, 2, 3, 4, 5, 6, 7];
    let lastDieSlot = 0;

    for (let s = 0; s < totalSwaps; s++) {
      const pairs = [];
      const used = new Set();
      // Always include the die cup in 75% of moves so the viewer actively tracks it!
      const moveCount = s < 3 ? 2 : 3;
      const curDieSlot = slotOwner.indexOf(dieCupIdx);
      if (s === 0 || rng() < 0.78) {
        // Pick a nearby or cross-oval slot (never same slot)
        let target = (curDieSlot + 1 + Math.floor(rng() * 6)) % 8;
        if (target === lastDieSlot) target = (target + 1) % 8;
        if (target === curDieSlot) target = (curDieSlot + 2) % 8;
        pairs.push([curDieSlot, target]);
        used.add(curDieSlot); used.add(target);
        lastDieSlot = curDieSlot;
      }
      let guard = 0;
      while (pairs.length < moveCount && guard < 40) {
        guard++;
        const a = Math.floor(rng() * 8);
        const b = Math.floor(rng() * 8);
        if (a !== b && !used.has(a) && !used.has(b)) {
          pairs.push([a, b]);
          used.add(a); used.add(b);
        }
      }
      // Record cup IDs & start/end positions
      const moves = pairs.map(([sa, sb]) => {
        const ca = slotOwner[sa];
        const cb = slotOwner[sb];
        slotOwner[sa] = cb;
        slotOwner[sb] = ca;
        return {
          cupA: ca, cupB: cb,
          fromA: slots[sa], toA: slots[sb],
          fromB: slots[sb], toB: slots[sa],
          slotA: sa, slotB: sb,
          arcSign: rng() < 0.5 ? 1 : -1,
        };
      });
      const dur = Math.max(0.46, 0.86 - s * 0.022);
      swaps.push({ moves, dur });
    }

    let time = 0;
    let phase = 'intro'; // 'intro' -> 'shuffle' -> 'choose' -> 'reveal'
    let swapIdx = 0;
    let swapT = 0;
    let finished = false;
    let chooseTime = 0;
    const INTRO_DUR = 2.5;
    const CHOOSE_DUR = 4.2;

    // Set initial Frame 0 pose: Cup 0 lifted cleanly to show golden die!
    cups[dieCupIdx].y = 1.28;
    cups[dieCupIdx].mesh.position.y = 1.28;

    function clampInsideOval(x, z) {
      // Strictly keep every cup inside the glowing oval boundary so ZERO cups ever leave the screen!
      const nx = x / (OVAL_RX * 1.04);
      const nz = z / (OVAL_RZ * 1.04);
      const r = Math.hypot(nx, nz);
      if (r > 1) {
        return { x: x / r, z: z / r };
      }
      return { x, z };
    }

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const pace = Math.max(0.6, Math.min(1.6, config.pace || 1.0));
      const effDt = dt * pace;
      time += dt;

      if (phase === 'intro') {
        const p = Math.min(1, time / INTRO_DUR);
        if (p < 0.55) {
          // Hold cup lifted so viewer sees golden die clearly!
          cups[dieCupIdx].y = 1.28;
          goldRing.material.opacity = 0.85 + Math.sin(time * 8) * 0.15;
        } else {
          // Smoothly lower cup down over the die
          const q = (p - 0.55) / 0.45;
          const ease = q * q * (3 - 2 * q);
          cups[dieCupIdx].y = 1.28 * (1 - ease);
          goldRing.material.opacity = 0.9 * (1 - ease);
        }
        cups[dieCupIdx].mesh.position.y = cups[dieCupIdx].y;
        dieGroup.visible = true;
        dieGroup.rotation.y += effDt * 0.9;

        if (time >= INTRO_DUR) {
          cups[dieCupIdx].y = 0;
          cups[dieCupIdx].mesh.position.y = 0;
          goldRing.visible = false;
          dieGroup.visible = false; // Hidden securely inside cup during shuffle!
          phase = 'shuffle';
          swapIdx = 0;
          swapT = 0;
          audio.push({ type: 'chop', pitch: 0.72, gain: 0.65 });
        }
      } else if (phase === 'shuffle') {
        const sw = swaps[swapIdx];
        swapT += effDt;
        const p = Math.min(1, swapT / sw.dur);
        const ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const arc = Math.sin(p * Math.PI);

        for (const m of sw.moves) {
          const dx = m.toA.x - m.fromA.x;
          const dz = m.toA.z - m.fromA.z;
          const len = Math.max(0.1, Math.hypot(dx, dz));
          // Perpendicular bulge kept gentle & inward-biased so cups stay cleanly inside the oval!
          const bulge = Math.min(0.65, len * 0.24) * arc * m.arcSign;
          const px = (-dz / len) * bulge;
          const pz = (dx / len) * bulge;

          const posA = clampInsideOval(
            m.fromA.x + dx * ease + px,
            m.fromA.z + dz * ease + pz
          );
          const posB = clampInsideOval(
            m.fromB.x - dx * ease - px,
            m.fromB.z - dz * ease - pz
          );

          cups[m.cupA].x = posA.x; cups[m.cupA].z = posA.z;
          cups[m.cupB].x = posB.x; cups[m.cupB].z = posB.z;
          cups[m.cupA].mesh.position.set(posA.x, 0, posA.z);
          cups[m.cupB].mesh.position.set(posB.x, 0, posB.z);
        }

        if (swapT >= sw.dur) {
          // Snap cleanly onto exact oval slots
          for (const m of sw.moves) {
            cups[m.cupA].slot = m.slotB;
            cups[m.cupB].slot = m.slotA;
            cups[m.cupA].x = m.toA.x; cups[m.cupA].z = m.toA.z;
            cups[m.cupB].x = m.toB.x; cups[m.cupB].z = m.toB.z;
            cups[m.cupA].mesh.position.set(m.toA.x, 0, m.toA.z);
            cups[m.cupB].mesh.position.set(m.toB.x, 0, m.toB.z);
          }
          audio.push({ type: 'whoosh', pitch: 0.85 + (swapIdx / totalSwaps) * 0.55, gain: 0.45 });
          swapIdx++;
          swapT = 0;
          if (swapIdx >= totalSwaps) {
            phase = 'choose';
            chooseTime = 0;
            dieGroup.position.set(cups[dieCupIdx].x, 0, cups[dieCupIdx].z);
            audio.push({ type: 'fanfare', pitch: 1.0, gain: 0.55 });
          }
        }
      } else if (phase === 'choose') {
        chooseTime += dt;
        if (config.cupReveal && chooseTime > 1.8) {
          dieGroup.visible = true;
          const lift = Math.min(1, (chooseTime - 1.8) / 0.7);
          const ease = lift * lift * (3 - 2 * lift);
          cups[dieCupIdx].y = ease * 1.35;
          cups[dieCupIdx].mesh.position.y = cups[dieCupIdx].y;
          dieGroup.rotation.y += dt * 1.4;
        }
        if (chooseTime >= CHOOSE_DUR) {
          finished = true;
        }
      }

      return audio;
    }

    // Project 3D cup front center to 2D canvas coordinates for crisp 1..8 numbers
    const projV = new THREE.Vector3();
    function projectToCanvas(x, y, z, W, H) {
      projV.set(x, y, z).project(camera);
      return {
        x: (projV.x * 0.5 + 0.5) * W,
        y: (-projV.y * 0.5 + 0.5) * H,
      };
    }

    function render(ctx, W, H, cfg) {
      const gl = S3D.getSharedRenderer();
      gl.renderer.render(scene, camera);
      ctx.drawImage(gl.canvas, 0, 0, W, H);

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Top Viral Title matching 08_cup_die.mp4
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 72px Inter, system-ui, sans-serif';
      const title = phase === 'choose' ? 'HANGİ BARDAK?' : '8 BARDAK. 1 ZAR.';
      ctx.fillText(title, W / 2, 185);

      if (phase === 'intro' || phase === 'shuffle') {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
        ctx.font = '700 32px Inter, system-ui, sans-serif';
        ctx.fillText('ZARI TAKİP ET', W / 2, H - 120);
      } else if (phase === 'choose') {
        // Draw crisp white numbers 1..8 centered right on the front side of each cup!
        ctx.font = '900 54px Inter, system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 10;
        for (let slot = 0; slot < 8; slot++) {
          const p = projectToCanvas(slots[slot].x, 0.56, slots[slot].z + 0.42, W, H);
          ctx.fillText(String(slot + 1), p.x, p.y);
        }
        ctx.fillStyle = '#fbbf24';
        ctx.font = '800 32px Inter, system-ui, sans-serif';
        ctx.fillText('YORUMA YAZ! 👇', W / 2, H - 120);
      }

      if (cfg && cfg.channelName) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.font = '700 22px Inter, system-ui, sans-serif';
        ctx.fillText(cfg.channelName, W / 2, H - 52);
      }
      ctx.restore();
    }

    const totalEst = INTRO_DUR + swaps.reduce((a, s) => a + s.dur, 0) + CHOOSE_DUR;
    return {
      step,
      render,
      isFinished() { return finished; },
      getStats() {
        const lbl = phase === 'intro' ? 'Zar Gösteriliyor'
          : phase === 'shuffle' ? `Karıştırma ${Math.min(totalSwaps, swapIdx + 1)}/${totalSwaps}`
          : 'Hangi Bardak?';
        return {
          time,
          label: lbl,
          progress: Math.min(1, time / totalEst),
        };
      },
      updateConfig() {},
      dispose() {
        ringGeo.dispose();
        ringMat.dispose();
      },
    };
  }

  window.TRD.machines['cup-shuffle-3d'] = {
    id: 'cup-shuffle-3d',
    name: '3D 8 Bardak 1 Zar',
    category: '3d-kesim-studyo',
    badge: 'Viral 3D',
    isCustom: true,
    usesCupReveal: true,
    desc: '8 parlak kırmızı 3D bardak sahne içinde kalarak altın zarı karıştırır — izleyici yorum toplayan viral dikkat testi.',
    defaults: { soundPack: 'chop', cupReveal: false, questionText: '' },
    createSession,
  };
})();
