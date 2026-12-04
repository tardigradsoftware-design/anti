// Kategori: 3D Kesim Stüdyosu — 3D Havada Kesim (1 → 25.000 Kesim · Real CC0 GLTF + Real 3D Triangle Mesh Slicer!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // Escalating Viral Rounds matching 07_25k_cuts.mp4 (~32s total)
  const ROUNDS = [
    { cuts: 1,     mode: 'mesh',  meshPlanes: 1,  dur: 3.9, slashFrac: 0.42 },
    { cuts: 3,     mode: 'mesh',  meshPlanes: 3,  dur: 4.3, slashFrac: 0.46 },
    { cuts: 10,    mode: 'mesh',  meshPlanes: 4,  dur: 4.6, slashFrac: 0.50 },
    { cuts: 60,    mode: 'grain', grid: 11,       dur: 4.8, slashFrac: 0.55 },
    { cuts: 250,   mode: 'grain', grid: 14,       dur: 5.0, slashFrac: 0.58 },
    { cuts: 2500,  mode: 'grain', grid: 18,       dur: 5.0, slashFrac: 0.60 },
    { cuts: 25000, mode: 'grain', grid: 21,       dur: 5.4, slashFrac: 0.62 },
  ];

  function createSession(config, seed) {
    const S3D = window.TRD.THREE_STUDIO;
    const rng = window.TRD.prng.create(seed);
    let objId = config.object3d || 'onion';
    let objDef = S3D.getObject3D(objId);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1080 / 1920, 0.1, 60);
    camera.position.set(0, 3.65, 8.9);
    camera.lookAt(0, 1.55, 0);

    S3D.buildStudioEnvironment(scene, {
      bgColor: 0x1a131f,
      boardW: 5.2,
      boardD: 2.9,
      withWall: false,
      useRealBoard: false,
    });

    const floatY = 1.95; // Object hovers dramatically above the wooden cutting board!
    const objectRoot = new THREE.Group();
    scene.add(objectRoot);

    // 3 High-Speed 3D Chef Knives slashing from diagonal 3D angles!
    const knives = [];
    for (let k = 0; k < 3; k++) {
      const kn = S3D.createChefKnife();
      kn.visible = false;
      scene.add(kn);
      knives.push(kn);
    }

    // Flying juice/dust droplets during rapid slashing
    const SPARK_MAX = 72;
    const sparkGeo = new THREE.SphereGeometry(0.032, 6, 6);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfff3f8 });
    const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_MAX);
    const sparks = [];
    for (let i = 0; i < SPARK_MAX; i++) sparks.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    scene.add(sparkMesh);

    // GLSL Plane-Cut Shader Uniforms (up to 48 exact 3D great-circle cut seams on real GLTF!)
    const planeArray = [];
    for (let i = 0; i < 48; i++) planeArray.push(new THREE.Vector4(0, 1, 0, 0));
    const shaderUniforms = {
      uPlanes: { value: planeArray },
      uPlaneCount: { value: 0 },
      uCenter: { value: new THREE.Vector3(0, 1.1, 0) },
      uLineW: { value: 0.024 },
      uLineColor: { value: new THREE.Color(0xfff7e8) },
    };

    let modelEntry = null;
    let intactMesh = null;
    let meshPieces = [];      // Real 3D sliced halves/wedges from sliceMeshByPlanes!
    let instMesh = null;      // Granular mound for 60..25,000 cuts!
    let voxels = [];
    let roundPlanes = [];     // Precomputed 3D slash planes for this round
    let roundIdx = 0;
    let roundTime = 0;
    let totalTime = 0;
    let finished = false;
    let dropped = false;
    let displayedCuts = 0;
    let lastSoundCut = -1;
    let needsRebuild = true;

    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    function clearPieces() {
      for (const p of meshPieces) {
        if (p.group.parent) p.group.parent.remove(p.group);
        p.group.traverse((ch) => {
          if (ch.isMesh && ch.geometry) ch.geometry.dispose();
        });
      }
      meshPieces = [];
    }

    function disposeMesh(m) {
      if (!m) return;
      if (m.parent) m.parent.remove(m);
      if (m.geometry && (!modelEntry || m.geometry !== modelEntry.geometry)) m.geometry.dispose();
      if (m.material) {
        if (Array.isArray(m.material)) m.material.forEach((x) => x.dispose());
        else m.material.dispose();
      }
    }

    function generatePlanes(rd) {
      const list = [];
      const count = Math.min(48, Math.max(rd.meshPlanes || 1, Math.min(rd.cuts, 44)));
      if (rd.cuts === 1) {
        // Exact iconic diagonal clean half-cut matching 07_25k_cuts.mp4 00:03!
        const n = new THREE.Vector3(0.28, 0.92, 0.25).normalize();
        list.push({ normal: n, offset: 0.0 });
      } else if (rd.cuts === 3) {
        // 3 orthogonal/angled planes -> 6-8 clean real 3D wedges!
        list.push({ normal: new THREE.Vector3(0.15, 0.96, 0.2).normalize(), offset: 0.0 });
        list.push({ normal: new THREE.Vector3(0.95, 0.12, 0.28).normalize(), offset: 0.0 });
        list.push({ normal: new THREE.Vector3(-0.35, 0.14, 0.92).normalize(), offset: 0.0 });
      } else {
        for (let i = 0; i < count; i++) {
          const theta = rng() * Math.PI * 2;
          const phi = Math.acos(2 * rng() - 1);
          const n = new THREE.Vector3(
            Math.sin(phi) * Math.cos(theta),
            Math.cos(phi),
            Math.sin(phi) * Math.sin(theta)
          ).normalize();
          const off = (rng() - 0.5) * 0.72;
          list.push({ normal: n, offset: off });
        }
      }
      return list;
    }

    function setupRound(idx) {
      roundIdx = idx;
      roundTime = 0;
      dropped = false;
      displayedCuts = 0;
      lastSoundCut = -1;

      disposeMesh(intactMesh); intactMesh = null;
      clearPieces();
      disposeMesh(instMesh); instMesh = null;

      modelEntry = S3D.getLoadedModelSync(objId);
      if (!modelEntry) {
        needsRebuild = true;
        return;
      }
      needsRebuild = false;

      const rd = ROUNDS[idx];
      const occ = modelEntry.occ;
      const center = new THREE.Vector3(
        (occ.minX + occ.maxX) * 0.5,
        (occ.minY + occ.maxY) * 0.5,
        (occ.minZ + occ.maxZ) * 0.5
      );

      roundPlanes = generatePlanes(rd);
      for (let i = 0; i < 48; i++) {
        if (i < roundPlanes.length) {
          const pl = roundPlanes[i];
          planeArray[i].set(pl.normal.x, pl.normal.y, pl.normal.z, pl.offset);
        } else {
          planeArray[i].set(0, 1, 0, 99);
        }
      }
      shaderUniforms.uPlaneCount.value = 0;
      shaderUniforms.uCenter.value.copy(center);
      shaderUniforms.uLineW.value = rd.cuts <= 3 ? 0.032 : rd.cuts <= 30 ? 0.022 : 0.015;

      const cutMat = S3D.cloneMaterialWithPlaneCuts(modelEntry.baseMaterial, shaderUniforms);
      intactMesh = new THREE.Mesh(modelEntry.geometry, cutMat);
      intactMesh.position.set(0, floatY, 0);
      intactMesh.castShadow = true;
      intactMesh.receiveShadow = true;
      objectRoot.add(intactMesh);

      // Prepare granular pieces for high-cut rounds (60..25,000)
      voxels = [];
      if (rd.mode === 'grain') {
        const g = rd.grid;
        const dx = occ.sx / g, dy = occ.sy / g, dz = occ.sz / g;
        for (let ix = 0; ix < g; ix++) {
          const x = occ.minX + ((ix + 0.5) / g) * occ.sx;
          for (let iy = 0; iy < g; iy++) {
            const y = occ.minY + ((iy + 0.5) / g) * occ.sy;
            for (let iz = 0; iz < g; iz++) {
              const z = occ.minZ + ((iz + 0.5) / g) * occ.sz;
              if (!occ.insideWorld(x, y, z)) continue;
              voxels.push({
                x, y: y + floatY, z,
                vx: (x + (rng() - 0.5) * 0.6) * 0.85,
                vy: (rng() - 0.35) * 1.4,
                vz: (z + (rng() - 0.5) * 0.6) * 0.85,
                rx: rng() * 6, ry: rng() * 6, rz: rng() * 6,
                vrx: (rng() - 0.5) * 10, vry: (rng() - 0.5) * 10, vrz: (rng() - 0.5) * 10,
                halfY: dy * 0.48,
                col: occ.sampleColorWorld(x, y, z),
              });
            }
          }
        }
        const geo = new THREE.BoxGeometry(dx * 0.92, dy * 0.92, dz * 0.92);
        const mat = new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.04 });
        instMesh = new THREE.InstancedMesh(geo, mat, Math.max(1, voxels.length));
        instMesh.castShadow = true;
        instMesh.receiveShadow = true;
        instMesh.visible = false;
        for (let i = 0; i < voxels.length; i++) {
          tmpColor.setHex(voxels[i].col);
          instMesh.setColorAt(i, tmpColor);
        }
        if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
        scene.add(instMesh);
      }

      knives.forEach((k) => { k.visible = false; });
    }

    function triggerDrop() {
      dropped = true;
      const rd = ROUNDS[roundIdx];
      const occ = modelEntry.occ;
      const center = new THREE.Vector3(
        (occ.minX + occ.maxX) * 0.5,
        (occ.minY + occ.maxY) * 0.5,
        (occ.minZ + occ.maxZ) * 0.5
      );

      if (intactMesh) intactMesh.visible = false;
      knives.forEach((k) => { k.visible = false; });

      if (rd.mode === 'mesh') {
        // REAL 3D TRIANGLE MESH SLICING -> genuine outer skin + real interior cross-section halves & wedges!
        const outerMat = modelEntry.baseMaterial ? modelEntry.baseMaterial.clone() : new THREE.MeshStandardMaterial({ color: 0x8b2252 });
        const interiorMat = new THREE.MeshStandardMaterial({
          map: S3D.getInteriorTexture(objDef.interiorType),
          roughness: 0.36,
          metalness: 0.04,
          side: THREE.DoubleSide,
        });
        const usePlanes = roundPlanes.slice(0, rd.meshPlanes);
        const sliced = S3D.sliceMeshByPlanes(modelEntry.geometry, outerMat, interiorMat, usePlanes, center, 24);
        meshPieces = sliced.map((s) => {
          s.group.position.y += floatY;
          scene.add(s.group);
          const dir = s.centroid.clone().sub(center);
          if (dir.lengthSq() < 0.001) dir.set(rng() - 0.5, 0.3, rng() - 0.5);
          dir.normalize();
          return {
            group: s.group,
            halfH: s.halfH,
            vx: dir.x * (1.2 + rng() * 1.1),
            vy: dir.y * 0.8 + 0.55,
            vz: dir.z * (1.1 + rng() * 1.0),
            vrx: (rng() - 0.5) * 4.5,
            vry: (rng() - 0.5) * 4.5,
            vrz: (rng() - 0.5) * 4.5,
            bounces: 0,
          };
        });
      } else if (instMesh) {
        instMesh.visible = true;
      }
    }

    function emitSparks(count) {
      for (let n = 0; n < count; n++) {
        const sp = sparks[Math.floor(rng() * SPARK_MAX)];
        sp.x = (rng() - 0.5) * 1.4;
        sp.y = floatY + 0.8 + (rng() - 0.5) * 1.3;
        sp.z = (rng() - 0.5) * 1.1;
        sp.vx = (rng() - 0.5) * 5.2;
        sp.vy = (rng() - 0.3) * 4.0;
        sp.vz = (rng() - 0.5) * 4.0;
        sp.life = 0.35 + rng() * 0.25;
      }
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
      const pace = Math.max(0.5, Math.min(1.8, config.pace || 1.0));
      const effDt = dt * pace;
      roundTime += effDt;
      totalTime += dt;

      const tNorm = Math.min(1, roundTime / rd.dur);
      const slashEnd = rd.slashFrac;

      if (tNorm < slashEnd) {
        // ─── PHASE 1: FLOATING MULTI-KNIFE 3D SLASHING (ZERO EARLY DROP!) ───
        const p = tNorm / slashEnd;
        const easeP = rd.cuts > 30 ? Math.pow(p, 1.55) : p;
        const done = Math.min(rd.cuts, Math.max(0, Math.floor(easeP * rd.cuts + 0.08)));
        displayedCuts = done;

        const visSeams = Math.min(roundPlanes.length, Math.max(done > 0 ? 1 : 0, Math.floor(p * roundPlanes.length)));
        shaderUniforms.uPlaneCount.value = visSeams;

        // Animate 1..3 chef knives slashing cleanly through the active 3D plane!
        const activeKnives = rd.cuts === 1 ? 1 : rd.cuts <= 3 ? 1 : 3;
        for (let k = 0; k < knives.length; k++) {
          const kn = knives[k];
          if (k >= activeKnives) { kn.visible = false; continue; }
          kn.visible = true;
          const phase = (p * Math.min(rd.cuts, 18) + k * 0.33) % 1;
          const sweep = (phase - 0.5) * 4.8;
          const plIdx = Math.min(roundPlanes.length - 1, Math.floor(p * roundPlanes.length + k) % roundPlanes.length);
          const pl = roundPlanes[plIdx];
          // Orient blade parallel to the slash plane!
          const angleZ = Math.atan2(pl.normal.x, pl.normal.y);
          kn.rotation.set(0.18, (k - 1) * 0.45, -angleZ);
          kn.position.set(
            Math.cos(angleZ) * sweep,
            floatY + 1.05 - Math.sin(angleZ) * sweep * 0.45 + pl.offset * 0.6,
            0.35 + (k - 1) * 0.35
          );
        }

        if (intactMesh) {
          // Subtle crisp vibration on impact
          intactMesh.position.y = floatY + Math.sin(roundTime * 5) * 0.04;
          intactMesh.rotation.y = Math.sin(roundTime * 1.4) * 0.08;
        }

        const stepMod = rd.cuts <= 10 ? 1 : Math.max(1, Math.floor(rd.cuts / 22));
        if (done > lastSoundCut && (done % stepMod === 0 || done === rd.cuts)) {
          lastSoundCut = done;
          emitSparks(rd.cuts > 30 ? 8 : 5);
          audio.push({
            type: 'marimba',
            pitch: 0.72 + (visSeams / Math.max(1, roundPlanes.length)) * 1.15,
            gain: 0.58,
          });
        }
      } else {
        // ─── PHASE 2: DRAMATIC CRACK + DROP ONTO CUTTING BOARD! ───
        displayedCuts = rd.cuts;
        shaderUniforms.uPlaneCount.value = roundPlanes.length;
        if (!dropped) {
          triggerDrop();
          audio.push({ type: 'boom', pitch: rd.cuts >= 250 ? 0.75 : 1.05, gain: 0.72 });
        }

        const sub = Math.min(effDt, 0.033);
        if (rd.mode === 'mesh') {
          for (const p of meshPieces) {
            p.vy -= 14.2 * sub;
            p.group.position.x += p.vx * sub;
            p.group.position.y += p.vy * sub;
            p.group.position.z += p.vz * sub;
            p.group.rotation.x += p.vrx * sub;
            p.group.rotation.y += p.vry * sub;
            p.group.rotation.z += p.vrz * sub;

            if (p.group.position.y < p.halfH) {
              p.group.position.y = p.halfH;
              if (Math.abs(p.vy) > 1.2) {
                p.vy = -p.vy * 0.28;
                if (p.bounces < 2) {
                  p.bounces++;
                  audio.push({ type: 'chop', pitch: 0.85 + rng() * 0.25, gain: 0.35 });
                }
              } else {
                p.vy = 0;
              }
              p.vx *= 0.76; p.vz *= 0.76;
              p.vrx *= 0.74; p.vry *= 0.74; p.vrz *= 0.74;
            }
            p.group.position.x = Math.max(-2.3, Math.min(2.3, p.group.position.x));
            p.group.position.z = Math.max(-1.25, Math.min(1.25, p.group.position.z));
          }
        } else if (instMesh) {
          for (let i = 0; i < voxels.length; i++) {
            const v = voxels[i];
            v.vy -= 15.0 * sub;
            v.x += v.vx * sub;
            v.y += v.vy * sub;
            v.z += v.vz * sub;

            const rPile = Math.hypot(v.x * 0.72, v.z * 0.95);
            const moundH = Math.max(0, 1.08 * (1 - rPile / 2.25)) * ((i % 15) / 15);
            const floorY = v.halfY + moundH;
            if (v.y < floorY) {
              v.y = floorY;
              v.vy = Math.abs(v.vy) > 0.8 ? -v.vy * 0.16 : 0;
              v.vx *= 0.75; v.vz *= 0.75;
              v.vrx *= 0.72; v.vry *= 0.72; v.vrz *= 0.72;
            }
            v.x = Math.max(-2.45, Math.min(2.45, v.x));
            v.z = Math.max(-1.35, Math.min(1.35, v.z));
            v.rx += v.vrx * sub; v.ry += v.vry * sub; v.rz += v.vrz * sub;

            dummy.position.set(v.x, v.y, v.z);
            dummy.rotation.set(v.rx, v.ry, v.rz);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            instMesh.setMatrixAt(i, dummy.matrix);
          }
          instMesh.instanceMatrix.needsUpdate = true;
        }
      }

      // Update sparks
      for (let i = 0; i < SPARK_MAX; i++) {
        const sp = sparks[i];
        if (sp.life > 0) {
          sp.life -= effDt;
          sp.vy -= 9.5 * effDt;
          sp.x += sp.vx * effDt;
          sp.y += sp.vy * effDt;
          sp.z += sp.vz * effDt;
          const sc = Math.max(0, sp.life * 2.4);
          dummy.position.set(sp.x, sp.y, sp.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(sc, sc, sc);
        } else {
          dummy.scale.set(0, 0, 0);
        }
        dummy.updateMatrix();
        sparkMesh.setMatrixAt(i, dummy.matrix);
      }
      sparkMesh.instanceMatrix.needsUpdate = true;

      if (roundTime >= rd.dur) {
        if (roundIdx + 1 < ROUNDS.length) {
          setupRound(roundIdx + 1);
          audio.push({ type: 'whoosh', pitch: 1.05, gain: 0.4 });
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
      ctx.shadowColor = 'rgba(0,0,0,0.72)';
      ctx.shadowBlur = 18;

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 84px Inter, system-ui, sans-serif';
      ctx.fillText(`${rd.cuts.toLocaleString('tr-TR')} Kesim`, W / 2, 240);

      if (rd.cuts > 10 && !dropped) {
        ctx.fillStyle = '#a7f3d0';
        ctx.font = '800 44px Inter, system-ui, sans-serif';
        ctx.fillText(`${displayedCuts.toLocaleString('tr-TR')} / ${rd.cuts.toLocaleString('tr-TR')}`, W / 2, 326);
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
          label: `${objDef.name.replace(' (CC0 3D)', '')} · ${ROUNDS[roundIdx].cuts.toLocaleString('tr-TR')} kesim`,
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
        clearPieces();
        disposeMesh(instMesh);
        sparkGeo.dispose();
        sparkMat.dispose();
      },
    };
  }

  window.TRD.machines['air-slicer-3d'] = {
    id: 'air-slicer-3d',
    name: '3D Havada Kesim (25.000 Kesim)',
    category: '3d-kesim-studyo',
    badge: '3D CC0',
    isCustom: true,
    uses3DObject: true,
    desc: 'Gerçek CC0 3D modelleri havada bıçaklarla 1 → 25.000 kez keser; 1-10 kesimde gerçek 3D parçalara ayrılıp tahtaya düşer!',
    defaults: { object3d: 'onion', soundPack: 'marimba', questionText: '' },
    createSession,
  };
})();
