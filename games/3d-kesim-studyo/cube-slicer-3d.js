// Kategori: 3D Kesim Stüdyosu — 3D Küp Doğrama (10 → 1.000 Kesim · Real CC0 GLTF + Exact 3-Axis Knife + Progressive Clipping!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // 4 Escalating Rounds matching 01_avocado_cuts.mp4 (~30s total)
  const ROUNDS = [
    { cuts: 10,   cubes: 36,       cx: 4,  cy: 3,  cz: 3,  gx: 5,  gy: 4,  gz: 4,  dur: 6.2, approx: false },
    { cuts: 50,   cubes: 2532,     cx: 17, cy: 16, cz: 17, gx: 11, gy: 7,  gz: 8,  dur: 7.0, approx: false },
    { cuts: 100,  cubes: 18362,    cx: 34, cy: 33, cz: 33, gx: 16, gy: 9,  gz: 10, dur: 7.5, approx: false },
    { cuts: 1000, cubes: 17047000, cx: 334, cy: 333, cz: 333, gx: 22, gy: 12, gz: 13, dur: 9.0, approx: true },
  ];

  function createSession(config, seed) {
    const S3D = window.TRD.THREE_STUDIO;
    const rng = window.TRD.prng.create(seed);
    let objId = config.object3d || 'avocado';
    let objDef = S3D.getObject3D(objId);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.1, 60);
    camera.position.set(0.38, 5.15, 7.65);
    camera.lookAt(0, 0.48, 0.05);

    S3D.buildStudioEnvironment(scene, { bgColor: 0x161a1e, boardW: 6.0, boardD: 3.9, useRealBoard: false });

    // Canonical Chef Knife (Blade edge at -Y, Tip at +X, Handle at -X)
    const knife = S3D.createChefKnife();
    knife.position.set(1.2, 2.2, 0);
    knife.rotation.set(0, -Math.PI * 0.52, 0);
    scene.add(knife);

    const objectRoot = new THREE.Group();
    scene.add(objectRoot);

    // Dynamic Z clipping plane used strictly during Pass 3 (Z front-to-back)
    const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
    const shaderUniforms = {
      uBoxMin: { value: new THREE.Vector3(-1, 0, -1) },
      uBoxMax: { value: new THREE.Vector3(1, 1.5, 1) },
      uCutsX: { value: 0 },
      uCutsY: { value: 0 },
      uCutsZ: { value: 0 },
      uTotalX: { value: 4 },
      uTotalY: { value: 3 },
      uTotalZ: { value: 3 },
      uLineW: { value: 0.008 },
      uLineColor: { value: new THREE.Color(0xf4f9dc) },
    };

    let modelEntry = null;
    let intactMesh = null;
    let capMesh = null;
    let capMat = null;
    let instMesh = null;
    let voxels = [];
    let roundIdx = 0;
    let roundTime = 0;
    let totalTime = 0;
    let finished = false;
    let lastSoundCut = -1;
    let lastCapSliceIdx = -1;
    let displayCuts = 0;
    let displayCubes = 0;
    let needsRebuild = true;

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    function disposeMesh(m) {
      if (!m) return;
      if (m.parent) m.parent.remove(m);
      if (m.geometry && (!modelEntry || m.geometry !== modelEntry.geometry)) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose());
        else m.material.dispose();
      }
    }

    function updateCrossSectionCap(zWorld) {
      if (!modelEntry || !modelEntry.occ) return;
      const occ = modelEntry.occ;
      const contour = occ.getSliceContour(zWorld);
      if (capMesh) {
        if (capMesh.parent) capMesh.parent.remove(capMesh);
        capMesh.geometry.dispose();
        capMesh = null;
      }
      if (!contour || contour.length < 3) return;

      const shape = new THREE.Shape();
      shape.moveTo(contour[0][0], contour[0][1]);
      for (let i = 1; i < contour.length; i++) {
        shape.lineTo(contour[i][0], contour[i][1]);
      }
      shape.closePath();

      const geo = new THREE.ShapeGeometry(shape, 1);
      // Map normalized UVs across the object's X/Y bounding box so pit/rings stay centered!
      const pos = geo.attributes.position;
      const uvs = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        uvs[i * 2] = (x - occ.minX) / Math.max(0.01, occ.sx);
        uvs[i * 2 + 1] = (y - occ.minY) / Math.max(0.01, occ.sy);
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

      if (!capMat) {
        capMat = new THREE.MeshStandardMaterial({
          map: S3D.getInteriorTexture(objDef.interiorType),
          roughness: 0.42,
          metalness: 0.04,
          side: THREE.DoubleSide,
        });
      }
      capMesh = new THREE.Mesh(geo, capMat);
      capMesh.position.z = zWorld - 0.002;
      capMesh.castShadow = true;
      capMesh.receiveShadow = true;
      objectRoot.add(capMesh);
    }

    function setupRound(idx) {
      roundIdx = idx;
      roundTime = 0;
      lastSoundCut = -1;
      lastCapSliceIdx = -1;
      displayCuts = 0;
      displayCubes = 0;

      disposeMesh(intactMesh); intactMesh = null;
      if (capMesh) {
        if (capMesh.parent) capMesh.parent.remove(capMesh);
        capMesh.geometry.dispose();
        capMesh = null;
      }
      if (capMat) { capMat.dispose(); capMat = null; }
      disposeMesh(instMesh); instMesh = null;

      modelEntry = S3D.getLoadedModelSync(objId);
      if (!modelEntry) {
        needsRebuild = true;
        return;
      }
      needsRebuild = false;

      const rd = ROUNDS[idx];
      const occ = modelEntry.occ;
      clipPlane.constant = occ.maxZ + 2.0; // Fully unclipped during Pass 1 & Pass 2!

      shaderUniforms.uBoxMin.value.set(occ.minX, occ.minY, occ.minZ);
      shaderUniforms.uBoxMax.value.set(occ.maxX, occ.maxY, occ.maxZ);
      shaderUniforms.uCutsX.value = 0;
      shaderUniforms.uCutsY.value = 0;
      shaderUniforms.uCutsZ.value = 0;
      shaderUniforms.uTotalX.value = Math.min(rd.cx, 48);
      shaderUniforms.uTotalY.value = Math.min(rd.cy, 40);
      shaderUniforms.uTotalZ.value = Math.min(rd.cz, 40);
      shaderUniforms.uLineW.value = idx === 0 ? 0.0095 : idx === 1 ? 0.0055 : idx === 2 ? 0.0038 : 0.0024;

      const cutMat = S3D.cloneMaterialWithGridCuts(modelEntry.baseMaterial, shaderUniforms);
      cutMat.clippingPlanes = [clipPlane];
      cutMat.clipShadows = true;
      cutMat.side = THREE.DoubleSide;

      intactMesh = new THREE.Mesh(modelEntry.geometry, cutMat);
      intactMesh.castShadow = true;
      intactMesh.receiveShadow = true;
      objectRoot.add(intactMesh);

      // Precompute exact model-matched diced cubes ONLY from real GLTF occupancy!
      voxels = [];
      const dx = occ.sx / rd.gx;
      const dy = occ.sy / rd.gy;
      const dz = occ.sz / rd.gz;
      const pieceHalfY = dy * 0.48;

      for (let ix = 0; ix < rd.gx; ix++) {
        const x = occ.minX + ((ix + 0.5) / rd.gx) * occ.sx;
        for (let iy = 0; iy < rd.gy; iy++) {
          const y = occ.minY + ((iy + 0.5) / rd.gy) * occ.sy;
          for (let iz = 0; iz < rd.gz; iz++) {
            const z = occ.minZ + ((iz + 0.5) / rd.gz) * occ.sz;
            if (!occ.insideWorld(x, y, z)) continue;
            const col = occ.sampleColorWorld(x, y, z);
            voxels.push({
              x, y, z,
              z0: z,
              vx: 0, vy: 0, vz: 0,
              rx: 0, ry: 0, rz: 0,
              vrx: (rng() - 0.5) * 9,
              vry: (rng() - 0.5) * 9,
              vrz: (rng() - 0.5) * 9,
              halfY: pieceHalfY,
              released: false,
              col,
            });
          }
        }
      }

      // Slightly beveled-looking crisp cubes matching actual cut grid spacing!
      const boxGeo = new THREE.BoxGeometry(dx * 0.94, dy * 0.94, dz * 0.94);
      const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.04 });
      instMesh = new THREE.InstancedMesh(boxGeo, boxMat, Math.max(1, voxels.length));
      instMesh.castShadow = true;
      instMesh.receiveShadow = true;
      instMesh.visible = true;

      // Start all cubes hidden (scale 0) until Pass 3 slices their exact Z-slab!
      for (let i = 0; i < voxels.length; i++) {
        dummy.position.set(voxels[i].x, voxels[i].y, voxels[i].z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        instMesh.setMatrixAt(i, dummy.matrix);
        tmpColor.setHex(voxels[i].col);
        instMesh.setColorAt(i, tmpColor);
      }
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      scene.add(instMesh);

      // Position knife at Frame 0 ready for Pass 1 (diagonal vertical chop showing broad steel blade & walnut handle!)
      knife.visible = true;
      knife.rotation.set(0, -Math.PI * 0.34, -0.16);
      knife.position.set(occ.maxX * 0.72, occ.maxY + 0.32, 0.35);
    }

    setupRound(0);

    function step(dt) {
      if (finished) return [];
      if (needsRebuild) {
        setupRound(roundIdx);
        if (needsRebuild) return [];
      }

      const audio = [];
      const rd = ROUNDS[roundIdx];
      const occ = modelEntry.occ;
      const pace = Math.max(0.5, Math.min(1.8, config.pace || 1.0));
      const effDt = dt * pace;
      roundTime += effDt;
      totalTime += dt;

      const tNorm = Math.min(1, roundTime / rd.dur);
      const tP1 = 0.28, tP2 = 0.54, tP3 = 0.84;

      if (tNorm < tP1) {
        // ─── PASS 1: VERTICAL X CUTS (RIGHT -> LEFT) ───
        const p = tNorm / tP1;
        const doneX = Math.floor(p * rd.cx);
        displayCuts = doneX;
        displayCubes = 0;

        const visTotalX = shaderUniforms.uTotalX.value;
        shaderUniforms.uCutsX.value = Math.min(visTotalX, Math.floor(p * visTotalX));

        const xPos = occ.maxX - p * occ.sx;
        const visCuts = Math.min(rd.cx, 18);
        const chopWave = Math.abs(Math.sin(p * visCuts * Math.PI));
        knife.visible = true;
        knife.rotation.set(0, -Math.PI * 0.34, -0.14);
        knife.position.set(xPos, 0.05 + (1 - chopWave) * (occ.sy + 0.45), 0.30);

        if (doneX > lastSoundCut && (rd.cx <= 20 || doneX % Math.max(1, Math.floor(rd.cx / 24)) === 0)) {
          lastSoundCut = doneX;
          audio.push({ type: objDef.sound || 'chop', pitch: 0.92 + p * 0.28, gain: 0.72 });
        }
      } else if (tNorm < tP2) {
        // ─── PASS 2: HORIZONTAL Y CUTS (TOP -> BOTTOM, BLADE FLAT!) ───
        const p = (tNorm - tP1) / (tP2 - tP1);
        const doneY = Math.floor(p * rd.cy);
        displayCuts = rd.cx + doneY;
        displayCubes = 0;

        shaderUniforms.uCutsX.value = shaderUniforms.uTotalX.value;
        const visTotalY = shaderUniforms.uTotalY.value;
        shaderUniforms.uCutsY.value = Math.min(visTotalY, Math.floor(p * visTotalY));

        const yPos = occ.maxY - 0.08 - p * (occ.sy - 0.14);
        const visCuts = Math.min(rd.cy, 16);
        const sliceWave = Math.sin(p * visCuts * Math.PI);
        knife.visible = true;
        // Flat horizontal blade: edge faces -Z (into the fruit), handle on left (-X)
        knife.rotation.set(-Math.PI / 2, 0, 0);
        knife.position.set(0.35, Math.max(0.06, yPos), occ.maxZ + 0.45 - Math.abs(sliceWave) * (occ.sz + 0.55));

        if (displayCuts > lastSoundCut && (rd.cy <= 20 || doneY % Math.max(1, Math.floor(rd.cy / 22)) === 0)) {
          lastSoundCut = displayCuts;
          audio.push({ type: objDef.sound || 'chop', pitch: 1.05 + p * 0.3, gain: 0.68 });
        }
      } else if (tNorm < tP3) {
        // ─── PASS 3: VERTICAL Z CUTS (FRONT -> BACK) + PROGRESSIVE CLIP + REAL CAP + AVALANCHE! ───
        const p = (tNorm - tP2) / (tP3 - tP2);
        const doneZ = Math.floor(p * rd.cz);
        displayCuts = rd.cx + rd.cy + doneZ;
        displayCubes = Math.round(p * rd.cubes);

        shaderUniforms.uCutsX.value = shaderUniforms.uTotalX.value;
        shaderUniforms.uCutsY.value = shaderUniforms.uTotalY.value;
        shaderUniforms.uCutsZ.value = Math.min(shaderUniforms.uTotalZ.value, Math.floor(p * shaderUniforms.uTotalZ.value));

        // Knife vertical along X, slicing cleanly front (+maxZ) -> back (-maxZ)
        const cutZ = occ.maxZ - p * (occ.sz + 0.05);
        const visCuts = Math.min(rd.cz, 18);
        const chopWave = Math.abs(Math.sin(p * visCuts * Math.PI));
        knife.visible = true;
        knife.rotation.set(0, 0, 0);
        knife.position.set(0.55, 0.04 + (1 - chopWave) * (occ.sy + 0.5), cutZ);

        // Clip intact real 3D model strictly behind the knife!
        clipPlane.constant = cutZ;
        if (cutZ <= occ.minZ + 0.06) {
          if (intactMesh) intactMesh.visible = false;
          if (capMesh) capMesh.visible = false;
        } else {
          if (intactMesh) intactMesh.visible = true;
          const sliceBucket = Math.floor(p * 18);
          if (sliceBucket !== lastCapSliceIdx) {
            lastCapSliceIdx = sliceBucket;
            updateCrossSectionCap(cutZ);
          }
          if (capMesh) {
            capMesh.visible = true;
            capMesh.position.z = cutZ - 0.002;
          }
        }

        // Release ONLY voxels in front of the knife blade (z0 >= cutZ)!
        for (let i = 0; i < voxels.length; i++) {
          const v = voxels[i];
          if (!v.released && v.z0 >= cutZ) {
            v.released = true;
            v.vx = v.x * (0.45 + rng() * 0.55) + (rng() - 0.5) * 0.9;
            v.vy = 0.25 + rng() * 0.9;
            v.vz = 0.95 + rng() * 1.45; // spills forward toward viewer off the cut face!
          }
        }

        if (displayCuts > lastSoundCut && (rd.cz <= 20 || doneZ % Math.max(1, Math.floor(rd.cz / 24)) === 0)) {
          lastSoundCut = displayCuts;
          audio.push({ type: objDef.sound || 'chop', pitch: 1.15 + p * 0.45, gain: 0.74 });
        }
      } else {
        // ─── SETTLE & SHOWCASE MOUND ───
        displayCuts = rd.cuts;
        displayCubes = rd.cubes;
        if (intactMesh) intactMesh.visible = false;
        if (capMesh) capMesh.visible = false;
        knife.position.y += (occ.sy + 1.4 - knife.position.y) * Math.min(1, effDt * 6);
        knife.position.z += (-occ.sz * 0.85 - knife.position.z) * Math.min(1, effDt * 6);
        for (let i = 0; i < voxels.length; i++) {
          if (!voxels[i].released) {
            voxels[i].released = true;
            voxels[i].vz = 0.6 + rng() * 0.9;
            voxels[i].vx = (rng() - 0.5) * 0.9;
          }
        }
      }

      // Step falling diced cubes physics + natural conical pyramid pile height!
      if (instMesh) {
        const sub = Math.min(effDt, 0.033);
        const isFine = roundIdx >= 2;
        for (let i = 0; i < voxels.length; i++) {
          const v = voxels[i];
          if (!v.released) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            instMesh.setMatrixAt(i, dummy.matrix);
            continue;
          }
          v.vy -= 12.8 * sub;
          v.x += v.vx * sub;
          v.y += v.vy * sub;
          v.z += v.vz * sub;

          // Natural conical mound floor profile (heaps cleanly in center of cutting board)
          const rPile = Math.hypot(v.x * 0.78, (v.z - 0.35) * 0.85);
          const moundMax = isFine ? 0.95 : 0.42;
          const moundH = Math.max(0, moundMax * (1 - rPile / 2.25)) * ((i % 13) / 13);
          const floorY = v.halfY + moundH;

          if (v.y < floorY) {
            v.y = floorY;
            if (Math.abs(v.vy) > 0.75) {
              v.vy = -v.vy * 0.22;
            } else {
              v.vy = 0;
            }
            v.vx *= 0.80;
            v.vz *= 0.80;
            v.vrx *= 0.76;
            v.vry *= 0.76;
            v.vrz *= 0.76;
          }
          // Keep cleanly on wooden board
          if (v.x < -2.6) { v.x = -2.6; v.vx = Math.abs(v.vx) * 0.35; }
          if (v.x > 2.6) { v.x = 2.6; v.vx = -Math.abs(v.vx) * 0.35; }
          if (v.z < -1.65) { v.z = -1.65; v.vz = Math.abs(v.vz) * 0.35; }
          if (v.z > 1.75) { v.z = 1.75; v.vz = -Math.abs(v.vz) * 0.35; }

          v.rx += v.vrx * sub;
          v.ry += v.vry * sub;
          v.rz += v.vrz * sub;

          dummy.position.set(v.x, v.y, v.z);
          dummy.rotation.set(v.rx, v.ry, v.rz);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          instMesh.setMatrixAt(i, dummy.matrix);
        }
        instMesh.instanceMatrix.needsUpdate = true;
      }

      if (roundTime >= rd.dur) {
        if (roundIdx + 1 < ROUNDS.length) {
          setupRound(roundIdx + 1);
          audio.push({ type: 'whoosh', pitch: 1.0, gain: 0.45 });
        } else {
          finished = true;
        }
      }

      return audio;
    }

    function render(ctx, W, H, cfg) {
      if (needsRebuild && S3D.getLoadedModelSync(objId)) {
        setupRound(roundIdx);
      }

      const gl = S3D.getSharedRenderer();
      gl.renderer.render(scene, camera);
      ctx.drawImage(gl.canvas, 0, 0, W, H);

      const rd = ROUNDS[roundIdx];
      // Clean viral typography matching 01_avocado_cuts.mp4
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 16;
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 112px Inter, system-ui, sans-serif';
      ctx.fillText(displayCuts.toLocaleString('tr-TR'), W / 2, 240);

      ctx.fillStyle = '#f5a623';
      ctx.font = '800 38px Inter, system-ui, sans-serif';
      ctx.fillText('KESİM', W / 2, 326);

      const cubeStr = (rd.approx && displayCubes > 0 ? '≈ ' : '') + displayCubes.toLocaleString('tr-TR');
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 84px Inter, system-ui, sans-serif';
      ctx.fillText(cubeStr, W / 2, H - 235);

      ctx.fillStyle = '#f5a623';
      ctx.font = '800 32px Inter, system-ui, sans-serif';
      ctx.fillText('KÜP', W / 2, H - 166);

      if (!modelEntry) {
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.font = '600 28px Inter, system-ui, sans-serif';
        ctx.fillText('3D Model Yükleniyor...', W / 2, H / 2);
      }

      if (cfg && cfg.channelName) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.44)';
        ctx.font = '700 24px Inter, system-ui, sans-serif';
        ctx.fillText(cfg.channelName, W / 2, H - 56);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished() { return finished; },
      getStats() {
        const totalDur = ROUNDS.reduce((a, r) => a + r.dur, 0);
        return {
          time: totalTime,
          label: `${objDef.name.replace(' (CC0 3D)', '')} · ${displayCuts.toLocaleString('tr-TR')} kesim`,
          progress: Math.min(1, totalTime / totalDur),
        };
      },
      updateConfig(newCfg) {
        if (newCfg.object3d && newCfg.object3d !== objId) {
          objId = newCfg.object3d;
          objDef = S3D.getObject3D(objId);
          setupRound(0);
        }
      },
      dispose() {
        disposeMesh(intactMesh);
        if (capMesh) capMesh.geometry.dispose();
        if (capMat) capMat.dispose();
        disposeMesh(instMesh);
      },
    };
  }

  window.TRD.machines['cube-slicer-3d'] = {
    id: 'cube-slicer-3d',
    name: '3D Küp Doğrama (1.000 Kesim)',
    category: '3d-kesim-studyo',
    badge: '3D CC0',
    isCustom: true,
    uses3DObject: true,
    desc: 'Gerçek CC0 3D tarama modelleri (Avokado, Elma, Kivi, Fincan, Çizme...) 3 eksenli şef bıçağıyla 10 → 1.000 kesim küplere doğrar.',
    defaults: { object3d: 'avocado', soundPack: 'chop', questionText: '' },
    createSession,
  };
})();
