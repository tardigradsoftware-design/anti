// Kategori: 3D Kesim Stüdyosu — 3D Küp Doğrama (10 → 1.000 Kesim · Shared 12 3D Objects!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // 4 Escalating Viral Rounds matching Avocado vs 1000 Cuts pacing (~28s total!)
  const ROUNDS = [
    { cuts: 10,   cubes: 36,       gridX: 4,  gridY: 3,  gridZ: 3,  dur: 5.5, approx: false },
    { cuts: 50,   cubes: 2532,     gridX: 11, gridY: 7,  gridZ: 7,  dur: 6.5, approx: false },
    { cuts: 100,  cubes: 18362,    gridX: 15, gridY: 9,  gridZ: 9,  dur: 7.2, approx: false },
    { cuts: 1000, cubes: 17047000, gridX: 20, gridY: 11, gridZ: 11, dur: 8.8, approx: true  },
  ];

  function createSession(config, seed) {
    const S3D = window.TRD.THREE_STUDIO;
    const rng = window.TRD.prng.create(seed);
    let objDef = S3D.getObject3D(config.object3d || 'avocado');

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.1, 60);
    camera.position.set(0.35, 5.55, 8.2);
    camera.lookAt(0, 0.55, 0);

    S3D.buildStudioEnvironment(scene, { bgColor: 0x171a1f, boardW: 6.4, boardD: 4.1 });

    // Chef Knife
    const knife = S3D.createChefKnife();
    knife.position.set(0, 2.2, 0);
    scene.add(knife);

    // Cut-line ring overlay container + intact 3D object + volumetric InstancedMesh cubes
    const objectRoot = new THREE.Group();
    scene.add(objectRoot);
    const cutLinesGroup = new THREE.Group();
    scene.add(cutLinesGroup);

    let intactMesh = null;
    let instMesh = null;
    let voxels = [];
    let roundIdx = 0;
    let roundTime = 0;
    let totalTime = 0;
    let finished = false;
    let lastCutSoundCount = -1;
    let lastSliceLines = 0;
    let displayCuts = 0;
    let displayCubes = 0;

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
      lastCutSoundCount = -1;
      lastSliceLines = 0;
      displayCuts = 0;
      displayCubes = 0;

      clearGroup(objectRoot);
      clearGroup(cutLinesGroup);
      if (instMesh) {
        scene.remove(instMesh);
        instMesh.geometry.dispose();
        instMesh.material.dispose();
        instMesh = null;
      }

      const [sx, sy, sz] = objDef.size;
      const baseY = sy * 0.5;

      // 1. Intact photorealistic 3D object resting cleanly on Y=0 wooden board
      intactMesh = objDef.buildMesh();
      intactMesh.position.set(0, baseY, 0);
      objectRoot.add(intactMesh);

      // 2. Precompute volumetric 3D voxels matching exact object silhouette & true cross-section interior!
      const rd = ROUNDS[idx];
      voxels = [];
      const dx = sx / rd.gridX;
      const dy = sy / rd.gridY;
      const dz = sz / rd.gridZ;

      for (let ix = 0; ix < rd.gridX; ix++) {
        const nx = ((ix + 0.5) / rd.gridX) * 2 - 1;
        for (let iy = 0; iy < rd.gridY; iy++) {
          const ny = ((iy + 0.5) / rd.gridY) * 2 - 1;
          for (let iz = 0; iz < rd.gridZ; iz++) {
            const nz = ((iz + 0.5) / rd.gridZ) * 2 - 1;
            if (!objDef.inside(nx, ny, nz)) continue;

            const x = nx * (sx * 0.5);
            const y = baseY + ny * (sy * 0.5);
            const z = nz * (sz * 0.5);
            const col = objDef.sampleColor(nx, ny, nz);

            voxels.push({
              x0: x, y0: y, z0: z,
              x, y, z,
              vx: 0, vy: 0, vz: 0,
              rx: 0, ry: 0, rz: 0,
              vrx: (rng() - 0.5) * 9,
              vry: (rng() - 0.5) * 9,
              vrz: (rng() - 0.5) * 9,
              nzNorm: (iz + 0.5) / rd.gridZ, // front-to-back release progress!
              released: false,
              col,
            });
          }
        }
      }

      const boxGeo = new THREE.BoxGeometry(dx * 0.96, dy * 0.96, dz * 0.96);
      const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.44, metalness: 0.05 });
      instMesh = new THREE.InstancedMesh(boxGeo, boxMat, Math.max(1, voxels.length));
      instMesh.castShadow = true;
      instMesh.receiveShadow = true;
      instMesh.visible = false;

      for (let i = 0; i < voxels.length; i++) {
        const v = voxels[i];
        dummy.position.set(v.x, v.y, v.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        instMesh.setMatrixAt(i, dummy.matrix);
        tmpColor.setHex(v.col);
        instMesh.setColorAt(i, tmpColor);
      }
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      scene.add(instMesh);
    }

    function addCutLine(axis, posNorm) {
      const [sx, sy, sz] = objDef.size;
      const baseY = sy * 0.5;
      const mat = new THREE.MeshBasicMaterial({ color: 0xf4f9e8, transparent: true, opacity: 0.72 });
      let mesh = null;
      if (axis === 'x') {
        const x = (posNorm * 2 - 1) * sx * 0.48;
        const r = Math.max(0.15, Math.sqrt(Math.max(0.02, 1 - (posNorm * 2 - 1) ** 2)));
        const geo = new THREE.RingGeometry(Math.min(sy, sz) * 0.48 * r, Math.min(sy, sz) * 0.505 * r, 32);
        mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.y = Math.PI / 2;
        mesh.position.set(x, baseY, 0);
      } else {
        const y = baseY + (posNorm * 2 - 1) * sy * 0.45;
        const r = Math.max(0.15, Math.sqrt(Math.max(0.02, 1 - (posNorm * 2 - 1) ** 2)));
        const geo = new THREE.RingGeometry(sx * 0.47 * r, sx * 0.495 * r, 32);
        mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.x = Math.PI / 2;
        mesh.scale.set(1, sz / sx, 1);
        mesh.position.set(0, y, 0);
      }
      if (mesh) cutLinesGroup.add(mesh);
    }

    setupRound(0);

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const rd = ROUNDS[roundIdx];
      const pace = Math.max(0.5, Math.min(1.8, config.pace || 1.0));
      const effDt = dt * pace;
      roundTime += effDt;
      totalTime += dt;

      const [sx, sy, sz] = objDef.size;
      const baseY = sy * 0.5;

      // Timeline per round:
      // 0.00..0.32 -> Phase 1: X-axis vertical chops
      // 0.32..0.58 -> Phase 2: Y-axis horizontal slices
      // 0.58..0.86 -> Phase 3: Z-axis final cross-cuts -> 3D CUBES CRUMBLE ONTO BOARD!
      // 0.86..1.00 -> Settle & showcase pile before next round
      const p = Math.min(1, roundTime / rd.dur);
      const cutsPerPhase = Math.floor(rd.cuts / 3);

      if (p < 0.32) {
        // PHASE 1: X-axis vertical chops
        const u = p / 0.32;
        const nCuts = Math.max(1, Math.min(cutsPerPhase, Math.floor(u * cutsPerPhase) + 1));
        displayCuts = nCuts;
        displayCubes = 0;

        // Knife sweeps right-to-left chopping cleanly vertically
        const chopFreq = Math.min(26, Math.max(4, cutsPerPhase));
        const chopWave = Math.abs(Math.sin(u * chopFreq * Math.PI));
        const kx = (0.5 - u) * sx * 0.98;
        knife.rotation.set(0, Math.PI / 2, 0);
        knife.position.set(kx, 0.04 + chopWave * (sy + 0.55), -0.4);

        const maxVisibleLines = Math.min(24, Math.floor(u * Math.min(24, cutsPerPhase)));
        while (lastSliceLines < maxVisibleLines) {
          lastSliceLines++;
          addCutLine('x', 1 - lastSliceLines / Math.min(24, cutsPerPhase + 1));
        }

        if (nCuts !== lastCutSoundCount) {
          lastCutSoundCount = nCuts;
          audio.push({ type: objDef.sound === 'glass' ? 'glass' : 'chop', intensity: 0.72, pitchBoost: u * 0.4, variant: rng() });
        }
      } else if (p < 0.58) {
        // PHASE 2: Y-axis horizontal slices
        const u = (p - 0.32) / 0.26;
        const nCuts = cutsPerPhase + Math.floor(u * cutsPerPhase);
        displayCuts = nCuts;
        displayCubes = 0;

        const sliceFreq = Math.min(22, Math.max(3, cutsPerPhase));
        const sweepZ = Math.sin(u * sliceFreq * Math.PI) * (sz * 0.72);
        const ky = sy * (1 - u * 0.92);
        knife.rotation.set(Math.PI / 2, 0, 0);
        knife.position.set(0.3, Math.max(0.08, ky), sweepZ);

        const totalLines = 24 + Math.floor(u * Math.min(18, cutsPerPhase));
        while (lastSliceLines < totalLines) {
          lastSliceLines++;
          addCutLine('y', 1 - (lastSliceLines - 24) / Math.min(18, cutsPerPhase + 1));
        }

        if (nCuts !== lastCutSoundCount) {
          lastCutSoundCount = nCuts;
          audio.push({ type: 'chop', intensity: 0.65, pitchBoost: 0.35 + u * 0.35, variant: rng() });
        }
      } else {
        // PHASE 3: Z-axis final cross-cuts -> SWITCH TO VOLUMETRIC 3D INSTANCED CUBES & CRUMBLE!
        const u = Math.min(1, (p - 0.58) / 0.28);
        const nCuts = Math.min(rd.cuts, cutsPerPhase * 2 + Math.ceil(u * (rd.cuts - cutsPerPhase * 2)));
        displayCuts = nCuts;
        displayCubes = Math.round(u * rd.cubes);

        if (intactMesh && intactMesh.visible) {
          intactMesh.visible = false;
          cutLinesGroup.visible = false;
          instMesh.visible = true;
          audio.push({ type: 'whoosh', intensity: 0.85, variant: rng() });
        }

        if (u < 1) {
          const chopFreq = Math.min(26, Math.max(4, cutsPerPhase));
          const chopWave = Math.abs(Math.sin(u * chopFreq * Math.PI));
          const kz = (0.5 - u) * sz * 1.05;
          knife.rotation.set(0, 0, 0);
          knife.position.set(0.3, 0.04 + chopWave * (sy + 0.5), kz);
          if (nCuts !== lastCutSoundCount) {
            lastCutSoundCount = nCuts;
            audio.push({ type: objDef.sound === 'glass' ? 'glass' : 'chop', intensity: 0.78, pitchBoost: 0.65 + u * 0.35, variant: rng() });
          }
        } else {
          // Retract knife cleanly out of the way to showcase final diced mound!
          knife.rotation.set(0, 0, 0);
          knife.position.set(0.4, 2.4, -2.8);
        }

        // Release & simulate real 3D gravity + wooden cutting board collisions for cubes!
        const halfCube = (sy / rd.gridY) * 0.48;
        const releaseFront = 1 - u * 1.08;
        for (let i = 0; i < voxels.length; i++) {
          const v = voxels[i];
          if (!v.released && v.nzNorm >= releaseFront) {
            v.released = true;
            // Natural outward spill impulse from knife wedge!
            v.vx = (v.x0 * 0.85 + (rng() - 0.5) * 1.9);
            v.vy = 0.6 + rng() * 1.7;
            v.vz = 1.4 + rng() * 2.1;
          }
          if (v.released) {
            v.vy -= 13.5 * dt;
            v.x += v.vx * dt;
            v.y += v.vy * dt;
            v.z += v.vz * dt;
            v.rx += v.vrx * dt;
            v.ry += v.vry * dt;
            v.rz += v.vrz * dt;

            // Pile-height approximation so thousands of cubes form a realistic mound on the oak board!
            const distFromCenter = Math.hypot(v.x * 0.65, (v.z - 0.35) * 0.85);
            const moundH = rd.cuts >= 100 ? Math.max(0, (1.15 - distFromCenter * 0.58) * (sy * 0.45)) : 0;
            const floorY = halfCube + moundH * (0.35 + (i % 7) * 0.1);

            if (v.y < floorY) {
              v.y = floorY;
              v.vy = -v.vy * 0.22;
              v.vx *= 0.72;
              v.vz *= 0.72;
              v.vrx *= 0.65;
              v.vry *= 0.65;
              v.vrz *= 0.65;
            }
            // Keep neatly on the cutting board
            if (v.x < -2.9) { v.x = -2.9; v.vx = Math.abs(v.vx) * 0.4; }
            if (v.x >  2.9) { v.x =  2.9; v.vx = -Math.abs(v.vx) * 0.4; }
            if (v.z < -1.8) { v.z = -1.8; v.vz = Math.abs(v.vz) * 0.4; }
            if (v.z >  1.85) { v.z = 1.85; v.vz = -Math.abs(v.vz) * 0.4; }
          }

          dummy.position.set(v.x, v.y, v.z);
          dummy.rotation.set(v.rx, v.ry, v.rz);
          dummy.updateMatrix();
          instMesh.setMatrixAt(i, dummy.matrix);
        }
        instMesh.instanceMatrix.needsUpdate = true;
      }

      // Advance to next round cleanly
      if (p >= 1) {
        if (roundIdx + 1 < ROUNDS.length) {
          setupRound(roundIdx + 1);
        } else {
          finished = true;
        }
      }

      return audio;
    }

    function render(ctx, W, H, liveCfg) {
      const { renderer, canvas: glCanvas } = S3D.getSharedRenderer();
      renderer.render(scene, camera);
      ctx.drawImage(glCanvas, 0, 0, W, H);

      // Crisp Viral 9:16 HUD matching Avocado vs 1000 Cuts!
      const fmt = window.TRD.prng.formatNumberTR;
      const rd = ROUNDS[roundIdx];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Top Big Cuts Counter
      if (liveCfg.showCounter !== false) {
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 6;
        ctx.font = '900 134px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(fmt(displayCuts), W / 2, 275);

        ctx.font = '800 42px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#f5a623';
        ctx.fillText('KESİM', W / 2, 365);

        // Bottom Big Cubes Counter
        ctx.font = '900 92px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#ffffff';
        const prefix = rd.approx && displayCubes > 0 ? '≈ ' : '';
        ctx.fillText(prefix + fmt(displayCubes), W / 2, 1615);

        ctx.font = '800 36px "Inter", system-ui, sans-serif';
        ctx.fillStyle = '#f5a623';
        ctx.fillText('KÜP', W / 2, 1688);
      }

      // Clean channel watermark
      const ch = (liveCfg.channelName || '').trim();
      if (ch) {
        ctx.shadowBlur = 10;
        ctx.font = '700 30px "Inter", system-ui, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.48)';
        ctx.fillText(ch, W / 2, 1785);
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
          label: `${objDef.name} · ${displayCuts} kesim`,
          progress: Math.min(1, doneDur / totalDur),
        };
      },
      updateConfig(nextCfg) {
        Object.assign(config, nextCfg);
      },
      dispose() {
        clearGroup(objectRoot);
        clearGroup(cutLinesGroup);
        if (instMesh) {
          instMesh.geometry.dispose();
          instMesh.material.dispose();
        }
      },
    };
  }

  window.TRD.machines['cube-slicer-3d'] = {
    id: 'cube-slicer-3d',
    category: '3d-kesim-studyo',
    name: '3D Küp Doğrama (1.000 Kesim)',
    badge: 'Viral',
    isCustom: true,
    uses3DObject: true,
    desc: 'Gerçek Three.js 3D sahnede 12 nesneyi (Avokado, Sabun, Terlik, Kupa, Cam Bardak...) 10 → 1.000 kesimle küplere doğrar.',
    defaultQuestion: '{N} kesim kaç küp yapar?',
    defaults: { object3d: 'avocado', pace: 1.0 },
    createSession,
  };
})();
