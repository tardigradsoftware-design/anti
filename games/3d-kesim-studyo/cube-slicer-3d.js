// Kategori: 3D Kesim Stüdyosu — 3D Küp Doğrama (SKILL.md + reference-analysis.md Tam Uyumlu!)
// 6 Fazlı Sessiz Beklemeli Koreografi · Dürüst Küp Matematiği · 20 Nesne · 6 Tema · 5 Bıçak Stili · Soru Bitiş Kartı
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // Measured round definitions from reference-analysis.md
  const ROUND_LIBRARY = {
    10:   { cuts: 10,   cx: 4,   cy: 3,   cz: 3,   gx: 6,  gy: 4,  gz: 5,  dur: 6.4,  approx: false },
    50:   { cuts: 50,   cx: 17,  cy: 16,  cz: 17,  gx: 12, gy: 8,  gz: 9,  dur: 8.6,  approx: false },
    100:  { cuts: 100,  cx: 34,  cy: 33,  cz: 33,  gx: 17, gy: 10, gz: 11, dur: 9.4,  approx: false },
    250:  { cuts: 250,  cx: 84,  cy: 83,  cz: 83,  gx: 20, gy: 11, gz: 13, dur: 10.2, approx: true },
    500:  { cuts: 500,  cx: 167, cy: 166, cz: 167, gx: 23, gy: 13, gz: 15, dur: 11.0, approx: true },
    1000: { cuts: 1000, cx: 334, cy: 333, cz: 333, gx: 26, gy: 14, gz: 16, dur: 12.2, approx: true },
  };

  const DURATION_PRESETS = {
    '30s': [10, 100, 1000],
    '40s': [10, 50, 250, 1000],
    '60s': [10, 50, 100, 500, 1000],
    '80s': [10, 50, 100, 250, 500, 1000],
  };

  function buildRoundsForDuration(durKey) {
    const keys = DURATION_PRESETS[durKey] || DURATION_PRESETS['40s'];
    const scale = durKey === '80s' ? 1.18 : durKey === '60s' ? 1.05 : durKey === '30s' ? 0.96 : 0.92;
    return keys.map((k) => {
      const base = ROUND_LIBRARY[k];
      return Object.assign({}, base, { dur: +(base.dur * scale).toFixed(2) });
    });
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t) { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); }

  function createSession(config, seed) {
    const S3D = window.TRD.THREE_STUDIO;
    const rng = window.TRD.prng.create(seed);

    let objId = config.object3d || 'avocado';
    let themeId = config.studioTheme || 'rustic-kitchen';
    let patternId = config.studioPattern || 'auto';
    let decorId = config.studioDecor || 'auto';
    let lightMood = config.lightMood || 'studio';
    let cameraAngle = config.cameraAngle || 'auto';
    let knifeStyle = config.knifeStyle || 'chef';
    let materialStyle = config.materialStyle || 'realistic'; // realistic | jelly | glass
    let durKey = config.cutDuration || '40s';
    let objDef = S3D.getObject3D(objId);
    let rounds = buildRoundsForDuration(durKey);

    const DECOR_POOL = ['minimal-herb', 'chef-tools', 'warm-candle', 'neon-accent'];
    const seedDecor = DECOR_POOL[Math.floor(rng() * DECOR_POOL.length)];

    const CAM_PRESETS = [
      { id: 'left',  pos: [-1.35, 5.15, 7.55], look: [0.05, 0.42, 0.08] }, // Left 3/4 Studio
      { id: 'right', pos: [1.35, 5.10, 7.55],  look: [-0.05, 0.42, 0.08] }, // Right 3/4 Studio
      { id: 'high',  pos: [-0.45, 6.20, 6.65], look: [0.0, 0.35, 0.12] },   // High Macro Top-3/4
      { id: 'low',   pos: [0.90, 4.25, 7.90],  look: [0.0, 0.48, 0.05] },   // Low Heroic Close-Up
    ];
    const seedCamOffset = Math.floor(rng() * CAM_PRESETS.length);
    const seedFlipBase = rng() < 0.5 ? 0 : 1;

    function pickCamForRound(idx) {
      if (cameraAngle && cameraAngle !== 'auto') {
        const found = CAM_PRESETS.find((c) => c.id === cameraAngle);
        if (found) return found;
      }
      return CAM_PRESETS[(seedCamOffset + idx) % CAM_PRESETS.length];
    }

    let scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1080 / 1920, 0.1, 60);
    let activeCam = pickCamForRound(0);
    camera.position.set(...activeCam.pos);
    camera.lookAt(...activeCam.look);

    let knife = null;
    let ghosts = [];
    let objectRoot = null;
    let dropletMesh = null;
    const DROP_MAX = 56;
    const droplets = [];
    for (let i = 0; i < DROP_MAX; i++) droplets.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0 });
    let voxelBoxScale = [0.2, 0.2, 0.2];
    let roundFlipX = 0;

    function rebuildStudioScene() {
      scene = new THREE.Scene();
      S3D.buildStudioEnvironment(scene, {
        theme: themeId,
        pattern: patternId,
        decor: decorId === 'auto' ? seedDecor : decorId,
        lightMood,
        boardW: 6.2,
        boardD: 4.1,
        boardSlot: false,
        keyPos: [-4.2, 10.2, 6.2],
      });

      knife = S3D.createChefKnife({ style: knifeStyle });
      scene.add(knife);

      // 6 translucent motion-blur ghost knives (stacks into a shimmering steel sheet at 1,000 cuts!)
      ghosts = [];
      for (let g = 0; g < 6; g++) {
        const gh = S3D.createChefKnife({
          style: knifeStyle,
          ghost: true,
          opacity: 0.22 - g * 0.03,
        });
        gh.visible = false;
        scene.add(gh);
        ghosts.push(gh);
      }

      // Glossy flying juice / crumb micro-droplets on every chop!
      const dGeo = new THREE.SphereGeometry(0.026, 6, 6);
      const dMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.12,
        metalness: 0.0,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.88,
      });
      dropletMesh = new THREE.InstancedMesh(dGeo, dMat, DROP_MAX);
      dropletMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(dropletMesh);

      objectRoot = new THREE.Group();
      scene.add(objectRoot);
    }

    rebuildStudioScene();

    // Dynamic Z clipping plane used strictly during Axis 3 (front -> back)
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
      uFlipX: { value: 0 },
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
    let endCardTime = 0;
    const END_CARD_DUR = 3.2;
    let inEndCard = false;
    let finished = false;
    let lastChopSoundTime = -1;
    let lastPatterTime = -1;
    let lastCapSliceIdx = -1;
    let displayCuts = 0;
    let displayCubes = 0;
    let honestTotalCubes = 36;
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
        capMat = S3D.createStyledCapMaterial(objDef, materialStyle, shaderUniforms);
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
      lastChopSoundTime = -1;
      lastPatterTime = -1;
      lastCapSliceIdx = -1;
      displayCuts = 0;
      displayCubes = 0;
      hideGhosts();
      objectRoot.scale.set(1, 1, 1);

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

      const rd = rounds[idx];
      const occ = modelEntry.occ;
      clipPlane.constant = occ.maxZ + 2.0;

      // Honest cube maths from real 3D mesh occupancy fillRatio (reference-analysis.md Section 2)
      const gridTotal = (rd.cx + 1) * (rd.cy + 1) * (rd.cz + 1);
      const rawHonest = Math.max(8, Math.round(gridTotal * (occ.fillRatio || 0.56)));
      honestTotalCubes = rd.approx ? Math.round(rawHonest / 1000) * 1000 : rawHonest;

      shaderUniforms.uBoxMin.value.set(occ.minX, occ.minY, occ.minZ);
      shaderUniforms.uBoxMax.value.set(occ.maxX, occ.maxY, occ.maxZ);
      shaderUniforms.uCutsX.value = 0;
      shaderUniforms.uCutsY.value = 0;
      shaderUniforms.uCutsZ.value = 0;
      shaderUniforms.uTotalX.value = Math.min(rd.cx, 38);
      shaderUniforms.uTotalY.value = Math.min(rd.cy, 30);
      shaderUniforms.uTotalZ.value = Math.min(rd.cz, 30);
      shaderUniforms.uLineW.value = rd.cuts <= 10 ? 0.0044 : rd.cuts <= 50 ? 0.0030 : rd.cuts <= 250 ? 0.0021 : 0.0014;

      const styledBase = S3D.applyMaterialStyleToBase(modelEntry.baseMaterial, objDef, materialStyle);
      const cutMat = S3D.cloneMaterialWithGridCuts(styledBase, shaderUniforms);
      cutMat.clippingPlanes = [clipPlane];
      cutMat.clipShadows = true;
      cutMat.side = THREE.DoubleSide;

      intactMesh = new THREE.Mesh(modelEntry.geometry, cutMat);
      intactMesh.castShadow = true;
      intactMesh.receiveShadow = true;
      objectRoot.add(intactMesh);

      // Exact model-matched volumetric diced cubes from 64x64 rasterized occupancy!
      voxels = [];
      const dx = occ.sx / rd.gx;
      const dy = occ.sy / rd.gy;
      const dz = occ.sz / rd.gz;
      const pieceHalfY = dy * 0.48;
      voxelBoxScale = [dx * 0.94, dy * 0.94, dz * 0.94];

      for (let ix = 0; ix < rd.gx; ix++) {
        const x = occ.minX + ((ix + 0.5) / rd.gx) * occ.sx;
        for (let iy = 0; iy < rd.gy; iy++) {
          const y = occ.minY + ((iy + 0.5) / rd.gy) * occ.sy;
          for (let iz = 0; iz < rd.gz; iz++) {
            const z = occ.minZ + ((iz + 0.5) / rd.gz) * occ.sz;
            if (!occ.insideWorld(x, y, z)) continue;
            const nx = ((x - occ.minX) / occ.sx) * 2 - 1;
            const ny = ((y - occ.minY) / occ.sy) * 2 - 1;
            const nz = ((z - occ.minZ) / occ.sz) * 2 - 1;
            const col = occ.sampleFleshWorld(x, y, z);
            voxels.push({
              x, y, z,
              z0: z,
              nx, ny, nz,
              vx: 0, vy: 0, vz: 0,
              rx: 0, ry: 0, rz: 0,
              vrx: (rng() - 0.5) * 9,
              vry: (rng() - 0.5) * 9,
              vrz: (rng() - 0.5) * 9,
              halfY: pieceHalfY,
              released: false,
              landed: false,
              wobbleT: 0,
              col,
            });
          }
        }
      }

      // Unit box scaled per-instance so volumetric GLSL shader receives exact [-0.5..0.5] local coordinates!
      const boxGeo = new THREE.BoxGeometry(1, 1, 1);
      const count = Math.max(1, voxels.length);
      const origUvw = new Float32Array(count * 3);
      const origHalf = new Float32Array(count * 3);
      const hx = 1.0 / rd.gx, hy = 1.0 / rd.gy, hz = 1.0 / rd.gz;
      for (let i = 0; i < voxels.length; i++) {
        origUvw[i * 3] = voxels[i].nx;
        origUvw[i * 3 + 1] = voxels[i].ny;
        origUvw[i * 3 + 2] = voxels[i].nz;
        origHalf[i * 3] = hx;
        origHalf[i * 3 + 1] = hy;
        origHalf[i * 3 + 2] = hz;
      }
      boxGeo.setAttribute('aOrigUvw', new THREE.InstancedBufferAttribute(origUvw, 3));
      boxGeo.setAttribute('aOrigHalf', new THREE.InstancedBufferAttribute(origHalf, 3));

      const boxMat = S3D.createVolumetricCubeMaterial(objDef, materialStyle);
      instMesh = new THREE.InstancedMesh(boxGeo, boxMat, count);
      instMesh.castShadow = true;
      instMesh.receiveShadow = true;
      instMesh.visible = true;

      for (let i = 0; i < voxels.length; i++) {
        dummy.position.set(voxels[i].x, voxels[i].y, voxels[i].z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        instMesh.setMatrixAt(i, dummy.matrix);
        if (materialStyle === 'realistic') {
          tmpColor.setHex(voxels[i].col);
          instMesh.setColorAt(i, tmpColor);
        }
      }
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      scene.add(instMesh);

      // Per-round YouTube anti-repetition variety: alternate camera angle & cut direction (Right->Left vs Left->Right)!
      activeCam = pickCamForRound(idx);
      camera.position.set(...activeCam.pos);
      camera.lookAt(...activeCam.look);

      roundFlipX = (seedFlipBase + idx) % 2;
      shaderUniforms.uFlipX.value = roundFlipX;

      if (dropletMesh && dropletMesh.material) {
        const juiceHex = occ.sampleFleshWorld(0, occ.minY + occ.sy * 0.5, 0);
        dropletMesh.material.color.setHex(juiceHex);
      }

      // Frame 0 instant hook: knife already mid-chop above the FIRST exact X cut plane!
      const firstX = roundFlipX > 0.5
        ? occ.minX + (1 / (shaderUniforms.uTotalX.value + 1)) * occ.sx
        : occ.maxX - (1 / (shaderUniforms.uTotalX.value + 1)) * occ.sx;
      knife.visible = true;
      knife.rotation.set(0, -Math.PI / 2, 0);
      knife.position.set(firstX, occ.maxY * 0.72, -0.35);
    }

    setupRound(0);

    function emitDroplets(x, y, z, count) {
      for (let n = 0; n < count; n++) {
        const d = droplets[Math.floor(rng() * DROP_MAX)];
        d.x = x + (rng() - 0.5) * 0.25;
        d.y = Math.max(0.08, y + (rng() - 0.5) * 0.25);
        d.z = z + (rng() - 0.5) * 0.25;
        d.vx = (rng() - 0.5) * 3.4;
        d.vy = 1.4 + rng() * 2.6;
        d.vz = (rng() - 0.35) * 3.0;
        d.life = 0.28 + rng() * 0.26;
      }
    }

    function maybePushChop(audio, minGap, pitchBoost, boardHit = true) {
      // Reference rule: slow phases hit every cut; fast phases cap at ~26 hits/sec + stereo knife pan!
      if (roundTime - lastChopSoundTime >= minGap) {
        lastChopSoundTime = roundTime;
        const pan = Math.max(-0.65, Math.min(0.65, (knife ? knife.position.x : 0) / 1.8));
        audio.push({
          type: 'chop',
          boardHit,
          material: materialStyle === 'jelly' ? 'jelly' : (objDef.material || 'crisp'),
          pan,
          pitchBoost: pitchBoost || 0,
          intensity: 0.76,
          variant: rng(),
        });
        if (knife && modelEntry) {
          emitDroplets(knife.position.x, Math.min(modelEntry.occ.maxY * 0.7, 0.75), Math.max(-0.8, Math.min(0.8, knife.position.z)), 4);
        }
      }
    }

    function step(dt) {
      if (finished) return [];
      if (needsRebuild) {
        setupRound(roundIdx);
        if (needsRebuild) return [];
      }

      if (inEndCard) {
        endCardTime += dt;
        totalTime += dt;
        if (endCardTime >= END_CARD_DUR) finished = true;
        return [];
      }

      const audio = [];
      const rd = rounds[roundIdx];
      const occ = modelEntry.occ;
      const pace = Math.max(0.5, Math.min(1.8, config.pace || 1.0));
      const effDt = dt * pace;
      roundTime += effDt;
      totalTime += dt;

      // Subtle organic camera breathing drift per round (unique visual flow per video!)
      const drift = Math.sin(roundTime * 0.45 + roundIdx * 1.7) * 0.16;
      camera.position.set(activeCam.pos[0] + drift, activeCam.pos[1] + Math.cos(roundTime * 0.35) * 0.08, activeCam.pos[2]);
      camera.lookAt(...activeCam.look);

      // Exact measured 6-phase split from reference-analysis.md:
      // axis1: 0.00..0.26 | hold1: 0.26..0.32 | axis2: 0.32..0.56 | hold2: 0.56..0.62 | axis3: 0.62..0.92 | tail: 0.92..1.00
      const tNorm = Math.min(1, roundTime / rd.dur);
      const tA1 = 0.26, tH1 = 0.32, tA2 = 0.56, tH2 = 0.62, tA3 = 0.92;
      const useGhosts = rd.cuts >= 50;
      const isPowderRound = rd.cuts >= 500;
      const soundMinGap = rd.cuts <= 10 ? 0.14 : rd.cuts <= 50 ? 0.065 : 0.038; // <= ~26 hits/sec

      if (tNorm < tA1) {
        // ─── PHASE 1: AXIS 1 — VERTICAL CHOPS (ALTERNATING RIGHT->LEFT / LEFT->RIGHT, EXACT xCut!) ───
        const p = tNorm / tA1;
        const visTotalX = shaderUniforms.uTotalX.value;
        const u = p * visTotalX;
        const curIdx = Math.min(visTotalX, Math.floor(u) + 1);
        const frac = u - Math.floor(u);
        const xCut = roundFlipX > 0.5
          ? occ.minX + (curIdx / (visTotalX + 1)) * occ.sx
          : occ.maxX - (curIdx / (visTotalX + 1)) * occ.sx;

        const liftH = Math.min(1.82, rd.cuts <= 10 ? occ.maxY + 0.36 : rd.cuts <= 50 ? occ.maxY + 0.24 : occ.maxY + 0.14);
        const downPhase = frac < 0.45
          ? 1 - Math.sin((frac / 0.45) * (Math.PI / 2))
          : Math.sin(((frac - 0.45) / 0.55) * (Math.PI / 2));
        const bladeY = 0.015 + downPhase * liftH;

        const completedVis = Math.max(0, curIdx - (frac >= 0.38 ? 0 : 1));
        const prevCuts = displayCuts;
        shaderUniforms.uCutsX.value = completedVis;
        displayCuts = Math.min(rd.cx, Math.round((completedVis / visTotalX) * rd.cx));
        displayCubes = 0;

        knife.visible = true;
        knife.rotation.set(0, -Math.PI / 2, 0);
        knife.position.set(xCut, bladeY, -0.35);

        if (useGhosts) {
          const stepX = occ.sx / (visTotalX + 1);
          const dirSign = roundFlipX > 0.5 ? -1 : 1;
          const gCount = rd.cuts >= 1000 ? 6 : rd.cuts >= 250 ? 5 : 4;
          for (let g = 0; g < ghosts.length; g++) {
            const gx = xCut + dirSign * (g + 1) * stepX * (rd.cuts >= 500 ? 1.15 : 1.0);
            if (g < gCount && gx >= occ.minX - 0.15 && gx <= occ.maxX + 0.15) {
              ghosts[g].visible = true;
              ghosts[g].rotation.set(0, -Math.PI / 2, 0);
              ghosts[g].position.set(gx, 0.03 + (g % 2) * (rd.cuts >= 500 ? 0.12 : 0.26), -0.35);
            } else {
              ghosts[g].visible = false;
            }
          }
        } else {
          hideGhosts();
        }

        if (displayCuts > prevCuts) maybePushChop(audio, soundMinGap, p * 0.2);
      } else if (tNorm < tH1) {
        // ─── SILENT HOLD 1: TRUE DIGITAL SILENCE + SMOOTH KNIFE SWING TO FLAT HORIZONTAL ───
        const hp = smoothstep((tNorm - tA1) / (tH1 - tA1));
        shaderUniforms.uCutsX.value = shaderUniforms.uTotalX.value;
        displayCuts = rd.cx;
        hideGhosts();
        const firstY = occ.maxY - (1 / (shaderUniforms.uTotalY.value + 1)) * occ.sy;
        const endX = roundFlipX > 0.5 ? occ.maxX : occ.minX;
        knife.visible = true;
        knife.rotation.set(lerp(0, -Math.PI / 2, hp), lerp(-Math.PI / 2, 0, hp), 0);
        knife.position.set(lerp(endX, 0.35, hp), lerp(occ.maxY + 0.45, Math.max(0.06, firstY), hp), lerp(-0.35, occ.maxZ + 0.58, hp));
      } else if (tNorm < tA2) {
        // ─── PHASE 2: AXIS 2 — FLAT HORIZONTAL SLICES TOP → BOTTOM (ALTERNATING SAWING!) ───
        const p = (tNorm - tH1) / (tA2 - tH1);
        const visTotalY = shaderUniforms.uTotalY.value;
        const u = p * visTotalY;
        const curIdx = Math.min(visTotalY, Math.floor(u) + 1);
        const frac = u - Math.floor(u);
        const yCut = occ.maxY - (curIdx / (visTotalY + 1)) * occ.sy;

        // Alternating front->back / back->front sweep with subtle horizontal sawing
        const dir = (curIdx % 2 === 1) ? 1 : -1;
        const sweep = Math.sin(frac * Math.PI);
        const bladeZ = occ.maxZ + 0.56 - sweep * (occ.sz + 0.66);
        const sawX = 0.35 + Math.sin(frac * Math.PI * 3) * 0.14 * dir;

        shaderUniforms.uCutsX.value = shaderUniforms.uTotalX.value;
        const completedVis = Math.max(0, curIdx - (frac >= 0.38 ? 0 : 1));
        const prevCuts = displayCuts;
        shaderUniforms.uCutsY.value = completedVis;
        displayCuts = rd.cx + Math.min(rd.cy, Math.round((completedVis / visTotalY) * rd.cy));
        displayCubes = 0;

        knife.visible = true;
        knife.rotation.set(-Math.PI / 2, 0, 0);
        knife.position.set(sawX, Math.max(0.03, yCut), bladeZ);

        if (useGhosts) {
          const stepY = occ.sy / (visTotalY + 1);
          const gCount = rd.cuts >= 1000 ? 6 : 4;
          for (let g = 0; g < ghosts.length; g++) {
            const gy = yCut + (g + 1) * stepY * 1.25;
            if (g < gCount && gy <= occ.maxY) {
              ghosts[g].visible = true;
              ghosts[g].rotation.set(-Math.PI / 2, 0, 0);
              ghosts[g].position.set(0.35, gy, occ.minZ + 0.25 + g * 0.22);
            } else {
              ghosts[g].visible = false;
            }
          }
        } else {
          hideGhosts();
        }

        if (displayCuts > prevCuts) maybePushChop(audio, soundMinGap, 0.25 + p * 0.2, false);
      } else if (tNorm < tH2) {
        // ─── SILENT HOLD 2: TRUE DIGITAL SILENCE + KNIFE SWING TO FRONT VERTICAL ───
        const hp = smoothstep((tNorm - tA2) / (tH2 - tA2));
        shaderUniforms.uCutsX.value = shaderUniforms.uTotalX.value;
        shaderUniforms.uCutsY.value = shaderUniforms.uTotalY.value;
        displayCuts = rd.cx + rd.cy;
        hideGhosts();
        const firstZ = occ.maxZ - (1 / (shaderUniforms.uTotalZ.value + 1)) * occ.sz;
        knife.visible = true;
        knife.rotation.set(lerp(-Math.PI / 2, 0, hp), 0, 0);
        knife.position.set(0.38, lerp(0.12, occ.maxY + 0.55, hp), lerp(occ.maxZ + 0.55, firstZ, hp));
      } else if (tNorm < tA3) {
        // ─── PHASE 3: AXIS 3 — VERTICAL CHOPS FRONT → BACK + SLAB CRUMBLE + HONEST CUBES! ───
        const p = (tNorm - tH2) / (tA3 - tH2);
        const visTotalZ = shaderUniforms.uTotalZ.value;
        const u = p * visTotalZ;
        const curIdx = Math.min(visTotalZ, Math.floor(u) + 1);
        const frac = u - Math.floor(u);
        const zCut = occ.maxZ - (curIdx / (visTotalZ + 1)) * occ.sz;

        const liftH = Math.min(1.82, rd.cuts <= 10 ? occ.maxY + 0.24 : rd.cuts <= 50 ? occ.maxY + 0.18 : occ.maxY + 0.12);
        const downPhase = frac < 0.45
          ? 1 - Math.sin((frac / 0.45) * (Math.PI / 2))
          : Math.sin(((frac - 0.45) / 0.55) * (Math.PI / 2));
        const bladeY = 0.015 + downPhase * liftH;

        shaderUniforms.uCutsX.value = shaderUniforms.uTotalX.value;
        shaderUniforms.uCutsY.value = shaderUniforms.uTotalY.value;
        const completedVis = Math.max(0, curIdx - (frac >= 0.38 ? 0 : 1));
        const prevCuts = displayCuts;
        shaderUniforms.uCutsZ.value = completedVis;

        displayCuts = rd.cx + rd.cy + Math.min(rd.cz, Math.round((completedVis / visTotalZ) * rd.cz));
        const rawCubesNow = Math.round((completedVis / visTotalZ) * honestTotalCubes);
        displayCubes = rd.approx ? Math.round(rawCubesNow / 1000) * 1000 : rawCubesNow;

        knife.visible = true;
        knife.rotation.set(0, 0, 0);
        knife.position.set(0.38, bladeY, zCut);

        if (useGhosts) {
          const stepZ = occ.sz / (visTotalZ + 1);
          const gCount = rd.cuts >= 1000 ? 6 : 4;
          for (let g = 0; g < ghosts.length; g++) {
            const gz = zCut + (g + 1) * stepZ * 1.25;
            if (g < gCount && gz <= occ.maxZ + 0.1) {
              ghosts[g].visible = true;
              ghosts[g].rotation.set(0, 0, 0);
              ghosts[g].position.set(0.38, 0.06 + g * 0.18, gz);
            } else {
              ghosts[g].visible = false;
            }
          }
        } else {
          hideGhosts();
        }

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

        let newlyReleased = 0;
        for (let i = 0; i < voxels.length; i++) {
          const v = voxels[i];
          if (!v.released && v.z0 >= zClip) {
            v.released = true;
            newlyReleased++;
            const spread = isPowderRound ? 0.62 : 0.92;
            v.vx = v.x * (0.34 + rng() * 0.42) + (rng() - 0.5) * spread;
            v.vy = 0.18 + rng() * 0.72;
            v.vz = (isPowderRound ? 0.65 : 0.90) + rng() * 1.22;
          }
        }

        if (displayCuts > prevCuts) maybePushChop(audio, soundMinGap, 0.45 + p * 0.35);
        if (newlyReleased > 0 && roundTime - lastPatterTime >= 0.055) {
          lastPatterTime = roundTime;
          audio.push({ type: 'patter', intensity: 0.55, variant: rng() });
        }
      } else {
        // ─── TAIL HOLD ON FINISHED MOUND (KNIFE EXITS FRAME, SILENCE!) ───
        displayCuts = rd.cuts;
        displayCubes = honestTotalCubes;
        hideGhosts();
        if (intactMesh) intactMesh.visible = false;
        if (capMesh) capMesh.visible = false;
        knife.position.y += (occ.sy + 2.6 - knife.position.y) * Math.min(1, effDt * 7);
        knife.position.z += (-occ.sz * 1.4 - knife.position.z) * Math.min(1, effDt * 7);
        for (let i = 0; i < voxels.length; i++) {
          if (!voxels[i].released) {
            voxels[i].released = true;
            voxels[i].vz = 0.5 + rng() * 0.85;
            voxels[i].vx = (rng() - 0.5) * 0.85;
          }
        }
      }

      // Soft Jelly Squash & Jiggle deformation on the intact fruit when knife presses down!
      if (materialStyle === 'jelly' && intactMesh && intactMesh.visible) {
        const press = Math.max(0, 1 - knife.position.y / Math.max(0.2, occ.maxY));
        const squish = press * 0.14 + Math.sin(roundTime * 22) * press * 0.03;
        objectRoot.scale.set(1 + squish * 0.55, Math.max(0.78, 1 - squish), 1 + squish * 0.55);
      } else {
        objectRoot.scale.set(1, 1, 1);
      }

      // Step falling volumetric diced cubes / fine powder physics + natural conical mound!
      if (instMesh) {
        const sub = Math.min(effDt, 0.033);
        const isFine = rd.cuts >= 100;
        const isJelly = materialStyle === 'jelly';
        const [bsx, bsy, bsz] = voxelBoxScale;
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
          const moundMax = isPowderRound ? 1.15 : isFine ? 0.82 : 0.36;
          const moundH = Math.max(0, moundMax * (1 - rPile / 2.25)) * ((i % 17) / 17);
          const floorY = v.halfY + moundH;

          if (v.y < floorY) {
            v.y = floorY;
            if (!v.landed) { v.landed = true; v.wobbleT = 0.001; }
            const restitution = isJelly ? 0.36 : isPowderRound ? 0.12 : 0.22;
            v.vy = Math.abs(v.vy) > 0.75 ? -v.vy * restitution : 0;
            v.vx *= 0.78; v.vz *= 0.78;
            v.vrx *= 0.74; v.vry *= 0.74; v.vrz *= 0.74;
          }
          if (v.wobbleT > 0) v.wobbleT += sub;
          if (v.x < -2.65) { v.x = -2.65; v.vx = Math.abs(v.vx) * 0.3; }
          if (v.x > 2.65) { v.x = 2.65; v.vx = -Math.abs(v.vx) * 0.3; }
          if (v.z < -1.7) { v.z = -1.7; v.vz = Math.abs(v.vz) * 0.3; }
          if (v.z > 1.8) { v.z = 1.8; v.vz = -Math.abs(v.vz) * 0.3; }

          v.rx += v.vrx * sub;
          v.ry += v.vry * sub;
          v.rz += v.vrz * sub;

          dummy.position.set(v.x, v.y, v.z);
          dummy.rotation.set(v.rx, v.ry, v.rz);
          if (isJelly && v.wobbleT > 0 && v.wobbleT < 1.2) {
            const j = Math.sin(v.wobbleT * 24) * Math.exp(-v.wobbleT * 4.2) * 0.18;
            dummy.scale.set(bsx * (1 + j), bsy * (1 - j), bsz * (1 + j));
          } else {
            dummy.scale.set(bsx, bsy, bsz);
          }
          dummy.updateMatrix();
          instMesh.setMatrixAt(i, dummy.matrix);
        }
        instMesh.instanceMatrix.needsUpdate = true;
      }

      // Step glossy flying juice/crumb micro-droplets
      if (dropletMesh) {
        const sub = Math.min(effDt, 0.033);
        for (let i = 0; i < DROP_MAX; i++) {
          const d = droplets[i];
          if (d.life > 0) {
            d.life -= sub;
            d.vy -= 11.5 * sub;
            d.x += d.vx * sub;
            d.y += d.vy * sub;
            d.z += d.vz * sub;
            if (d.y < 0.015) { d.y = 0.015; d.vy = 0; d.vx *= 0.6; d.vz *= 0.6; }
            const sc = Math.max(0, Math.min(1, d.life * 3.2));
            dummy.position.set(d.x, d.y, d.z);
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(sc, sc, sc);
          } else {
            dummy.scale.set(0, 0, 0);
          }
          dummy.updateMatrix();
          dropletMesh.setMatrixAt(i, dummy.matrix);
        }
        dropletMesh.instanceMatrix.needsUpdate = true;
      }

      // Hard cut directly to next round (zero filler, true silence on cut!)
      if (roundTime >= rd.dur) {
        if (roundIdx + 1 < rounds.length) {
          setupRound(roundIdx + 1);
        } else {
          inEndCard = true;
          endCardTime = 0;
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

      ctx.save();
      // Bottom dark gradient fade (lower 27% of frame — reference-analysis.md Section 3)
      const bGrad = ctx.createLinearGradient(0, H * 0.73, 0, H);
      bGrad.addColorStop(0, 'rgba(0,0,0,0)');
      bGrad.addColorStop(0.55, 'rgba(0,0,0,0.45)');
      bGrad.addColorStop(1, 'rgba(0,0,0,0.78)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(0, H * 0.73, W, H * 0.27);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      if (inEndCard) {
        // Clean Question End Card (SKILL.md Section 7 — drives comments!)
        ctx.fillStyle = 'rgba(10, 12, 16, 0.76)';
        ctx.fillRect(0, 0, W, H);

        ctx.shadowColor = 'rgba(0,0,0,0.7)';
        ctx.shadowBlur = 20;
        ctx.fillStyle = '#F7F1E8';
        ctx.font = '900 74px Inter, system-ui, sans-serif';
        ctx.fillText('HANGİ TUR', W / 2, H * 0.36);
        ctx.fillText('EN TATMİN EDİCİYDİ?', W / 2, H * 0.425);

        // Round number chips
        const chipW = 190, chipH = 82, gap = 22;
        const row = rounds.map((r) => r.cuts.toLocaleString('tr-TR'));
        const cols = Math.min(3, row.length);
        const startY = H * 0.53;
        ctx.shadowBlur = 0;
        for (let i = 0; i < row.length; i++) {
          const rIdx = Math.floor(i / cols);
          const cIdx = i % cols;
          const itemsInRow = Math.min(cols, row.length - rIdx * cols);
          const totalW = itemsInRow * chipW + (itemsInRow - 1) * gap;
          const cx = W / 2 - totalW / 2 + cIdx * (chipW + gap) + chipW / 2;
          const cy = startY + rIdx * (chipH + 24);
          ctx.fillStyle = 'rgba(233, 168, 62, 0.16)';
          ctx.strokeStyle = '#E9A83E';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(cx - chipW / 2, cy - chipH / 2, chipW, chipH, 20);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#F7F1E8';
          ctx.font = '900 40px Inter, system-ui, sans-serif';
          ctx.fillText(row[i], cx, cy + 2);
        }

        ctx.fillStyle = '#E9A83E';
        ctx.font = '800 38px Inter, system-ui, sans-serif';
        ctx.fillText('YORUMA YAZ! 👇', W / 2, H * 0.74);
      } else {
        const rd = rounds[roundIdx];
        ctx.shadowColor = 'rgba(0,0,0,0.68)';
        ctx.shadowBlur = 18;

        // Top CUTS counter (exact measured layout: #F7F1E8 + #E9A83E)
        ctx.fillStyle = '#F7F1E8';
        ctx.font = '900 154px Inter, system-ui, sans-serif';
        ctx.fillText(displayCuts.toLocaleString('tr-TR'), W / 2, 250);

        ctx.fillStyle = '#E9A83E';
        ctx.font = '800 44px Inter, system-ui, sans-serif';
        ctx.fillText('KESİM', W / 2, 372);

        // Bottom CUBES counter
        const cubeStr = (rd.approx && displayCubes > 0 ? '≈ ' : '') + displayCubes.toLocaleString('tr-TR');
        ctx.fillStyle = '#F7F1E8';
        ctx.font = '900 84px Inter, system-ui, sans-serif';
        ctx.fillText(cubeStr, W / 2, 1690);

        ctx.fillStyle = '#E9A83E';
        ctx.font = '800 36px Inter, system-ui, sans-serif';
        ctx.fillText('KÜP', W / 2, 1776);

        if (!modelEntry) {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '600 28px Inter, system-ui, sans-serif';
          ctx.fillText('3D Model Yükleniyor...', W / 2, H / 2);
        }
      }

      if (cfg && cfg.channelName) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(255,255,255,0.44)';
        ctx.font = '700 24px Inter, system-ui, sans-serif';
        ctx.fillText(cfg.channelName, W / 2, H - 52);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished() { return finished; },
      getStats() {
        const totalDur = rounds.reduce((a, r) => a + r.dur, 0) + END_CARD_DUR;
        return {
          time: totalTime,
          label: inEndCard
            ? 'Bitiş Kartı'
            : `${objDef.name.replace(/ \(.*\)/, '')} · ${displayCuts.toLocaleString('tr-TR')} kesim`,
          progress: Math.min(1, totalTime / totalDur),
        };
      },
      updateConfig(newCfg) {
        let envChanged = false;
        let roundChanged = false;
        if (newCfg.studioTheme && newCfg.studioTheme !== themeId) { themeId = newCfg.studioTheme; envChanged = true; }
        if (newCfg.studioPattern && newCfg.studioPattern !== patternId) { patternId = newCfg.studioPattern; envChanged = true; }
        if (newCfg.studioDecor && newCfg.studioDecor !== decorId) { decorId = newCfg.studioDecor; envChanged = true; }
        if (newCfg.lightMood && newCfg.lightMood !== lightMood) { lightMood = newCfg.lightMood; envChanged = true; }
        if (newCfg.cameraAngle && newCfg.cameraAngle !== cameraAngle) {
          cameraAngle = newCfg.cameraAngle;
          activeCam = pickCamForRound(roundIdx);
          camera.position.set(...activeCam.pos);
          camera.lookAt(...activeCam.look);
        }
        if (newCfg.knifeStyle && newCfg.knifeStyle !== knifeStyle) { knifeStyle = newCfg.knifeStyle; envChanged = true; }
        if (newCfg.materialStyle && newCfg.materialStyle !== materialStyle) { materialStyle = newCfg.materialStyle; roundChanged = true; }
        if (newCfg.cutDuration && newCfg.cutDuration !== durKey) {
          durKey = newCfg.cutDuration;
          rounds = buildRoundsForDuration(durKey);
          roundChanged = true;
        }
        if (newCfg.object3d && newCfg.object3d !== objId) {
          objId = newCfg.object3d;
          objDef = S3D.getObject3D(objId);
          roundChanged = true;
        }
        if (envChanged) {
          rebuildStudioScene();
          roundChanged = true;
        }
        if (roundChanged) {
          inEndCard = false;
          finished = false;
          totalTime = 0;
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
    name: '3D Küp Doğrama (10 → 1.000 Kesim)',
    category: '3d-kesim-studyo',
    badge: '3D PRO',
    isCustom: true,
    uses3DObject: true,
    usesStudioOptions: true,
    desc: '20 ortak 3D model, 10 stüdyo teması, duvar desenleri, dekorlar, 4 ışık modu, 4 kamera açısı ve 5 bıçak stili.',
    defaults: { object3d: 'avocado', studioTheme: 'rustic-kitchen', studioPattern: 'auto', studioDecor: 'auto', lightMood: 'studio', cameraAngle: 'auto', knifeStyle: 'chef', materialStyle: 'realistic', cutDuration: '40s', soundPack: 'chop', questionText: '' },
    createSession,
  };
})();
