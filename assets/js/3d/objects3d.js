// Shared Photorealistic Three.js 3D Studio + 12 Volumetric PBR Objects (Food + Everyday Objects)
// Shared across 3D Küp Doğrama, 3D Havada Kesim, 3D 8 Bardak 1 Zar & future 3D games!
(function () {
  // Singleton shared WebGLRenderer to avoid exhausting mobile WebGL contexts
  let sharedGL = null;
  function getSharedRenderer() {
    if (!sharedGL) {
      const c = document.createElement('canvas');
      c.width = 1080;
      c.height = 1920;
      const r = new THREE.WebGLRenderer({
        canvas: c,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
      r.setSize(1080, 1920, false);
      r.setPixelRatio(1);
      r.shadowMap.enabled = true;
      r.shadowMap.type = THREE.PCFSoftShadowMap;
      if (THREE.ACESFilmicToneMapping) {
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.12;
      }
      if (THREE.sRGBEncoding) r.outputEncoding = THREE.sRGBEncoding;
      sharedGL = { renderer: r, canvas: c };
    }
    return sharedGL;
  }

  // Procedural high-res CanvasTexture helpers (zero external image failures!)
  const texCache = new Map();
  function makeCanvasTex(key, w, h, drawFn) {
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    texCache.set(key, tex);
    return tex;
  }

  function makeBumpTex(key, w, h, drawFn) {
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    texCache.set(key, tex);
    return tex;
  }

  function getWoodTexture() {
    return makeCanvasTex('wood_oak', 512, 512, (g, w, h) => {
      g.fillStyle = '#d9b382';
      g.fillRect(0, 0, w, h);
      // Warm horizontal oak planks & organic wood grain fibers
      const planks = 6;
      const ph = h / planks;
      for (let p = 0; p < planks; p++) {
        const shade = (p % 2 === 0 ? 8 : -7) + ((p * 17) % 9 - 4);
        g.fillStyle = `rgb(${217 + shade}, ${178 + shade}, ${126 + shade})`;
        g.fillRect(0, p * ph, w, ph);
        g.fillStyle = 'rgba(110, 74, 38, 0.22)';
        g.fillRect(0, p * ph, w, 2);
      }
      for (let i = 0; i < 240; i++) {
        const y = (i / 240) * h;
        g.strokeStyle = i % 3 === 0 ? 'rgba(135, 92, 46, 0.14)' : 'rgba(255, 232, 198, 0.10)';
        g.lineWidth = 1 + (i % 3);
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) {
          g.lineTo(x, y + Math.sin(x * 0.02 + i * 0.6) * 2.4);
        }
        g.stroke();
      }
    });
  }

  function getTileWallTexture() {
    return makeCanvasTex('subway_tile', 512, 512, (g, w, h) => {
      g.fillStyle = '#1b1f24';
      g.fillRect(0, 0, w, h);
      const rows = 8, cols = 4;
      const tw = w / cols, th = h / rows;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (tw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * tw + off;
          const y = r * th;
          const v = 30 + ((r * 7 + c * 13) & 7);
          g.fillStyle = `rgb(${v}, ${v + 4}, ${v + 5})`;
          g.fillRect(x + 3, y + 3, tw - 6, th - 6);
          g.fillStyle = 'rgba(255,255,255,0.03)';
          g.fillRect(x + 3, y + 3, tw - 6, 4);
        }
      }
    });
  }

  // Reusable Studio Environment (Oak Cutting Board + Matte Counter + Subway Tile Wall + 3-Point PBR Lights)
  function buildStudioEnvironment(scene, opts = {}) {
    scene.background = new THREE.Color(opts.bgColor || 0x16191e);
    scene.fog = new THREE.Fog(opts.bgColor || 0x16191e, 14, 34);

    // 3-Point Studio PBR Lighting
    const hemi = new THREE.HemisphereLight(0xfff4e6, 0x262b38, 0.72);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff8ef, 1.45);
    key.position.set(4.5, 9.5, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 26;
    const d = 5.2;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x9bc4ff, 0.65);
    rim.position.set(-6, 5, -5);
    scene.add(rim);

    const fill = new THREE.PointLight(0xffd7a8, 0.45, 18);
    fill.position.set(-3, 3.5, 4);
    scene.add(fill);

    // Matte slate countertop
    const counter = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 30),
      new THREE.MeshStandardMaterial({ color: 0x24272d, roughness: 0.85, metalness: 0.08 })
    );
    counter.rotation.x = -Math.PI / 2;
    counter.position.y = -0.22;
    counter.receiveShadow = true;
    scene.add(counter);

    // Back dark tiled studio wall
    if (opts.withWall !== false) {
      const wall = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 18),
        new THREE.MeshStandardMaterial({ map: getTileWallTexture(), roughness: 0.72, metalness: 0.08 })
      );
      wall.position.set(0, 6.2, -5.8);
      scene.add(wall);
    }

    // Photorealistic Warm Oak Cutting Board (surface sits cleanly at Y = 0!)
    const boardGroup = new THREE.Group();
    const woodTex = getWoodTexture();
    const boardMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.52,
      metalness: 0.04,
    });
    const boardW = opts.boardW || 6.4;
    const boardD = opts.boardD || 4.2;
    const boardH = 0.22;
    const board = new THREE.Mesh(new THREE.BoxGeometry(boardW, boardH, boardD), boardMat);
    board.position.y = -boardH * 0.5;
    board.receiveShadow = true;
    board.castShadow = true;
    boardGroup.add(board);

    // Handle cutout visual accent on right end of cutting board
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, boardH + 0.01, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.9 })
    );
    slot.position.set(boardW * 0.5 - 0.36, -boardH * 0.5, 0);
    boardGroup.add(slot);
    scene.add(boardGroup);

    return { boardGroup, key };
  }

  // Photorealistic 3D Steel Chef Knife (blade edge centered at y = 0 along X axis)
  function createChefKnife() {
    const g = new THREE.Group();

    // Brushed stainless steel blade shape
    const shape = new THREE.Shape();
    shape.moveTo(-2.6, 0);
    shape.lineTo(1.85, 0);
    shape.quadraticCurveTo(2.45, 0.06, 2.75, 0.42);
    shape.lineTo(2.75, 0.52);
    shape.lineTo(-2.6, 0.62);
    shape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.0175);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xe6edf5,
      metalness: 0.92,
      roughness: 0.18,
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = true;
    g.add(blade);

    // Honed razor highlight strip along cutting edge
    const edge = new THREE.Mesh(
      new THREE.BoxGeometry(4.9, 0.035, 0.044),
      new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.98, roughness: 0.06 })
    );
    edge.position.set(-0.1, 0.02, 0);
    g.add(edge);

    // Steel bolster collar
    const bolster = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.52, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xcbd4e0, metalness: 0.9, roughness: 0.25 })
    );
    bolster.position.set(-2.66, 0.36, 0);
    g.add(bolster);

    // Ergonomic dark walnut riveted handle
    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.34, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x3b2316, roughness: 0.55, metalness: 0.08 })
    );
    handle.position.set(-3.48, 0.40, 0);
    handle.castShadow = true;
    g.add(handle);

    // 3 Brass handle rivets
    const rivetGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.20, 12);
    rivetGeo.rotateX(Math.PI / 2);
    const rivetMat = new THREE.MeshStandardMaterial({ color: 0xd9b36c, metalness: 0.85, roughness: 0.25 });
    for (const rx of [-3.05, -3.48, -3.90]) {
      const rv = new THREE.Mesh(rivetGeo, rivetMat);
      rv.position.set(rx, 0.40, 0);
      g.add(rv);
    }

    return g;
  }

  // Helper: deform a sphere into an organic shape with vertex math
  function makeSculptedSphere(rx, ry, rz, segU, segV, deformFn) {
    const geo = new THREE.SphereGeometry(1, segU, segV);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      if (deformFn) {
        const out = deformFn(x, y, z);
        x = out[0]; y = out[1]; z = out[2];
      }
      pos.setXYZ(i, x * rx, y * ry, z * rz);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 12 SHARED PHOTOREALISTIC VOLUMETRIC 3D OBJECTS (FOOD + EVERYDAY ITEMS)
  // ═══════════════════════════════════════════════════════════════════════
  const OBJECTS_3D = [
    // 1. AVOCADO
    {
      id: 'avocado', name: 'Avokado', group: 'Gıda', sound: 'chop',
      size: [2.8, 1.55, 1.75],
      buildMesh() {
        const g = new THREE.Group();
        const bump = makeBumpTex('avo_bump', 256, 256, (c, w, h) => {
          c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
          let s = 19471;
          const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
          for (let i = 0; i < 3600; i++) {
            const x = rnd() * w, y = rnd() * h;
            const v = 95 + Math.floor(rnd() * 125);
            c.fillStyle = `rgb(${v},${v},${v})`;
            c.beginPath(); c.arc(x, y, 1.4 + rnd() * 1.4, 0, Math.PI * 2); c.fill();
          }
        });
        const albedo = makeCanvasTex('avo_skin', 256, 256, (c, w, h) => {
          const gr = c.createLinearGradient(0, 0, w, 0);
          gr.addColorStop(0, '#163f16'); gr.addColorStop(0.5, '#1f5b1c'); gr.addColorStop(1, '#123312');
          c.fillStyle = gr; c.fillRect(0, 0, w, h);
          let s = 88213;
          const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
          for (let i = 0; i < 2800; i++) {
            const x = rnd() * w, y = rnd() * h;
            c.fillStyle = i % 2 === 0 ? 'rgba(92,158,52,0.14)' : 'rgba(8,28,8,0.22)';
            c.fillRect(x, y, 2.5, 2.5);
          }
        });
        const geo = makeSculptedSphere(1.4, 0.78, 0.88, 44, 32, (x, y, z) => {
          // Pear-like taper on +X side
          const taper = x > 0 ? 1 - 0.44 * x * x : 1 + 0.08 * x;
          return [x, y * taper, z * taper];
        });
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          map: albedo, bumpMap: bump, bumpScale: 0.045, roughness: 0.58, metalness: 0.05,
        }));
        mesh.castShadow = true; mesh.receiveShadow = true;
        g.add(mesh);
        return g;
      },
      inside(nx, ny, nz) {
        const taper = nx > 0 ? 1 - 0.44 * nx * nx : 1 + 0.08 * nx;
        const ty = ny / Math.max(0.35, taper), tz = nz / Math.max(0.35, taper);
        return (nx * nx + ty * ty + tz * tz) <= 1.0;
      },
      sampleColor(nx, ny, nz) {
        const taper = nx > 0 ? 1 - 0.44 * nx * nx : 1 + 0.08 * nx;
        const r = Math.hypot(nx, ny / Math.max(0.35, taper), nz / Math.max(0.35, taper));
        // Glossy mahogany seed pit offset slightly toward wider (-X) half
        const pitD = Math.hypot((nx + 0.22) * 2.1, ny * 2.0, nz * 2.0);
        if (pitD < 0.78) return 0x6b3a1e;
        if (r > 0.86) return 0x164a17;     // dark Hass skin
        if (r > 0.72) return 0x5c9e31;     // rich outer green flesh
        return 0xdcf09d;                   // creamy yellow-green interior
      },
    },

    // 2. RED ONION (Exact concentric purple & white rings!)
    {
      id: 'onion', name: 'Kırmızı Soğan', group: 'Gıda', sound: 'chop',
      size: [2.3, 2.2, 2.3],
      buildMesh() {
        const g = new THREE.Group();
        const tex = makeCanvasTex('onion_skin', 512, 256, (c, w, h) => {
          const gr = c.createLinearGradient(0, 0, 0, h);
          gr.addColorStop(0, '#5a183b'); gr.addColorStop(0.5, '#7e224f'); gr.addColorStop(1, '#44102b');
          c.fillStyle = gr; c.fillRect(0, 0, w, h);
          for (let x = 0; x < w; x += 14) {
            c.strokeStyle = x % 28 === 0 ? 'rgba(245, 200, 225, 0.34)' : 'rgba(50, 8, 28, 0.35)';
            c.lineWidth = 2.5;
            c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
          }
        });
        const geo = makeSculptedSphere(1.15, 1.08, 1.15, 44, 34, (x, y, z) => {
          // Pointed sprout neck at top (+Y)
          const tip = y > 0.65 ? Math.pow((y - 0.65) / 0.35, 1.7) * 0.45 : 0;
          const squeeze = y > 0.65 ? 1 - (y - 0.65) * 1.45 : 1 + 0.08 * Math.sin(y * Math.PI);
          return [x * Math.max(0.08, squeeze), y + tip, z * Math.max(0.08, squeeze)];
        });
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          map: tex, roughness: 0.28, metalness: 0.06,
        }));
        mesh.castShadow = true; mesh.receiveShadow = true;
        g.add(mesh);
        return g;
      },
      inside(nx, ny, nz) {
        return (nx * nx + ny * ny * 0.95 + nz * nz) <= 1.0;
      },
      sampleColor(nx, ny, nz) {
        const rad = Math.hypot(nx, nz, ny * 0.65);
        if (rad > 0.88) return 0x7b1d4c; // glossy purple outer skin
        // Crisp concentric purple-white onion rings!
        const ring = Math.sin(rad * 34);
        return ring > 0.28 ? 0x9d2b63 : 0xf4ecf1;
      },
    },

    // 3. WATERMELON
    {
      id: 'watermelon', name: 'Karpuz', group: 'Gıda', sound: 'chop',
      size: [2.7, 2.0, 2.0],
      buildMesh() {
        const g = new THREE.Group();
        const tex = makeCanvasTex('melon_skin', 512, 256, (c, w, h) => {
          c.fillStyle = '#3c8c32'; c.fillRect(0, 0, w, h);
          for (let i = 0; i < 12; i++) {
            const x0 = (i / 12) * w;
            c.fillStyle = '#124018';
            c.beginPath();
            for (let y = 0; y <= h; y += 8) {
              const wx = x0 + Math.sin(y * 0.08 + i) * 7;
              if (y === 0) c.moveTo(wx, y); else c.lineTo(wx, y);
            }
            for (let y = h; y >= 0; y -= 8) {
              const wx = x0 + 18 + Math.sin(y * 0.08 + i + 1) * 7;
              c.lineTo(wx, y);
            }
            c.closePath(); c.fill();
          }
        });
        const mesh = new THREE.Mesh(
          makeSculptedSphere(1.35, 1.0, 1.0, 44, 32),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.25, metalness: 0.04 })
        );
        mesh.castShadow = true; mesh.receiveShadow = true;
        g.add(mesh);
        return g;
      },
      inside(nx, ny, nz) { return (nx * nx + ny * ny + nz * nz) <= 1.0; },
      sampleColor(nx, ny, nz) {
        const r = Math.hypot(nx, ny, nz);
        if (r > 0.88) return 0x1a5c22;
        if (r > 0.78) return 0xdff5d8; // white pith
        // Scattered dark watermelon seeds
        const seedHash = Math.sin(nx * 41.3 + ny * 27.1 + nz * 53.7);
        if (r > 0.35 && r < 0.68 && seedHash > 0.91) return 0x1b1512;
        return 0xf43f5e; // juicy ruby flesh
      },
    },

    // 4. PUMPKIN
    {
      id: 'pumpkin', name: 'Balkabağı', group: 'Gıda', sound: 'chop',
      size: [2.4, 1.85, 2.4],
      buildMesh() {
        const g = new THREE.Group();
        const geo = makeSculptedSphere(1.2, 0.92, 1.2, 48, 32, (x, y, z) => {
          const ang = Math.atan2(z, x);
          const rib = 1 + 0.09 * Math.abs(Math.cos(ang * 6)) * (1 - y * y * 0.7);
          const dimple = Math.abs(y) > 0.8 ? 0.86 : 1;
          return [x * rib, y * dimple, z * rib];
        });
        const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          color: 0xe86b17, roughness: 0.48, metalness: 0.03,
        }));
        body.castShadow = true; body.receiveShadow = true;
        g.add(body);

        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.18, 0.45, 10),
          new THREE.MeshStandardMaterial({ color: 0x4a5c28, roughness: 0.85 })
        );
        stem.position.set(0.05, 0.96, 0);
        stem.rotation.z = -0.22;
        g.add(stem);
        return g;
      },
      inside(nx, ny, nz) { return (nx * nx + ny * ny + nz * nz) <= 1.0; },
      sampleColor(nx, ny, nz) {
        const r = Math.hypot(nx, ny, nz);
        if (r > 0.86) return 0xe06010;
        if (r < 0.35) return 0xfcd997; // seed core
        return 0xf59227;
      },
    },

    // 5. LUXURY MARBLED SOAP BAR (Günlük Nesne!)
    {
      id: 'soap', name: 'Lüks Sabun Kalıbı', group: 'Günlük Nesne', sound: 'chop',
      size: [2.7, 1.1, 1.75],
      buildMesh() {
        const g = new THREE.Group();
        const tex = makeCanvasTex('soap_marble', 512, 512, (c, w, h) => {
          c.fillStyle = '#f8c8dc'; c.fillRect(0, 0, w, h);
          for (let i = 0; i < 24; i++) {
            c.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(196, 118, 178, 0.38)';
            c.lineWidth = 8 + (i % 6) * 4;
            c.beginPath();
            for (let x = 0; x <= w; x += 16) {
              const y = (i / 24) * h + Math.sin(x * 0.015 + i * 0.8) * 38;
              if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
            }
            c.stroke();
          }
        });
        // Smooth beveled soap bar via superellipsoid deformation
        const geo = makeSculptedSphere(1.35, 0.56, 0.88, 44, 32, (x, y, z) => {
          const sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.42);
          return [sp(x), sp(y), sp(z)];
        });
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          map: tex, roughness: 0.32, metalness: 0.02,
        }));
        mesh.castShadow = true; mesh.receiveShadow = true;
        g.add(mesh);
        return g;
      },
      inside(nx, ny, nz) {
        return (Math.pow(Math.abs(nx), 4) + Math.pow(Math.abs(ny), 4) + Math.pow(Math.abs(nz), 4)) <= 1.0;
      },
      sampleColor(nx, ny, nz) {
        const swirl = Math.sin(nx * 8 + ny * 6 + Math.sin(nz * 5) * 2);
        if (swirl > 0.52) return 0xffffff;
        if (swirl < -0.42) return 0xd884ba;
        return 0xf8c8dc;
      },
    },

    // 6. EVA SLIDE SLIPPER (Terlik — Günlük Nesne!)
    {
      id: 'slipper', name: 'EVA Terlik', group: 'Günlük Nesne', sound: 'chop',
      size: [3.1, 1.15, 1.45],
      buildMesh() {
        const g = new THREE.Group();
        const evaMat = new THREE.MeshStandardMaterial({ color: 0xff6b4a, roughness: 0.62, metalness: 0.04 });
        const accentMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.58, metalness: 0.05 });

        // Contoured ergonomic thick EVA sole
        const soleShape = new THREE.Shape();
        soleShape.moveTo(-1.45, -0.52);
        soleShape.quadraticCurveTo(0, -0.68, 1.38, -0.55);
        soleShape.quadraticCurveTo(1.62, 0, 1.38, 0.55);
        soleShape.quadraticCurveTo(0, 0.68, -1.45, 0.52);
        soleShape.quadraticCurveTo(-1.62, 0, -1.45, -0.52);

        const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
          depth: 0.36, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 4,
        });
        soleGeo.rotateX(Math.PI / 2);
        soleGeo.translate(0, -0.14, 0);
        const sole = new THREE.Mesh(soleGeo, evaMat);
        sole.castShadow = true; sole.receiveShadow = true;
        g.add(sole);

        // Dark charcoal footbed insole cushion
        const insole = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.08, 1.06), accentMat);
        insole.position.set(0, -0.04, 0);
        g.add(insole);

        // Arched wide upper slide strap bridging across the foot!
        const strapGeo = new THREE.TorusGeometry(0.62, 0.14, 16, 28, Math.PI);
        strapGeo.rotateY(Math.PI / 2);
        strapGeo.scale(2.8, 0.92, 1.0);
        const strap = new THREE.Mesh(strapGeo, evaMat);
        strap.position.set(0.28, -0.05, 0);
        strap.castShadow = true;
        g.add(strap);

        // Contrast sport stripe across the strap
        const stripe = new THREE.Mesh(
          new THREE.TorusGeometry(0.635, 0.045, 10, 24, Math.PI),
          accentMat
        );
        stripe.rotation.y = Math.PI / 2;
        stripe.scale.set(1.2, 0.92, 1.0);
        stripe.position.set(0.28, -0.04, 0);
        g.add(stripe);

        return g;
      },
      inside(nx, ny, nz) {
        // Sole volume (bottom 45% of bounding box)
        if (ny < -0.15 && (nx * nx * 0.95 + nz * nz * 1.05) <= 1.0) return true;
        // Arched upper strap volume over middle-front
        if (nx > -0.25 && nx < 0.62 && ny >= -0.15) {
          const archR = Math.hypot(nz, (ny + 0.15) * 1.05);
          if (archR > 0.62 && archR < 0.98) return true;
        }
        return false;
      },
      sampleColor(nx, ny, nz) {
        if (ny > -0.24 && ny < -0.08 && Math.abs(nz) < 0.82) return 0x262b36; // dark footbed
        if (ny < -0.45 && Math.abs(nx) < 0.9) return 0xffb39e; // foamy cellular inner sole!
        return 0xff6b4a; // vibrant EVA coral shell
      },
    },

    // 7. CERAMIC COFFEE MUG (Seramik Kupa Bardak — Günlük Nesne!)
    {
      id: 'mug', name: 'Seramik Kupa Bardak', group: 'Günlük Nesne', sound: 'stone',
      size: [2.5, 2.15, 2.0],
      buildMesh() {
        const g = new THREE.Group();
        const pts = [
          new THREE.Vector2(0.0, -1.0),
          new THREE.Vector2(0.88, -1.0),
          new THREE.Vector2(0.95, -0.88),
          new THREE.Vector2(0.96, 0.92),
          new THREE.Vector2(0.92, 1.02),
          new THREE.Vector2(0.82, 1.02),
          new THREE.Vector2(0.80, -0.78),
          new THREE.Vector2(0.0, -0.78),
        ];
        const mugMat = new THREE.MeshStandardMaterial({
          color: 0x2563eb, roughness: 0.16, metalness: 0.08,
        });
        const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), mugMat);
        body.castShadow = true; body.receiveShadow = true;
        g.add(body);

        // Smooth curved ceramic D-handle
        const handle = new THREE.Mesh(
          new THREE.TorusGeometry(0.48, 0.11, 16, 28, Math.PI),
          mugMat
        );
        handle.rotation.z = -Math.PI / 2;
        handle.position.set(0.92, 0.04, 0);
        handle.castShadow = true;
        g.add(handle);

        // Gold rim accent
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.89, 0.055, 12, 40),
          new THREE.MeshStandardMaterial({ color: 0xf5b800, metalness: 0.85, roughness: 0.2 })
        );
        rim.rotation.x = Math.PI / 2;
        rim.position.y = 1.0;
        g.add(rim);
        return g;
      },
      inside(nx, ny, nz) {
        const r = Math.hypot(nx * 1.15, nz);
        // Hollow cup wall + solid bottom base
        if (r <= 0.92 && (r >= 0.72 || ny < -0.72)) return true;
        // Side handle loop
        if (nx > 0.65 && Math.abs(nz) < 0.16) {
          const hr = Math.hypot((nx - 0.72) * 2.2, ny * 1.8);
          if (hr > 0.55 && hr < 0.95) return true;
        }
        return false;
      },
      sampleColor(nx, ny, nz) {
        if (ny > 0.88) return 0xf5b800; // gold rim
        const r = Math.hypot(nx * 1.15, nz);
        return r > 0.83 ? 0x2563eb : 0xf4f6fa; // cobalt glaze outside, white porcelain inside!
      },
    },

    // 8. CRYSTAL GLASS TUMBLER (Kristal Cam Bardak — Günlük Nesne!)
    {
      id: 'glass', name: 'Kristal Cam Bardak', group: 'Günlük Nesne', sound: 'glass',
      size: [1.9, 2.25, 1.9],
      buildMesh() {
        const g = new THREE.Group();
        const pts = [
          new THREE.Vector2(0.0, -1.08),
          new THREE.Vector2(0.72, -1.08),
          new THREE.Vector2(0.92, 1.08),
          new THREE.Vector2(0.84, 1.08),
          new THREE.Vector2(0.66, -0.76),
          new THREE.Vector2(0.0, -0.76),
        ];
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: 0xdcf4ff,
          roughness: 0.06,
          metalness: 0.05,
          transparent: true,
          opacity: 0.58,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
        });
        const mesh = new THREE.Mesh(new THREE.LatheGeometry(pts, 16), glassMat);
        mesh.castShadow = true; mesh.receiveShadow = true;
        g.add(mesh);

        // Thick crystal bottom reflection disc
        const base = new THREE.Mesh(
          new THREE.CylinderGeometry(0.70, 0.72, 0.28, 16),
          new THREE.MeshStandardMaterial({ color: 0xbbe8ff, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.78 })
        );
        base.position.y = -0.94;
        g.add(base);
        return g;
      },
      inside(nx, ny, nz) {
        const maxR = 0.76 + (ny + 1) * 0.11;
        const r = Math.hypot(nx, nz);
        return r <= maxR && (r >= maxR - 0.16 || ny < -0.68);
      },
      sampleColor(nx, ny, nz) {
        return ny < -0.65 ? 0x9be2ff : (Math.sin(nx * 14 + ny * 9) > 0.2 ? 0xe8f9ff : 0x7dd3fc);
      },
    },

    // 9. KITCHEN SPONGE (Mutfak Süngeri — Günlük Nesne!)
    {
      id: 'sponge', name: 'Mutfak Süngeri', group: 'Günlük Nesne', sound: 'chop',
      size: [2.75, 1.15, 1.75],
      buildMesh() {
        const g = new THREE.Group();
        const bump = makeBumpTex('sponge_pores', 256, 256, (c, w, h) => {
          c.fillStyle = '#d0d0d0'; c.fillRect(0, 0, w, h);
          let s = 44711;
          const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
          for (let i = 0; i < 1800; i++) {
            const x = rnd() * w, y = rnd() * h;
            c.fillStyle = '#252525';
            c.beginPath(); c.arc(x, y, 1.8 + rnd() * 2.5, 0, Math.PI * 2); c.fill();
          }
        });
        const foam = new THREE.Mesh(
          new THREE.BoxGeometry(2.7, 0.86, 1.7),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, bumpMap: bump, bumpScale: 0.06, roughness: 0.92 })
        );
        foam.position.y = -0.14;
        foam.castShadow = true; foam.receiveShadow = true;
        g.add(foam);

        const pad = new THREE.Mesh(
          new THREE.BoxGeometry(2.72, 0.28, 1.72),
          new THREE.MeshStandardMaterial({ color: 0x15803d, bumpMap: bump, bumpScale: 0.08, roughness: 0.98 })
        );
        pad.position.y = 0.43;
        pad.castShadow = true;
        g.add(pad);
        return g;
      },
      inside(nx, ny, nz) { return Math.abs(nx) <= 1 && Math.abs(ny) <= 1 && Math.abs(nz) <= 1; },
      sampleColor(nx, ny, nz) {
        if (ny > 0.52) return 0x15803d; // dark green scouring pad
        return Math.sin(nx * 25 + ny * 31 + nz * 19) > 0.5 ? 0xeab308 : 0xfde047;
      },
    },

    // 10. CHOCOLATE DONUT
    {
      id: 'donut', name: 'Çikolatalı Donut', group: 'Gıda', sound: 'chop',
      size: [2.4, 1.0, 2.4],
      buildMesh() {
        const g = new THREE.Group();
        const dough = new THREE.Mesh(
          new THREE.TorusGeometry(0.76, 0.42, 24, 48),
          new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.72 })
        );
        dough.rotation.x = Math.PI / 2;
        dough.castShadow = true; dough.receiveShadow = true;
        g.add(dough);

        const glaze = new THREE.Mesh(
          new THREE.TorusGeometry(0.76, 0.43, 20, 48, Math.PI * 2),
          new THREE.MeshStandardMaterial({ color: 0x3b1e10, roughness: 0.14, metalness: 0.08 })
        );
        glaze.rotation.x = Math.PI / 2;
        glaze.position.y = 0.08;
        glaze.scale.set(1, 1, 0.65);
        g.add(glaze);

        // Colorful 3D sprinkles
        const spCols = [0xff4d8d, 0x38bdf8, 0xfde047, 0x4ade80, 0xffffff];
        const spGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.15, 6);
        for (let i = 0; i < 42; i++) {
          const a = (i / 42) * Math.PI * 2;
          const rr = 0.62 + ((i * 37) % 10) * 0.032;
          const sp = new THREE.Mesh(spGeo, new THREE.MeshStandardMaterial({ color: spCols[i % spCols.length], roughness: 0.3 }));
          sp.position.set(Math.cos(a) * rr, 0.39, Math.sin(a) * rr);
          sp.rotation.set(Math.PI / 2, a + i * 0.7, (i % 3) * 0.25);
          g.add(sp);
        }
        return g;
      },
      inside(nx, ny, nz) {
        const r = Math.hypot(nx, nz) - 0.63;
        return (r * r + ny * ny * 0.42) <= 0.135;
      },
      sampleColor(nx, ny, nz) {
        if (ny > 0.35) return 0x3b1e10; // glossy dark chocolate icing
        return 0xf3cf96; // warm cakey golden pastry inside!
      },
    },

    // 11. LEMON
    {
      id: 'lemon', name: 'Limon', group: 'Gıda', sound: 'chop',
      size: [2.6, 1.65, 1.65],
      buildMesh() {
        const g = new THREE.Group();
        const bump = makeBumpTex('lemon_bump', 256, 256, (c, w, h) => {
          c.fillStyle = '#909090'; c.fillRect(0, 0, w, h);
          let s = 61907;
          const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
          for (let i = 0; i < 2400; i++) {
            c.fillStyle = '#404040';
            c.beginPath(); c.arc(rnd() * w, rnd() * h, 1.2 + rnd() * 0.9, 0, Math.PI * 2); c.fill();
          }
        });
        const geo = makeSculptedSphere(1.3, 0.82, 0.82, 42, 30, (x, y, z) => {
          const pinch = Math.abs(x) > 0.72 ? 1 - (Math.abs(x) - 0.72) * 1.4 : 1;
          return [x * (Math.abs(x) > 0.85 ? 1.08 : 1), y * Math.max(0.18, pinch), z * Math.max(0.18, pinch)];
        });
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
          color: 0xfacc15, bumpMap: bump, bumpScale: 0.035, roughness: 0.38,
        }));
        mesh.castShadow = true; mesh.receiveShadow = true;
        g.add(mesh);
        return g;
      },
      inside(nx, ny, nz) { return (nx * nx + ny * ny + nz * nz) <= 1.0; },
      sampleColor(nx, ny, nz) {
        const r = Math.hypot(nx, ny, nz);
        if (r > 0.88) return 0xf5c400;
        if (r > 0.78) return 0xfffce8; // white pith
        const seg = Math.abs(Math.sin(Math.atan2(ny, nz) * 5));
        return seg < 0.14 ? 0xfff8d6 : 0xfef08a; // citrus segments!
      },
    },

    // 12. LAYERED SCENTED CANDLE (Aromalı Mum — Günlük Nesne!)
    {
      id: 'candle', name: 'Aromalı Mum', group: 'Günlük Nesne', sound: 'chop',
      size: [1.9, 2.3, 1.9],
      buildMesh() {
        const g = new THREE.Group();
        const tex = makeCanvasTex('candle_wax', 256, 256, (c, w, h) => {
          const gr = c.createLinearGradient(0, 0, 0, h);
          gr.addColorStop(0, '#fef3c7');
          gr.addColorStop(0.35, '#fbbf24');
          gr.addColorStop(0.7, '#f97316');
          gr.addColorStop(1, '#be123c');
          c.fillStyle = gr; c.fillRect(0, 0, w, h);
        });
        const body = new THREE.Mesh(
          new THREE.CylinderGeometry(0.92, 0.95, 2.2, 40),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.02 })
        );
        body.castShadow = true; body.receiveShadow = true;
        g.add(body);

        const wick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.04, 0.34, 8),
          new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.95 })
        );
        wick.position.y = 1.24;
        g.add(wick);
        return g;
      },
      inside(nx, ny, nz) { return Math.hypot(nx, nz) <= 1.0 && Math.abs(ny) <= 1.0; },
      sampleColor(nx, ny, nz) {
        if (ny > 0.35) return 0xfef3c7;
        if (ny > -0.15) return 0xfbbf24;
        if (ny > -0.6) return 0xf97316;
        return 0xbe123c;
      },
    },
  ];

  function getObject3D(id) {
    return OBJECTS_3D.find((o) => o.id === id) || OBJECTS_3D[0];
  }

  window.TRD = window.TRD || {};
  window.TRD.THREE_STUDIO = {
    getSharedRenderer,
    buildStudioEnvironment,
    createChefKnife,
    OBJECTS_3D,
    getObject3D,
  };
})();
