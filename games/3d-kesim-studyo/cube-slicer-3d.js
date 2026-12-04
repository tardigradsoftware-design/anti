// Kategori: 3D Kesim Stüdyosu — 3D Küp Doğrama (10 → 1.000 Kesim · Exact 3-Axis Knife-to-Seam Sync + Motion-Blur Trails!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // 4 Escalating Rounds matching 01_avocado_cuts.mp4 (~30s total)
  const ROUNDS = [
    { cuts: 10,   cubes: 36,       cx: 4,   cy: 3,   cz: 3,   gx: 6,  gy: 4,  gz: 5,  dur: 6.4, approx: false },
    { cuts: 50,   cubes: 2532,     cx: 17,  cy: 16,  cz: 17,  gx: 13, gy: 8,  gz: 9,  dur: 7.2, approx: false },
    { cuts: 100,  cubes: 18362,    cx: 34,  cy: 33,  cz: 33,  gx: 18, gy: 10, gz: 12, dur: 7.6, approx: false },
    { cuts: 1000, cubes: 17047000, cx: 334, cy: 333, cz: 333, gx: 26, gy: 14, gz: 16, dur: 9.2, approx: true },
  ];

  function createSession(config, seed) {
    const S3D = window.TRD.THREE_STUDIO;
    const rng = window.TRD.prng.create(seed);
    let objId = config.object3d || 'avocado';
    let objDef = S3D.getObject3D(objId);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.1, 60);
    camera.position.set(-1.35, 5.05, 7.45);
    camera.lookAt(0.05, 0.45, 0.08);

    S3D.buildStudioEnvironment(scene, {
      bgColor: 0x101412,
      boardW: 6.2,
      boardD: 4.1,
      boardSlot: false,
      keyPos: [-4.2, 10.2, 6.2],
    });

    // Sleek Razor-Thin Brushed-Steel Chef Knife + 4 Motion-Blur Ghost Trails for fast passes!
    const knife = S3D.createChefKnife({ bladeLenL: 3.2, bladeLenR: 2.9, bladeH: 0.40 });
    scene.add(knife);

    const ghosts = [];
    for (let g = 0; g < 4; g++) {
      const gh = S3D.createChefKnife({
        bladeLenL: 3.2,
        bladeLenR: 2.9,
        bladeH: 0.40,
        ghost: true,
        opacity: 0.20 - g * 0.04,
      });
      gh.visible = false;
      scene.add(gh);
      ghosts.push(gh);
    }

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
      uLineW: { value: 0.0042 },
      uLineColor: { value: new THREE.Color(0xdfecc2) },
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

    function hideGhosts() {
      for (let i = 0; i < ghosts.length; i++) ghosts[i].visible = false;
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
          roughness: 0.44,
          metalness: 0.03,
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
      hideGhosts();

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
      clipPlane.constant = occ.maxZ + 2.0;

      shaderUniforms.uBoxMin.value.set(occ.minX, occ.minY, occ.minZ);
      shaderUniforms.uBoxMax.value.set(occ.maxX, occ.maxY, occ.maxZ);
      shaderUniforms.uCutsX.value = 0;
      shaderUniforms.uCutsY.value = 0;
      shaderUniforms.uCutsZ.value = 0;
      shaderUniforms.uTotalX.value = Math.min(rd.cx, 36);
      shaderUniforms.uTotalY.value = Math.min(rd.cy, 28);
      shaderUniforms.uTotalZ.value = Math.min(rd.cz, 28);
      // Hairline realistic cut seams (razor-thin!)
      shaderUniforms.uLineW.value = idx === 0 ? 0.0042 : idx === 1 ? 0.0028 : idx === 2 ? 0.0020 : 0.0014;

      const cutMat = S3D.cloneMaterialWithGridCuts(modelEntry.baseMaterial, shaderUniforms);
      cutMat.clippingPlanes = [clipPlane];
      cutMat.clipShadows = true;
      cutMat.side = THREE.DoubleSide;

      intactMesh = new THREE.Mesh(modelEntry.geometry, cutMat);
      intactMesh.castShadow = true;
      intactMesh.receiveShadow = true;
      objectRoot.add(intactMesh);

      // Exact model-matched diced cubes from 64x64 rasterized GLTF occupancy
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
            // Outer shell voxels get rich skin color; interior voxels get crisp fresh flesh/pit color!
            const isOuter = !occ.insideWorld(x + dx, y, z) || !occ.insideWorld(x - dx, y, z)
              || !occ.insideWorld(x, y + dy, z) || !occ.insideWorld(x, y - dy, z)
              || !occ.insideWorld(x, y, z + dz) || !occ.insideWorld(x, y, z - dz);
            const col = (isOuter && rng() < 0.72)
              ? occ.sampleSkinWorld(x, z)
              : occ.sampleFleshWorld(x, y, z);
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

      const boxGeo = new THREE.BoxGeometry(dx * 0.93, dy * 0.93, dz * 0.93);
      const boxMat = new THREE.MeshStandardMaterial({ roughness: 0.44, metalness: 0.03, envMapIntensity: 0.35 });
      instMesh = new THREE.InstancedMesh(boxGeo, boxMat, Math.max(1, voxels.length));
      instMesh.castShadow = true;
      instMesh.receiveShadow = true;
      instMesh.visible = true;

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

      // Frame 0: knife poised cleanly above the FIRST exact X cut plane (YZ plane, blade only in frame!)
      const firstX = occ.maxX - (1 / (shaderUniforms.uTotalX.value + 1)) * occ.sx;
      knife.visible = true;
      knife.rotation.set(0, -Math.PI / 2, 0);
      knife.position.set(firstX, occ.maxY + 0.55, 0.25);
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
      const useGhosts = roundIdx >= 1;

      if (tNorm < tP1) {
        // ─── PASS 1: EXACT VERTICAL X CUTS (STRICTLY IN YZ PLANE AT x = xCut!) ───
        const p = tNorm / tP1;
        const visTotalX = shaderUniforms.uTotalX.value;
        const u = p * visTotalX;
        const curIdx = Math.min(visTotalX, Math.floor(u) + 1);
        const frac = u - Math.floor(u); // 0..1 within this single chop

        // Exact world X of the shader's cut plane `curIdx`:
        const xCut = occ.maxX - (curIdx / (visTotalX + 1)) * occ.sx;

        // Smooth crisp downward slice (0 -> 0.46) and upward lift (0.46 -> 1.0)
        const downPhase = frac < 0.46
          ? 1 - Math.sin((frac / 0.46) * (Math.PI / 2))
          : Math.sin(((frac - 0.46) / 0.54) * (Math.PI / 2));
        const bladeY = 0.015 + downPhase * (occ.maxY + 0.52);

        // Reveal seam `curIdx` at the EXACT instant the blade slices through xCut!
        const completedVis = Math.max(0, curIdx - (frac >= 0.36 ? 0 : 1));
        shaderUniforms.uCutsX.value = completedVis;
        displayCuts = Math.min(rd.cx, Math.round((completedVis / visTotalX) * rd.cx));
        displayCubes = 0;

        // Knife strictly in YZ plane (rotY = -PI/2 -> handle off back-top, ONLY sleek blade crosses object!)
        knife.visible = true;
        knife.rotation.set(0, -Math.PI / 2, 0);
        knife.position.set(xCut, bladeY, -0.35);

        if (useGhosts) {
          const stepX = occ.sx / (visTotalX + 1);
          for (let g = 0; g < ghosts.length; g++) {
            const gx = xCut + (g + 1) * stepX * (roundIdx >= 2 ? 1.6 : 1.0);
            if (gx <= occ.maxX + 0.15) {
              ghosts[g].visible = true;
              ghosts[g].rotation.set(0, -Math.PI / 2, 0);
              ghosts[g].position.set(gx, 0.04 + ((g % 2) * 0.38), -0.35);
            } else {
              ghosts[g].visible = false;
            }
          }
        } else {
          hideGhosts();
        }

        if (displayCuts > lastSoundCut && (rd.cx <= 20 || displayCuts % Math.max(1, Math.floor(rd.cx / 24)) === 0)) {
          lastSoundCut = displayCuts;
          audio.push({ type: objDef.sound || 'chop', pitch: 0.92 + p * 0.28, gain: 0.72 });
        }
      } else if (tNorm < tP2) {
        // ─── PASS 2: EXACT HORIZONTAL Y CUTS (STRICTLY FLAT IN XZ PLANE AT y = yCut!) ───
        const p = (tNorm - tP1) / (tP2 - tP1);
        const visTotalY = shaderUniforms.uTotalY.value;
        const u = p * visTotalY;
        const curIdx = Math.min(visTotalY, Math.floor(u) + 1);
        const frac = u - Math.floor(u);

        // Exact world Y of the shader's cut plane `curIdx`:
        const yCut = occ.maxY - (curIdx / (visTotalY + 1)) * occ.sy;

        // Blade sweeps straight across Z through the object at exact y = yCut
        const sweepIn = Math.sin(frac * Math.PI);
        const bladeZ = occ.maxZ + 0.58 - sweepIn * (occ.sz + 0.68);

        shaderUniforms.uCutsX.value = shaderUniforms.uTotalX.value;
        const completedVis = Math.max(0, curIdx - (frac >= 0.38 ? 0 : 1));
        shaderUniforms.uCutsY.value = completedVis;
        displayCuts = rd.cx + Math.min(rd.cy, Math.round((completedVis / visTotalY) * rd.cy));
        displayCubes = 0;

        // Flat horizontal blade: edge at Y=0 rotated -PI/2 around X -> edge faces -Z, blade lies STRICTLY in y = yCut!
        knife.visible = true;
        knife.rotation.set(-Math.PI / 2, 0, 0);
        knife.position.set(0.35, Math.max(0.03, yCut), bladeZ);

        if (useGhosts) {
          const stepY = occ.sy / (visTotalY + 1);
          for (let g = 0; g < ghosts.length; g++) {
            const gy = yCut + (g + 1) * stepY * 1.4;
            if (gy <= occ.maxY) {
              ghosts[g].visible = true;
              ghosts[g].rotation.set(-Math.PI / 2, 0, 0);
              ghosts[g].position.set(0.35, gy, occ.minZ + 0.3 + g * 0.25);
            } else {
              ghosts[g].visible = false;
            }
          }
        } else {
          hideGhosts();
        }

        if (displayCuts > lastSoundCut && (rd.cy <= 20 || (displayCuts - rd.cx) % Math.max(1, Math.floor(rd.cy / 22)) === 0)) {
          lastSoundCut = displayCuts;
          audio.push({ type: objDef.sound || 'chop', pitch: 1.05 + p * 0.3, gain: 0.68 });
        }
      } else if (tNorm < tP3) {
        // ─── PASS 3: EXACT VERTICAL Z CUTS (STRICTLY IN XY PLANE AT z = zCut!) + CLIP + REAL CAP + CUBES! ───
        const p = (tNorm - tP2) / (tP3 - tP2);
        const visTotalZ = shaderUniforms.uTotalZ.value;
        const u = p * visTotalZ;
        const curIdx = Math.min(visTotalZ, Math.floor(u) + 1);
        const frac = u - Math.floor(u);

        // Exact world Z of the shader's cut plane `curIdx`:
        const zCut = occ.maxZ - (curIdx / (visTotalZ + 1)) * occ.sz;
        const downPhase = frac < 0.46
          ? 1 - Math.sin((frac / 0.46) * (Math.PI / 2))
          : Math.sin(((frac - 0.46) / 0.54) * (Math.PI / 2));
        const bladeY = 0.015 + downPhase * (occ.maxY + 0.55);

        shaderUniforms.uCutsX.value = shaderUniforms.uTotalX.value;
        shaderUniforms.uCutsY.value = shaderUniforms.uTotalY.value;
        const completedVis = Math.max(0, curIdx - (frac >= 0.36 ? 0 : 1));
        shaderUniforms.uCutsZ.value = completedVis;

        displayCuts = rd.cx + rd.cy + Math.min(rd.cz, Math.round((completedVis / visTotalZ) * rd.cz));
        displayCubes = Math.round((completedVis / visTotalZ) * rd.cubes);

        // Knife strictly in XY plane (rot = 0,0,0 -> handle off far-left, sleek steel blade across object!)
        knife.visible = true;
        knife.rotation.set(0, 0, 0);
        knife.position.set(0.38, bladeY, zCut);

        if (useGhosts) {
          const stepZ = occ.sz / (visTotalZ + 1);
          for (let g = 0; g < ghosts.length; g++) {
            const gz = zCut + (g + 1) * stepZ * 1.4;
            if (gz <= occ.maxZ + 0.1) {
              ghosts[g].visible = true;
              ghosts[g].rotation.set(0, 0, 0);
              ghosts[g].position.set(0.38, 0.08 + g * 0.22, gz);
            } else {
              ghosts[g].visible = false;
            }
          }
        } else {
          hideGhosts();
        }

        // Active clip plane advances strictly to the completed cut plane zClip!
        const zClip = completedVis > 0
          ? occ.maxZ - (completedVis / (visTotalZ + 1)) * occ.sz
          : occ.maxZ + 0.5;
        clipPlane.constant = zClip;

        if (completedVis >= visTotalZ) {
          if (intactMesh) intactMesh.visible = false;
          if (capMesh) capMesh.visible = false;
        } else if (completedVis > 0) {
          if (intactMesh) intactMesh.visible = true;
          if (completedVis !== lastCapSliceIdx) {
            lastCapSliceIdx = completedVis;
            updateCrossSectionCap(zClip);
          }
          if (capMesh) {
            capMesh.visible = true;
            capMesh.position.z = zClip - 0.002;
          }
        }

        // Release ONLY voxels in front of the completed cut plane (z0 >= zClip)!
        for (let i = 0; i < voxels.length; i++) {
          const v = voxels[i];
          if (!v.released && v.z0 >= zClip) {
            v.released = true;
            const spread = roundIdx >= 3 ? 0.65 : 0.95;
            v.vx = v.x * (0.35 + rng() * 0.45) + (rng() - 0.5) * spread;
            v.vy = 0.18 + rng() * 0.72;
            v.vz = (roundIdx >= 3 ? 0.65 : 0.90) + rng() * 1.25;
          }
        }

        if (displayCuts > lastSoundCut && (rd.cz <= 20 || (displayCuts - rd.cx - rd.cy) % Math.max(1, Math.floor(rd.cz / 24)) === 0)) {
          lastSoundCut = displayCuts;
          audio.push({ type: objDef.sound || 'chop', pitch: 1.15 + p * 0.45, gain: 0.74 });
        }
      } else {
        // ─── SETTLE & SHOWCASE MOUND ───
        displayCuts = rd.cuts;
        displayCubes = rd.cubes;
        hideGhosts();
        if (intactMesh) intactMesh.visible = false;
        if (capMesh) capMesh.visible = false;
        knife.position.y += (occ.sy + 1.55 - knife.position.y) * Math.min(1, effDt * 6);
        knife.position.z += (-occ.sz * 0.95 - knife.position.z) * Math.min(1, effDt * 6);
        for (let i = 0; i < voxels.length; i++) {
          if (!voxels[i].released) {
            voxels[i].released = true;
            voxels[i].vz = 0.5 + rng() * 0.85;
            voxels[i].vx = (rng() - 0.5) * 0.85;
          }
        }
      }

      // Step falling diced cubes / fine powder physics + natural conical mound!
      if (instMesh) {
        const sub = Math.min(effDt, 0.033);
        const isPowder = roundIdx >= 3;
        const isFine = roundIdx >= 2;
        for (let i = 0; i < voxels.length; i++) {
          const v = voxels[i];
          if (!v.released) {
            dummy.scale.set(0, 0, 0);
            dummy.updateMatrix();
            instMesh.setMatrixAt(i, dummy.matrix);
            continue;
          }
          v.vy -= 13.2 * sub;
          v.x += v.vx * sub;
          v.y += v.vy * sub;
          v.z += v.vz * sub;

          const rPile = Math.hypot(v.x * 0.76, (v.z - 0.32) * 0.84);
          const moundMax = isPowder ? 1.12 : isFine ? 0.82 : 0.34;
          const moundH = Math.max(0, moundMax * (1 - rPile / 2.25)) * ((i % 17) / 17);
          const floorY = v.halfY + moundH;

          if (v.y < floorY) {
            v.y = floorY;
            if (Math.abs(v.vy) > 0.75) {
              v.vy = -v.vy * (isPowder ? 0.12 : 0.22);
            } else {
              v.vy = 0;
            }
            v.vx *= 0.78;
            v.vz *= 0.78;
            v.vrx *= 0.74;
            v.vry *= 0.74;
            v.vrz *= 0.74;
          }
          if (v.x < -2.65) { v.x = -2.65; v.vx = Math.abs(v.vx) * 0.3; }
          if (v.x > 2.65) { v.x = 2.65; v.vx = -Math.abs(v.vx) * 0.3; }
          if (v.z < -1.7) { v.z = -1.7; v.vz = Math.abs(v.vz) * 0.3; }
          if (v.z > 1.8) { v.z = 1.8; v.vz = -Math.abs(v.vz) * 0.3; }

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
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      ctx.shadowColor = 'rgba(0,0,0,0.68)';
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
