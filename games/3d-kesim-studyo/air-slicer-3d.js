// Kategori: 3D Kesim Stüdyosu — 3D Havada Kesim (1 → 25.000 Kesim · Floating 3D Multi-Knife Slicer!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  const ROUNDS = [
    { target: 1,     chunks: 18,   dur: 3.4 },
    { target: 3,     chunks: 44,   dur: 3.6 },
    { target: 10,    chunks: 110,  dur: 4.0 },
    { target: 60,    chunks: 320,  dur: 4.6 },
    { target: 250,   chunks: 680,  dur: 5.0 },
    { target: 25000, chunks: 1450, dur: 6.4 },
  ];

  function createSession(config, seed) {
    const S3D = window.TRD.THREE_STUDIO;
    const rng = window.TRD.prng.create(seed);
    const objDef = S3D.getObject3D(config.object3d || 'onion');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.1, 60);
    camera.position.set(0, 3.8, 7.8);
    camera.lookAt(0, 1.35, 0);

    S3D.buildStudioEnvironment(scene, { bgColor: 0x1e1624, boardW: 5.6, boardD: 3.4, withWall: false });

    // 3 Orbiting 3D Chef Knives slashing from all 3D angles!
    const knives = [0, 1, 2].map(() => {
      const k = S3D.createChefKnife();
      k.scale.set(0.85, 0.85, 0.85);
      k.visible = false;
      scene.add(k);
      return k;
    });

    const floatY = 2.25;
    const objectRoot = new THREE.Group();
    objectRoot.position.set(0, floatY, 0);
    scene.add(objectRoot);

    const cutRings = new THREE.Group();
    cutRings.position.set(0, floatY, 0);
    scene.add(cutRings);

    let intactMesh = null;
    let instMesh = null;
    let chunks = [];
    let roundIdx = 0;
    let roundTime = 0;
    let totalTime = 0;
    let finished = false;
    let currentCuts = 0;
    let lastSoundStep = -1;
    let exploded = false;

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    function clearGroup(grp) {
      while (grp.children.length > 0) {
        const ch = grp.children[0];
        grp.remove(ch);
        if (ch.geometry) ch.geometry.dispose();
        if (ch.material) {
          if (Array.isArray(ch.material)) ch.material.forEach((m) => m.dispose());
          else ch.material.dispose();
        }
      }
    }

    function setupRound(idx) {
      roundIdx = idx;
      roundTime = 0;
      currentCuts = 0;
      lastSoundStep = -1;
      exploded = false;

      clearGroup(objectRoot);
      clearGroup(cutRings);
      if (instMesh) {
        scene.remove(instMesh);
        instMesh.geometry.dispose();
        instMesh.material.dispose();
        instMesh = null;
      }

      intactMesh = objDef.buildMesh();
      objectRoot.add(intactMesh);
      objectRoot.visible = true;
      cutRings.visible = true;

      // Build volumetric 3D fragments (larger faceted wedges for low cut counts, dense fine dice for 25,000 cuts!)
      const rd = ROUNDS[idx];
      const [sx, sy, sz] = objDef.size;
      chunks = [];
      let attempts = 0;
      while (chunks.length < rd.chunks && attempts < rd.chunks * 6) {
        attempts++;
        const nx = rng() * 2 - 1;
        const ny = rng() * 2 - 1;
        const nz = rng() * 2 - 1;
        if (!objDef.inside(nx, ny, nz)) continue;

        const x = nx * sx * 0.5;
        const y = floatY + ny * sy * 0.5;
        const z = nz * sz * 0.5;
        const col = objDef.sampleColor(nx, ny, nz);
        const dirLen = Math.hypot(nx, ny, nz) || 1;
        chunks.push({
          x, y, z,
          vx: (nx / dirLen) * (1.2 + rng() * 2.4),
          vy: (ny / dirLen) * 1.4 + rng() * 1.2,
          vz: (nz / dirLen) * (1.2 + rng() * 2.2),
          rx: rng() * 6, ry: rng() * 6, rz: rng() * 6,
          vrx: (rng() - 0.5) * 12, vry: (rng() - 0.5) * 12, vrz: (rng() - 0.5) * 12,
          col,
        });
      }

      const fragSize = rd.target <= 3 ? 0.55 : rd.target <= 10 ? 0.36 : rd.target <= 60 ? 0.22 : rd.target <= 250 ? 0.14 : 0.085;
      const geo = rd.target <= 60
        ? new THREE.DodecahedronGeometry(fragSize, 0)
        : new THREE.BoxGeometry(fragSize, fragSize, fragSize);
      const mat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.05 });
      instMesh = new THREE.InstancedMesh(geo, mat, Math.max(1, chunks.length));
      instMesh.castShadow = true;
      instMesh.receiveShadow = true;
      instMesh.visible = false;

      for (let i = 0; i < chunks.length; i++) {
        tmpColor.setHex(chunks[i].col);
        instMesh.setColorAt(i, tmpColor);
      }
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      scene.add(instMesh);
    }

    function addSlashRing() {
      const [sx, sy, sz] = objDef.size;
      const r = Math.max(sx, sy, sz) * 0.505;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(r, 0.014, 6, 40),
        new THREE.MeshBasicMaterial({ color: 0xf7eef4, transparent: true, opacity: 0.85 })
      );
      ring.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI);
      cutRings.add(ring);
    }

    setupRound(0);

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const rd = ROUNDS[roundIdx];
      const pace = Math.max(0.5, Math.min(1.8, config.pace || 1.0));
      roundTime += dt * pace;
      totalTime += dt;

      const p = Math.min(1, roundTime / rd.dur);

      // 0.00..0.58 -> High-speed multi-knife 3D slashing around floating object
      // 0.58..0.64 -> Dramatic beat freeze before collapse
      // 0.64..1.00 -> Explosive shatter & avalanche onto wooden cutting board!
      if (p < 0.58) {
        const u = p / 0.58;
        // Exponential ramp for high cut counts (25,000 cuts!)
        currentCuts = rd.target > 100
          ? Math.max(1, Math.floor(Math.pow(u, 2.2) * rd.target))
          : Math.max(1, Math.ceil(u * rd.target));

        // Gentle hover levitation
        objectRoot.rotation.y += dt * 0.8;
        cutRings.rotation.y = objectRoot.rotation.y;

        const activeKnives = rd.target === 1 ? 1 : rd.target <= 10 ? 2 : 3;
        knives.forEach((k, i) => {
          k.visible = i < activeKnives;
          if (!k.visible) return;
          const a = u * (6 + i * 5) * Math.PI + i * 2.1;
          const sweep = Math.sin(u * (10 + i * 7) * Math.PI) * 1.6;
          k.position.set(Math.cos(a) * 1.45, floatY + Math.sin(a * 1.3) * 0.95, Math.sin(a) * 1.35 + sweep * 0.25);
          k.rotation.set(a * 0.6, -a, Math.cos(a) * 0.9);
        });

        const maxRings = Math.min(34, rd.target);
        const wantRings = Math.min(maxRings, Math.ceil(u * maxRings));
        while (cutRings.children.length < wantRings) {
          addSlashRing();
        }

        const soundStep = Math.floor(u * Math.min(24, Math.max(1, rd.target)));
        if (soundStep !== lastSoundStep) {
          lastSoundStep = soundStep;
          audio.push({
            type: 'marimba',
            noteIdx: soundStep,
            intensity: 0.72,
            variant: rng(),
          });
        }
      } else if (p < 0.64) {
        // Dramatic freeze-beat! Knives vanish, floating sliced object holds suspended for 1 beat
        currentCuts = rd.target;
        knives.forEach((k) => { k.visible = false; });
        const pulse = 1 + Math.sin((p - 0.58) / 0.06 * Math.PI) * 0.04;
        objectRoot.scale.set(pulse, pulse, pulse);
      } else {
        // EXPLOSIVE CRUMBLE & AVALANCHE ONTO WOODEN BOARD!
        currentCuts = rd.target;
        knives.forEach((k) => { k.visible = false; });

        if (!exploded) {
          exploded = true;
          objectRoot.visible = false;
          cutRings.visible = false;
          objectRoot.scale.set(1, 1, 1);
          instMesh.visible = true;
          audio.push({ type: 'whoosh', intensity: 0.92, variant: rng() });
          audio.push({ type: 'marimba', noteIdx: 12, intensity: 0.85, variant: rng() });
        }

        const fragFloor = rd.target <= 10 ? 0.20 : 0.08;
        for (let i = 0; i < chunks.length; i++) {
          const c = chunks[i];
          c.vy -= 16.5 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.z += c.vz * dt;
          c.rx += c.vrx * dt;
          c.ry += c.vry * dt;
          c.rz += c.vrz * dt;

          // Natural mound height on board
          const dist = Math.hypot(c.x * 0.7, c.z * 0.85);
          const mound = rd.target >= 60 ? Math.max(0, (1.45 - dist * 0.68) * 0.72) : 0;
          const floorY = fragFloor + mound * (0.3 + (i % 9) * 0.09);

          if (c.y < floorY) {
            c.y = floorY;
            c.vy = -c.vy * 0.25;
            c.vx *= 0.72;
            c.vz *= 0.72;
            c.vrx *= 0.65;
            c.vry *= 0.65;
            c.vrz *= 0.65;
          }

          dummy.position.set(c.x, c.y, c.z);
          dummy.rotation.set(c.rx, c.ry, c.rz);
          dummy.updateMatrix();
          instMesh.setMatrixAt(i, dummy.matrix);
        }
        instMesh.instanceMatrix.needsUpdate = true;
      }

      if (p >= 1) {
        if (roundIdx + 1 < ROUNDS.length) setupRound(roundIdx + 1);
        else finished = true;
      }
      return audio;
    }

    function render(ctx, W, H, liveCfg) {
      const { renderer, canvas: glCanvas } = S3D.getSharedRenderer();
      renderer.render(scene, camera);
      ctx.drawImage(glCanvas, 0, 0, W, H);

      const fmt = window.TRD.prng.formatNumberTR;
      const rd = ROUNDS[roundIdx];

      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 5;

      if (liveCfg.showCounter !== false) {
        ctx.font = '900 96px "Inter", system-ui, sans-serif';
        ctx.fillStyle = exploded ? '#4ade80' : '#ffffff';
        ctx.fillText(`${fmt(rd.target)} Kesim`, W / 2, 275);

        if (rd.target >= 250 && !exploded) {
          ctx.font = '700 44px "JetBrains Mono", monospace';
          ctx.fillStyle = '#f5a623';
          ctx.fillText(`${fmt(currentCuts)} / ${fmt(rd.target)}`, W / 2, 360);
        }
      }

      const ch = (liveCfg.channelName || '').trim();
      if (ch) {
        ctx.font = '700 30px "Inter", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillText(ch, W / 2, 428);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished: () => finished,
      getStats: () => {
        const totalDur = ROUNDS.reduce((a, r) => a + r.dur, 0);
        const doneDur = ROUNDS.slice(0, roundIdx).reduce((a, r) => a + r.dur, 0) + roundTime;
        return {
          time: totalTime,
          label: `${objDef.name} · ${currentCuts} kesim`,
          progress: Math.min(1, doneDur / totalDur),
        };
      },
      updateConfig(nextCfg) { Object.assign(config, nextCfg); },
      dispose() {
        clearGroup(objectRoot);
        clearGroup(cutRings);
        if (instMesh) { instMesh.geometry.dispose(); instMesh.material.dispose(); }
      },
    };
  }

  window.TRD.machines['air-slicer-3d'] = {
    id: 'air-slicer-3d',
    category: '3d-kesim-studyo',
    name: '3D Havada Kesim (25.000 Kesim)',
    badge: 'Viral',
    isCustom: true,
    uses3DObject: true,
    desc: 'Havada asılı 3D nesneyi çoklu bıçaklarla 1 → 25.000 kez kesip tahtaya parça yağmuru gibi döker.',
    defaultQuestion: '{N} kesim nasıl görünür?',
    defaults: { object3d: 'onion', pace: 1.0 },
    createSession,
  };
})();
