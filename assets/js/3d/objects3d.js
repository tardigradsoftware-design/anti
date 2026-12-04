// Shared Photorealistic Three.js Studio + 12 Real Open-Source CC0 Photogrammetry 3D Models (Poly Haven & Khronos)
// Includes: PMREM RoomEnvironment IBL, Real GLTFLoader cache, GLSL Cut-Line Shaders, Real 3D Triangle Mesh Plane Slicer, and Exact Mesh-Occupancy Sampler!
(function () {
  let sharedGL = null;
  let sharedPMREM = null;

  function getSharedRenderer() {
    if (!sharedGL) {
      // CRITICAL for Three.js r147: convert hex colors sRGB -> linear so dark obsidian/crimson never wash out to grey/pink!
      if (THREE.ColorManagement) {
        THREE.ColorManagement.legacyMode = false;
      }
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
      r.localClippingEnabled = true;
      if (THREE.ACESFilmicToneMapping) {
        r.toneMapping = THREE.ACESFilmicToneMapping;
        r.toneMappingExposure = 1.02;
      }
      if (THREE.sRGBEncoding) r.outputEncoding = THREE.sRGBEncoding;

      // True PBR Image-Based Studio Lighting via Three.js RoomEnvironment
      if (THREE.RoomEnvironment && THREE.PMREMGenerator) {
        try {
          const pmrem = new THREE.PMREMGenerator(r);
          sharedPMREM = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
          pmrem.dispose();
        } catch (e) {
          console.warn('RoomEnvironment init skipped:', e);
        }
      }
      sharedGL = { renderer: r, canvas: c, envMap: sharedPMREM };
    }
    return sharedGL;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // 12 REAL CC0 OPEN-SOURCE PHOTOGRAMMETRY MODELS (Poly Haven + Khronos)
  // ═══════════════════════════════════════════════════════════════════════
  const OBJECTS_3D = [
    // GIDA (Food)
    {
      id: 'avocado', name: 'Avokado (CC0 3D)', group: 'Gıda', sound: 'chop',
      url: 'assets/models/food_avocado_01/food_avocado_01_1k.gltf',
      targetSize: 2.7, lieFlat: true, rotY: 0.15,
      // Poly Haven scan is an over-ripe near-black Hass; remap its luminance detail onto rich deep Hass forest greens (01_avocado_cuts.mp4)
      recolor: { dark: 0x061804, mid: 0x143e10, light: 0x386e1e, roughness: 0.48 },
      skinColor: 0x153e11,
      interiorType: 'avocado',
      sampleInterior(nx, ny, nz) {
        const r = Math.hypot(nx, ny, nz);
        const pit = Math.hypot((nx + 0.14) * 2.1, ny * 2.1, nz * 2.1);
        if (pit < 0.72) return 0x7a4424;   // mahogany seed pit
        if (r > 0.80) return 0x8fc24a;     // vivid outer green flesh
        if (r > 0.62) return 0xc9e28a;     // transition
        return 0xeaf3b4;                   // creamy pale yellow-green flesh
      },
    },
    {
      id: 'onion', name: 'Kırmızı Soğan (CC0 3D)', group: 'Gıda', sound: 'chop',
      url: 'assets/models/yellow_onion/yellow_onion_1k.gltf',
      targetSize: 2.35, lieFlat: false, rotY: 0,
      // Remap the yellow-onion scan onto glossy red-onion purples (keeps real veins/bumps from the scan)
      recolor: { dark: 0x4a0d2a, mid: 0x8e2556, light: 0xd77aa6, roughness: 0.3 },
      skinColor: 0x8a2252,
      interiorType: 'onion',
      sampleInterior(nx, ny, nz) {
        const r = Math.hypot(nx, nz, ny * 0.55);
        if (r > 0.86) return 0x8e2556;
        return Math.sin(r * 34) > 0.25 ? 0xa83a6c : 0xf6edf2;
      },
    },
    {
      id: 'apple', name: 'Kırmızı Elma (CC0 3D)', group: 'Gıda', sound: 'chop',
      url: 'assets/models/food_apple_01/food_apple_01_1k.gltf',
      targetSize: 2.3, lieFlat: false, rotY: 0.4,
      interiorType: 'apple',
      sampleInterior(nx, ny, nz) {
        const r = Math.hypot(nx, ny, nz);
        if (r > 0.86) return 0xb81d24;
        if (Math.hypot(nx, nz) < 0.22 && Math.abs(ny) < 0.35) return 0x4b2e19;
        return 0xfbf4d8;
      },
    },
    {
      id: 'kiwi', name: 'Kivi (CC0 3D)', group: 'Gıda', sound: 'chop',
      url: 'assets/models/food_kiwi_01/food_kiwi_01_1k.gltf',
      targetSize: 2.5, lieFlat: true, rotY: 0,
      interiorType: 'kiwi',
      sampleInterior(nx, ny, nz) {
        const r = Math.hypot(ny, nz);
        if (Math.hypot(nx, ny, nz) > 0.88) return 0x6b4e2e;
        if (r < 0.26) return 0xecf6cc;
        if (r > 0.32 && r < 0.48 && Math.sin(Math.atan2(ny, nz) * 14) > 0.72) return 0x161614;
        return 0x67b828;
      },
    },
    {
      id: 'pomegranate', name: 'Nar (CC0 3D)', group: 'Gıda', sound: 'chop',
      url: 'assets/models/food_pomegranate_01/food_pomegranate_01_1k.gltf',
      targetSize: 2.35, lieFlat: false, rotY: 0.2,
      interiorType: 'pomegranate',
      sampleInterior(nx, ny, nz) {
        const r = Math.hypot(nx, ny, nz);
        if (r > 0.84) return 0xb3262e;
        if (Math.sin(nx * 20) * Math.cos(ny * 20) * Math.sin(nz * 20) > 0.35) return 0xf2dfc2;
        return 0x9e0b22;
      },
    },
    {
      id: 'lemon', name: 'Limon (CC0 3D)', group: 'Gıda', sound: 'chop',
      url: 'assets/models/lemon/lemon_1k.gltf',
      targetSize: 2.6, lieFlat: true, rotY: 0.1,
      interiorType: 'lemon',
      sampleInterior(nx, ny, nz) {
        const r = Math.hypot(ny, nz);
        if (Math.hypot(nx, ny, nz) > 0.84) return 0xf5ca19;
        if (r > 0.72) return 0xfbf8e6;
        const ang = Math.atan2(ny, nz);
        if (Math.abs(Math.sin(ang * 4.5)) < 0.14 || r < 0.12) return 0xfdf8e2;
        return 0xfbe862;
      },
    },
    {
      id: 'croissant', name: 'Kruvasan (CC0 3D)', group: 'Gıda', sound: 'chop',
      url: 'assets/models/croissant/croissant_1k.gltf',
      targetSize: 2.7, lieFlat: false, rotY: 0.1,
      interiorType: 'croissant',
      sampleInterior(nx, ny, nz) {
        const r = Math.hypot(nx * 0.7, ny, nz);
        if (r > 0.78) return 0xb86f24;
        return 0xf5dfaa;
      },
    },

    // GÜNLÜK NESNELER (Everyday Objects)
    {
      id: 'teacup', name: 'Porselen Fincan (CC0 3D)', group: 'Günlük Nesne', sound: 'stone',
      url: 'assets/models/tea_set_01/tea_set_01_1k.gltf',
      nodeName: 'tea_set_01_cup_small_01',
      targetSize: 2.35, lieFlat: false, rotY: 0.4,
      interiorType: 'ceramic',
      sampleInterior(nx, ny, nz) {
        const r = Math.hypot(nx, nz);
        return r > 0.78 ? 0xe5e0d8 : 0xf4f1ea;
      },
    },
    {
      id: 'boot', name: 'Lastik Çizme (CC0 3D)', group: 'Günlük Nesne', sound: 'chop',
      url: 'assets/models/rubber_boots/rubber_boots_1k.gltf',
      nodeName: 'rubber_boots_r',
      targetSize: 2.55, lieFlat: false, rotY: -0.65,
      interiorType: 'rubber',
      sampleInterior(nx, ny, nz) {
        if (ny < -0.68) return 0x20242a;
        return Math.hypot(nx, nz) > 0.76 ? 0x2d4a3a : 0xd4cfc7;
      },
    },
    {
      id: 'vase', name: 'Seramik Vazo (CC0 3D)', group: 'Günlük Nesne', sound: 'stone',
      url: 'assets/models/ceramic_vase_01/ceramic_vase_01_1k.gltf',
      targetSize: 2.45, lieFlat: false, rotY: 0,
      interiorType: 'ceramic',
      sampleInterior(nx, ny, nz) {
        return Math.hypot(nx, nz) > 0.75 ? 0x8b6f5c : 0xd9cbb8;
      },
    },
    {
      id: 'bowl', name: 'Ahşap Kase (CC0 3D)', group: 'Günlük Nesne', sound: 'chop',
      url: 'assets/models/wooden_bowl_01/wooden_bowl_01_1k.gltf',
      targetSize: 2.55, lieFlat: false, rotY: 0,
      interiorType: 'wood',
      sampleInterior(nx, ny, nz) {
        return Math.sin(nx * 24 + ny * 12) > 0 ? 0xa36e3b : 0xc79258;
      },
    },
    {
      id: 'duck', name: 'Banyo Ördeği (CC0 3D)', group: 'Günlük Nesne', sound: 'pop',
      url: 'assets/models/duck.glb',
      targetSize: 2.35, lieFlat: false, rotY: -0.35,
      interiorType: 'duck',
      sampleInterior(nx, ny, nz) {
        return Math.hypot(nx, ny, nz) > 0.82 ? 0xf5c400 : 0xfff0a3;
      },
    },
  ];

  const OBJECT_MAP = Object.create(null);
  OBJECTS_3D.forEach((o) => { OBJECT_MAP[o.id] = o; });

  // ═══════════════════════════════════════════════════════════════════════
  // HIGH-RES PROCEDURAL INTERIOR CROSS-SECTION TEXTURES (for Cut Caps!)
  // ═══════════════════════════════════════════════════════════════════════
  const texCache = new Map();
  function makeCanvasTex(key, w, h, drawFn, repeat = false) {
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
    texCache.set(key, tex);
    return tex;
  }

  function getInteriorTexture(type) {
    return makeCanvasTex('interior_' + type, 512, 512, (g, w, h) => {
      const cx = w / 2, cy = h / 2, R = w * 0.48;
      if (type === 'avocado') {
        const bg = g.createRadialGradient(cx, cy, R * 0.1, cx, cy, R);
        bg.addColorStop(0, '#eef7b6');
        bg.addColorStop(0.58, '#d4e887');
        bg.addColorStop(0.84, '#6aa632');
        bg.addColorStop(0.95, '#1c4d18');
        bg.addColorStop(1, '#123310');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        // Glossy mahogany seed pit in center
        const pitG = g.createRadialGradient(cx - 12, cy - 12, 8, cx, cy, R * 0.30);
        pitG.addColorStop(0, '#a66238');
        pitG.addColorStop(0.55, '#6e3b1e');
        pitG.addColorStop(1, '#44200d');
        g.fillStyle = pitG;
        g.beginPath();
        g.arc(cx, cy, R * 0.29, 0, Math.PI * 2);
        g.fill();
      } else if (type === 'onion') {
        g.fillStyle = '#f8f2f6';
        g.fillRect(0, 0, w, h);
        // Crisp concentric red-purple onion rings matching 07_25k_cuts.mp4!
        const rings = 9;
        for (let i = rings; i >= 1; i--) {
          const rad = (i / rings) * R;
          g.strokeStyle = i === rings ? '#7b1945' : '#9c2559';
          g.lineWidth = i === rings ? 14 : 9;
          g.beginPath();
          g.arc(cx, cy, rad, 0, Math.PI * 2);
          g.stroke();
        }
      } else if (type === 'apple') {
        const bg = g.createRadialGradient(cx, cy, 10, cx, cy, R);
        bg.addColorStop(0, '#f3e5b5');
        bg.addColorStop(0.86, '#fbf4dc');
        bg.addColorStop(0.95, '#b81d24');
        bg.addColorStop(1, '#8c1218');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        // Apple core + dark seeds
        g.fillStyle = '#472814';
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2;
          g.save();
          g.translate(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
          g.rotate(a);
          g.beginPath(); g.ellipse(0, 0, 14, 7, 0, 0, Math.PI * 2); g.fill();
          g.restore();
        }
      } else if (type === 'kiwi') {
        const bg = g.createRadialGradient(cx, cy, 10, cx, cy, R);
        bg.addColorStop(0, '#f3f9d6');
        bg.addColorStop(0.28, '#e3f0b0');
        bg.addColorStop(0.36, '#71bf2e');
        bg.addColorStop(0.88, '#53991e');
        bg.addColorStop(0.95, '#6b4d2e');
        bg.addColorStop(1, '#4c351e');
        g.fillStyle = bg;
        g.fillRect(0, 0, w, h);
        // Radial fibers + black kiwi seeds ring
        g.strokeStyle = 'rgba(235,250,190,0.45)';
        g.lineWidth = 3;
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          g.beginPath();
          g.moveTo(cx + Math.cos(a) * 45, cy + Math.sin(a) * 45);
          g.lineTo(cx + Math.cos(a) * 190, cy + Math.sin(a) * 190);
          g.stroke();
        }
        g.fillStyle = '#151513';
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          const rr = 82 + (i % 2) * 16;
          g.save();
          g.translate(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          g.rotate(a);
          g.beginPath(); g.ellipse(0, 0, 9, 4.5, 0, 0, Math.PI * 2); g.fill();
          g.restore();
        }
      } else if (type === 'pomegranate') {
        g.fillStyle = '#f1dfb8';
        g.fillRect(0, 0, w, h);
        // Ruby aril clusters
        let s = 3311;
        const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
        for (let i = 0; i < 260; i++) {
          const a = rnd() * Math.PI * 2;
          const r = Math.sqrt(rnd()) * R * 0.84;
          g.fillStyle = i % 3 === 0 ? '#c41230' : '#8f0a20';
          g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 9 + rnd() * 7, 0, Math.PI * 2); g.fill();
          g.fillStyle = 'rgba(255,200,210,0.45)';
          g.beginPath(); g.arc(cx + Math.cos(a) * r - 3, cy + Math.sin(a) * r - 3, 3, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = '#a8222a';
        g.lineWidth = 24;
        g.beginPath(); g.arc(cx, cy, R * 0.94, 0, Math.PI * 2); g.stroke();
      } else if (type === 'lemon') {
        g.fillStyle = '#f5ca19';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#fdf8e2';
        g.beginPath(); g.arc(cx, cy, R * 0.89, 0, Math.PI * 2); g.fill();
        // 9 crisp citrus wedges
        for (let i = 0; i < 9; i++) {
          const a0 = (i / 9) * Math.PI * 2 + 0.08;
          const a1 = ((i + 1) / 9) * Math.PI * 2 - 0.08;
          g.fillStyle = '#fae658';
          g.beginPath();
          g.moveTo(cx + Math.cos((a0 + a1) / 2) * 18, cy + Math.sin((a0 + a1) / 2) * 18);
          g.arc(cx, cy, R * 0.80, a0, a1);
          g.closePath();
          g.fill();
        }
      } else if (type === 'croissant') {
        g.fillStyle = '#f2d99d';
        g.fillRect(0, 0, w, h);
        let s = 9187;
        const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
        for (let i = 0; i < 180; i++) {
          g.fillStyle = 'rgba(180,120,45,0.28)';
          g.beginPath();
          g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 14, 4 + rnd() * 9, rnd() * Math.PI, 0, Math.PI * 2);
          g.fill();
        }
      } else if (type === 'wood') {
        g.fillStyle = '#c49055';
        g.fillRect(0, 0, w, h);
        for (let r = 18; r < R * 1.4; r += 16) {
          g.strokeStyle = 'rgba(95,55,22,0.34)';
          g.lineWidth = 4;
          g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
        }
      } else if (type === 'rubber') {
        g.fillStyle = '#395745';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#dcd7ce';
        g.beginPath(); g.arc(cx, cy, R * 0.78, 0, Math.PI * 2); g.fill();
      } else if (type === 'duck') {
        g.fillStyle = '#f5c400';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff3b8';
        g.beginPath(); g.arc(cx, cy, R * 0.82, 0, Math.PI * 2); g.fill();
      } else {
        // Ceramic / porcelain
        g.fillStyle = '#e7e2d9';
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#f7f5f0';
        g.beginPath(); g.arc(cx, cy, R * 0.80, 0, Math.PI * 2); g.fill();
      }
    });
  }

  function seededRnd(seed) {
    let s = seed >>> 0;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }

  // Light blonde beech / bamboo end-grain like the boards in 01_avocado_cuts.mp4 & 07_25k_cuts.mp4
  // Texture spans the WHOLE board top (UVs are normalized 0..1 by the board builder), grain runs along U.
  function getWoodTexture() {
    return makeCanvasTex('wood_beech_studio_v2', 1024, 1024, (g, w, h) => {
      const rnd = seededRnd(771);
      g.fillStyle = '#d9a86a';
      g.fillRect(0, 0, w, h);
      // Broad soft colour bands (glued strips)
      for (let y = 0; y < h; ) {
        const bh = 40 + rnd() * 90;
        const t = rnd();
        g.fillStyle = `rgba(${200 + t * 40 | 0}, ${148 + t * 34 | 0}, ${86 + t * 30 | 0}, 0.55)`;
        g.fillRect(0, y, w, bh);
        y += bh;
      }
      // Fine long grain fibres
      for (let i = 0; i < 1400; i++) {
        const y = rnd() * h;
        const dark = rnd() < 0.55;
        g.strokeStyle = dark ? `rgba(120, 72, 28, ${0.05 + rnd() * 0.10})` : `rgba(255, 228, 180, ${0.05 + rnd() * 0.08})`;
        g.lineWidth = 0.6 + rnd() * 1.6;
        const x0 = rnd() * w * 0.3 - w * 0.1;
        const len = w * (0.4 + rnd() * 0.9);
        const amp = 0.6 + rnd() * 2.2;
        const fr = 0.004 + rnd() * 0.01;
        const ph = rnd() * 6.28;
        g.beginPath();
        g.moveTo(x0, y);
        for (let x = x0; x <= x0 + len; x += 24) g.lineTo(x, y + Math.sin(x * fr + ph) * amp);
        g.stroke();
      }
      // A few tiny pores
      for (let i = 0; i < 900; i++) {
        g.fillStyle = `rgba(110, 66, 24, ${0.08 + rnd() * 0.12})`;
        g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 1);
      }
    }, false);
  }

  function getBoardEdgeTexture() {
    return makeCanvasTex('wood_beech_edge_v2', 512, 64, (g, w, h) => {
      const rnd = seededRnd(91);
      g.fillStyle = '#c98f4f';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 160; i++) {
        g.strokeStyle = `rgba(110, 64, 22, ${0.06 + rnd() * 0.12})`;
        g.lineWidth = 1;
        const y = rnd() * h;
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5) * 3); g.stroke();
      }
    }, true);
  }

  // Dark green-black brick wall (01_avocado_cuts.mp4 backdrop)
  function getTileWallTexture() {
    return makeCanvasTex('brick_wall_dark_v2', 1024, 1024, (g, w, h) => {
      const rnd = seededRnd(4242);
      g.fillStyle = '#0c100e';
      g.fillRect(0, 0, w, h);
      const rows = 14, cols = 5, tw = w / cols, th = h / rows;
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * (tw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * tw + off, y = r * th;
          const v = 22 + rnd() * 9;
          g.fillStyle = `rgb(${v * 0.82 | 0}, ${v * 1.06 | 0}, ${v * 0.9 | 0})`;
          g.fillRect(x + 5, y + 5, tw - 10, th - 10);
          const gr = g.createLinearGradient(0, y + 5, 0, y + th - 5);
          gr.addColorStop(0, 'rgba(255,255,255,0.035)');
          gr.addColorStop(1, 'rgba(0,0,0,0.12)');
          g.fillStyle = gr;
          g.fillRect(x + 5, y + 5, tw - 10, th - 10);
        }
      }
    }, true);
  }

  function getCounterTexture() {
    return makeCanvasTex('counter_speckle_v2', 512, 512, (g, w, h) => {
      const rnd = seededRnd(5150);
      g.fillStyle = '#4a4440';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) {
        const v = rnd();
        g.fillStyle = v < 0.5 ? `rgba(20,18,16,${0.15 + rnd() * 0.25})` : `rgba(150,140,130,${0.06 + rnd() * 0.12})`;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
      }
    }, true);
  }

  // Brushed-steel streaks for knife blades (anisotropic look along the blade length)
  function getBrushedSteelTexture() {
    return makeCanvasTex('brushed_steel_v1', 512, 128, (g, w, h) => {
      const rnd = seededRnd(808);
      const base = g.createLinearGradient(0, 0, 0, h);
      base.addColorStop(0, '#c9ced4');
      base.addColorStop(0.5, '#e4e8ec');
      base.addColorStop(1, '#bfc5cc');
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 600; i++) {
        const y = rnd() * h;
        g.strokeStyle = rnd() < 0.5 ? `rgba(255,255,255,${0.05 + rnd() * 0.12})` : `rgba(90,98,108,${0.04 + rnd() * 0.08})`;
        g.lineWidth = 0.5 + rnd();
        g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + (rnd() - 0.5) * 1.5); g.stroke();
      }
    }, false);
  }

  function getVoidBackdropTexture(top, bottom) {
    return makeCanvasTex('void_bg_' + top + '_' + bottom, 16, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, top);
      gr.addColorStop(1, bottom);
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }, false);
  }

  // Remap a scanned albedo map's luminance onto a 3-stop palette (keeps every real pore/vein from the scan)
  function recolorMapTexture(tex, pal) {
    try {
      const img = tex.image;
      const W = img.width, H = img.height;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const id = g.getImageData(0, 0, W, H);
      const d = id.data;
      // luminance histogram -> 3%..97% percentile stretch
      const hist = new Uint32Array(256);
      for (let i = 0; i < d.length; i += 4) hist[(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) | 0]++;
      const total = d.length / 4;
      let acc = 0, lo = 0, hi = 255;
      for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > total * 0.03) { lo = i; break; } }
      acc = 0;
      for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > total * 0.03) { hi = i; break; } }
      const span = Math.max(1, hi - lo);
      const A = [(pal.dark >> 16) & 255, (pal.dark >> 8) & 255, pal.dark & 255];
      const B = [(pal.mid >> 16) & 255, (pal.mid >> 8) & 255, pal.mid & 255];
      const C = [(pal.light >> 16) & 255, (pal.light >> 8) & 255, pal.light & 255];
      for (let i = 0; i < d.length; i += 4) {
        let t = ((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) - lo) / span;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        let r, gg, b;
        if (t < 0.5) {
          const k = t / 0.5;
          r = A[0] + (B[0] - A[0]) * k; gg = A[1] + (B[1] - A[1]) * k; b = A[2] + (B[2] - A[2]) * k;
        } else {
          const k = (t - 0.5) / 0.5;
          r = B[0] + (C[0] - B[0]) * k; gg = B[1] + (C[1] - B[1]) * k; b = B[2] + (C[2] - B[2]) * k;
        }
        d[i] = r; d[i + 1] = gg; d[i + 2] = b;
      }
      g.putImageData(id, 0, 0);
      const nt = new THREE.CanvasTexture(c);
      nt.flipY = tex.flipY;
      nt.encoding = tex.encoding;
      nt.wrapS = tex.wrapS;
      nt.wrapT = tex.wrapT;
      nt.anisotropy = 4;
      return nt;
    } catch (e) {
      console.warn('recolor failed', e);
      return tex;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════
  // REAL GLTF ASSET LOADER + NORMALIZATION + EXACT TRIANGLE OCCUPANCY BAKER
  // ═══════════════════════════════════════════════════════════════════════
  const loadedModels = new Map();     // id -> { templateGroup, bakedGeo, material, size: [sx,sy,sz], bbox, occ }
  const loadingPromises = new Map();
  let cuttingBoardAsset = null;
  let cuttingBoardPromise = null;
  const loadListeners = new Set();

  function onModelLoaded(cb) {
    loadListeners.add(cb);
    return () => loadListeners.delete(cb);
  }

  function notifyLoaded(id) {
    loadListeners.forEach((fn) => { try { fn(id); } catch (_) {} });
  }

  // Extract single normalized BufferGeometry (position + normal + uv) from a GLTF root
  function bakeNormalizedGeometry(root) {
    root.updateMatrixWorld(true);
    const posArr = [];
    const normArr = [];
    const uvArr = [];
    let primaryMat = null;

    const normalMat = new THREE.Matrix3();
    const v = new THREE.Vector3();
    const n = new THREE.Vector3();

    root.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;
      if (!primaryMat) primaryMat = Array.isArray(child.material) ? child.material[0] : child.material;

      const geo = child.geometry;
      const pos = geo.attributes.position;
      const norm = geo.attributes.normal;
      const uv = geo.attributes.uv;
      const idx = geo.index;
      if (!pos) return;

      normalMat.getNormalMatrix(child.matrixWorld);
      const count = idx ? idx.count : pos.count;
      for (let i = 0; i < count; i++) {
        const vi = idx ? idx.getX(i) : i;
        v.fromBufferAttribute(pos, vi).applyMatrix4(child.matrixWorld);
        posArr.push(v.x, v.y, v.z);
        if (norm) {
          n.fromBufferAttribute(norm, vi).applyMatrix3(normalMat).normalize();
          normArr.push(n.x, n.y, n.z);
        } else {
          normArr.push(0, 1, 0);
        }
        if (uv) {
          uvArr.push(uv.getX(vi), uv.getY(vi));
        } else {
          uvArr.push(0.5, 0.5);
        }
      }
    });

    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
    merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    merged.computeBoundingBox();
    return { geometry: merged, material: primaryMat };
  }

  // Bake exact 3D occupancy grid (NX x NY x NZ) from real triangle mesh using Y-column ray-interval rasterization!
  // Plus sample the real diffuse texture color for surface voxels!
  function bakeMeshOccupancy(geo, material, objDef) {
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    const minX = bb.min.x, maxX = bb.max.x;
    const minY = bb.min.y, maxY = bb.max.y;
    const minZ = bb.min.z, maxZ = bb.max.z;
    const sx = Math.max(0.01, maxX - minX);
    const sy = Math.max(0.01, maxY - minY);
    const sz = Math.max(0.01, maxZ - minZ);

    // Sample diffuse texture pixels onto an offscreen canvas if available
    let texPixels = null, texW = 0, texH = 0;
    if (material && material.map && material.map.image) {
      try {
        const img = material.map.image;
        texW = Math.min(256, img.width || 256);
        texH = Math.min(256, img.height || 256);
        const c = document.createElement('canvas');
        c.width = texW; c.height = texH;
        const g = c.getContext('2d');
        g.drawImage(img, 0, 0, texW, texH);
        texPixels = g.getImageData(0, 0, texW, texH).data;
      } catch (_) {}
    }

    const GX = 64, GY = 48, GZ = 64;
    const minYMap = new Float32Array(GX * GZ).fill(Infinity);
    const maxYMap = new Float32Array(GX * GZ).fill(-Infinity);
    const surfCol = new Uint32Array(GX * GZ);

    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    const triCount = Math.floor(pos.count / 3);

    function sampleTexHex(u, v) {
      if (!texPixels) return objDef.tintColor || 0x4b8a3a;
      const uu = ((u % 1) + 1) % 1;
      const vv = ((v % 1) + 1) % 1;
      const px = Math.min(texW - 1, Math.floor(uu * texW));
      const py = Math.min(texH - 1, Math.floor(vv * texH));
      const idx = (py * texW + px) * 4;
      let r = texPixels[idx], g = texPixels[idx + 1], b = texPixels[idx + 2];
      if (objDef.tintColor) {
        const tr = (objDef.tintColor >> 16) & 255;
        const tg = (objDef.tintColor >> 8) & 255;
        const tb = objDef.tintColor & 255;
        r = Math.round((r * tr) / 255);
        g = Math.round((g * tg) / 255);
        b = Math.round((b * tb) / 255);
      }
      return (r << 16) | (g << 8) | b;
    }

    function splat(cell, py, pu, pv) {
      if (py < minYMap[cell]) minYMap[cell] = py;
      if (py > maxYMap[cell]) {
        maxYMap[cell] = py;
        surfCol[cell] = sampleTexHex(pu, pv);
      }
    }

    // Exact 2D rasterization of every triangle onto XZ column centres (+ vertex splats for sliver triangles)
    const cw = sx / GX, cd = sz / GZ;
    for (let t = 0; t < triCount; t++) {
      const i0 = t * 3, i1 = i0 + 1, i2 = i0 + 2;
      const x0 = pos.getX(i0), y0 = pos.getY(i0), z0 = pos.getZ(i0);
      const x1 = pos.getX(i1), y1 = pos.getY(i1), z1 = pos.getZ(i1);
      const x2 = pos.getX(i2), y2 = pos.getY(i2), z2 = pos.getZ(i2);
      const u0 = uv ? uv.getX(i0) : 0.5, v0 = uv ? uv.getY(i0) : 0.5;
      const u1 = uv ? uv.getX(i1) : 0.5, v1 = uv ? uv.getY(i1) : 0.5;
      const u2 = uv ? uv.getX(i2) : 0.5, v2 = uv ? uv.getY(i2) : 0.5;

      const ixA = Math.max(0, Math.floor((Math.min(x0, x1, x2) - minX) / cw - 0.5));
      const ixB = Math.min(GX - 1, Math.ceil((Math.max(x0, x1, x2) - minX) / cw - 0.5));
      const izA = Math.max(0, Math.floor((Math.min(z0, z1, z2) - minZ) / cd - 0.5));
      const izB = Math.min(GZ - 1, Math.ceil((Math.max(z0, z1, z2) - minZ) / cd - 0.5));
      const den = (z1 - z2) * (x0 - x2) + (x2 - x1) * (z0 - z2);
      if (Math.abs(den) > 1e-12) {
        for (let iz = izA; iz <= izB; iz++) {
          const pz = minZ + (iz + 0.5) * cd;
          for (let ix = ixA; ix <= ixB; ix++) {
            const px = minX + (ix + 0.5) * cw;
            const a = ((z1 - z2) * (px - x2) + (x2 - x1) * (pz - z2)) / den;
            const b = ((z2 - z0) * (px - x2) + (x0 - x2) * (pz - z2)) / den;
            const c = 1 - a - b;
            if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue;
            splat(iz * GX + ix, a * y0 + b * y1 + c * y2, a * u0 + b * u1 + c * u2, a * v0 + b * v1 + c * v2);
          }
        }
      }
      const vp = [[x0, y0, z0, u0, v0], [x1, y1, z1, u1, v1], [x2, y2, z2, u2, v2]];
      for (let p = 0; p < 3; p++) {
        const [px, py, pz, pu, pv] = vp[p];
        const ix = Math.max(0, Math.min(GX - 1, Math.floor(((px - minX) / sx) * GX)));
        const iz = Math.max(0, Math.min(GZ - 1, Math.floor(((pz - minZ) / sz) * GZ)));
        splat(iz * GX + ix, py, pu, pv);
      }
    }

    // Fill 1-cell micro-holes via neighbor median so silhouette is watertight
    const minY2 = new Float32Array(minYMap);
    const maxY2 = new Float32Array(maxYMap);
    for (let iz = 1; iz < GZ - 1; iz++) {
      for (let ix = 1; ix < GX - 1; ix++) {
        const c = iz * GX + ix;
        if (minYMap[c] > maxYMap[c]) {
          const n1 = c - 1, n2 = c + 1, n3 = c - GX, n4 = c + GX;
          let cnt = 0, lo = 0, hi = 0, col = 0;
          for (const nb of [n1, n2, n3, n4]) {
            if (minYMap[nb] <= maxYMap[nb]) {
              lo += minYMap[nb]; hi += maxYMap[nb]; col = surfCol[nb]; cnt++;
            }
          }
          if (cnt >= 3) {
            minY2[c] = lo / cnt;
            maxY2[c] = hi / cnt;
            surfCol[c] = col;
          }
        }
      }
    }

    return {
      GX, GY, GZ,
      minX, maxX, minY, maxY, minZ, maxZ, sx, sy, sz,
      minYMap: minY2,
      maxYMap: maxY2,
      surfCol,
      insideWorld(x, y, z) {
        const ix = Math.floor(((x - minX) / sx) * GX);
        const iz = Math.floor(((z - minZ) / sz) * GZ);
        if (ix < 0 || ix >= GX || iz < 0 || iz >= GZ) return false;
        const c = iz * GX + ix;
        if (minY2[c] > maxY2[c]) return false;
        return y >= minY2[c] - 0.005 && y <= maxY2[c] + 0.005;
      },
      sampleColorWorld(x, y, z) {
        const ix = Math.max(0, Math.min(GX - 1, Math.floor(((x - minX) / sx) * GX)));
        const iz = Math.max(0, Math.min(GZ - 1, Math.floor(((z - minZ) / sz) * GZ)));
        const c = iz * GX + ix;
        const lo = minY2[c], hi = maxY2[c];
        const nearTopBot = (hi - y < sy * 0.14) || (y - lo < sy * 0.12);
        const nx = ((x - minX) / sx) * 2 - 1;
        const ny = ((y - minY) / sy) * 2 - 1;
        const nz = ((z - minZ) / sz) * 2 - 1;
        const radialEdge = (Math.hypot(nx, nz) > 0.84) || nearTopBot;
        if (radialEdge && surfCol[c]) return surfCol[c];
        return objDef.sampleInterior(nx, ny, nz);
      },
      // Interior flesh colour only (never the skin) – used for the inner faces of diced cubes
      sampleFleshWorld(x, y, z) {
        const nx = ((x - minX) / sx) * 2 - 1;
        const ny = ((y - minY) / sy) * 2 - 1;
        const nz = ((z - minZ) / sz) * 2 - 1;
        return objDef.sampleInterior(nx, ny, nz);
      },
      // Real scanned skin colour of the column (falls back to the object's skin colour)
      sampleSkinWorld(x, z) {
        const ix = Math.max(0, Math.min(GX - 1, Math.floor(((x - minX) / sx) * GX)));
        const iz = Math.max(0, Math.min(GZ - 1, Math.floor(((z - minZ) / sz) * GZ)));
        return objDef.skinColor || surfCol[iz * GX + ix] || 0x335522;
      },
      // Sample XZ bounds of a Z slice for building exact cross-section cap silhouette!
      getSliceContour(zWorld) {
        const iz = Math.max(0, Math.min(GZ - 1, Math.floor(((zWorld - minZ) / sz) * GZ)));
        const upper = [], lower = [];
        for (let ix = 0; ix < GX; ix++) {
          const c = iz * GX + ix;
          if (minY2[c] <= maxY2[c]) {
            const x = minX + ((ix + 0.5) / GX) * sx;
            upper.push([x, maxY2[c]]);
            lower.push([x, minY2[c]]);
          }
        }
        if (upper.length < 2) return null;
        return upper.concat(lower.reverse());
      },
    };
  }

  function loadModel3D(id) {
    const objDef = OBJECT_MAP[id] || OBJECTS_3D[0];
    if (loadedModels.has(objDef.id)) return Promise.resolve(loadedModels.get(objDef.id));
    if (loadingPromises.has(objDef.id)) return loadingPromises.get(objDef.id);

    const p = (async () => {
      if (!THREE.GLTFLoader) return null;
      try {
        const res = await fetch(objDef.url);
        if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + objDef.url);
        const buf = await res.arrayBuffer();
        const basePath = objDef.url.slice(0, objDef.url.lastIndexOf('/') + 1);
        const loader = new THREE.GLTFLoader();

        const gltf = await new Promise((resolve, reject) => {
          loader.parse(buf, basePath, resolve, reject);
        });

        let target = gltf.scene;
        if (objDef.nodeName) {
          const found = gltf.scene.getObjectByName(objDef.nodeName);
          if (found) {
            const cloned = found.clone(true);
            cloned.position.set(0, 0, 0);
            const wrap = new THREE.Group();
            wrap.add(cloned);
            target = wrap;
          }
        }

        const holder = new THREE.Group();
        holder.add(target);
        holder.updateMatrixWorld(true);

        if (objDef.lieFlat) {
          const b0 = new THREE.Box3().setFromObject(holder);
          const sz0 = new THREE.Vector3();
          b0.getSize(sz0);
          if (sz0.y > sz0.x * 1.1 && sz0.y > sz0.z * 1.1) {
            target.rotation.z = -Math.PI / 2;
          } else if (sz0.z > sz0.x * 1.15) {
            target.rotation.y = Math.PI / 2;
          }
        }
        if (objDef.rotY) {
          target.rotation.y += objDef.rotY;
        }

        holder.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(holder);
        const dim = new THREE.Vector3();
        box.getSize(dim);

        const maxDim = Math.max(dim.x, dim.y, dim.z, 0.001);
        const scale = (objDef.targetSize || 2.5) / maxDim;
        target.scale.multiplyScalar(scale);
        holder.updateMatrixWorld(true);

        const box2 = new THREE.Box3().setFromObject(holder);
        const ctr2 = new THREE.Vector3();
        box2.getCenter(ctr2);
        target.position.x -= ctr2.x;
        target.position.z -= ctr2.z;
        target.position.y -= box2.min.y;
        holder.updateMatrixWorld(true);

        holder.traverse((ch) => {
          if (ch.isMesh) {
            ch.castShadow = true;
            ch.receiveShadow = true;
            const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
            mats.forEach((m) => {
              if (!m) return;
              if (objDef.recolor && m.map && m.map.image && !m.userData.trdRecolored) {
                m.map = recolorMapTexture(m.map, objDef.recolor);
                m.color = new THREE.Color(0xffffff);
                m.roughness = objDef.recolor.roughness ?? m.roughness;
                if (m.roughnessMap) m.roughness = Math.min(1, (objDef.recolor.roughness ?? 0.5) * 1.25);
                m.userData.trdRecolored = true;
                m.needsUpdate = true;
              } else if (objDef.tintColor) {
                m.color = new THREE.Color(objDef.tintColor);
                m.roughness = Math.min(m.roughness ?? 0.5, 0.34);
              }
              m.envMapIntensity = 0.8;
            });
          }
        });

        const baked = bakeNormalizedGeometry(holder);
        const occ = bakeMeshOccupancy(baked.geometry, baked.material, objDef);
        const entry = {
          id: objDef.id,
          objDef,
          geometry: baked.geometry,
          baseMaterial: baked.material,
          occ,
          size: [occ.sx, occ.sy, occ.sz],
          bbox: baked.geometry.boundingBox.clone(),
        };
        loadedModels.set(objDef.id, entry);
        notifyLoaded(objDef.id);
        return entry;
      } catch (err) {
        console.warn('GLTF load failed for', objDef.id, err);
        loadingPromises.delete(objDef.id);
        return null;
      }
    })();

    loadingPromises.set(objDef.id, p);
    return p;
  }

  function loadCuttingBoard() {
    if (cuttingBoardAsset) return Promise.resolve(cuttingBoardAsset);
    if (cuttingBoardPromise) return cuttingBoardPromise;
    cuttingBoardPromise = new Promise((resolve) => {
      if (!THREE.GLTFLoader) return resolve(null);
      const loader = new THREE.GLTFLoader();
      loader.load(
        'assets/models/wooden_cutting_board/wooden_cutting_board_1k.gltf',
        (gltf) => {
          const root = gltf.scene;
          const b = new THREE.Box3().setFromObject(root);
          const d = new THREE.Vector3();
          const c = new THREE.Vector3();
          b.getSize(d);
          b.getCenter(c);
          if (d.z > d.x) root.rotation.y = Math.PI / 2;
          root.updateMatrixWorld(true);
          const b2 = new THREE.Box3().setFromObject(root);
          b2.getSize(d);
          b2.getCenter(c);
          const scaleX = 6.2 / Math.max(0.01, d.x);
          const scaleZ = 3.9 / Math.max(0.01, d.z);
          const s = Math.min(scaleX, scaleZ) * 1.05;
          root.scale.set(s, s * 1.05, s);
          root.updateMatrixWorld(true);
          const b3 = new THREE.Box3().setFromObject(root);
          b3.getCenter(c);
          root.position.set(-c.x, -b3.max.y, -c.z);
          root.traverse((ch) => {
            if (ch.isMesh) {
              ch.receiveShadow = true;
              ch.castShadow = true;
            }
          });
          cuttingBoardAsset = root;
          notifyLoaded('__board__');
          resolve(root);
        },
        undefined,
        () => resolve(null)
      );
    });
    return cuttingBoardPromise;
  }

  function getLoadedModelSync(id) {
    const objDef = OBJECT_MAP[id] || OBJECTS_3D[0];
    if (loadedModels.has(objDef.id)) return loadedModels.get(objDef.id);
    loadModel3D(objDef.id);
    return null;
  }

  async function ensureObjectLoaded(id) {
    await Promise.all([loadModel3D(id || 'avocado'), loadCuttingBoard()]);
    return loadedModels.get((OBJECT_MAP[id] || OBJECTS_3D[0]).id) || null;
  }

  // Kick off background preload of core food & everyday CC0 models
  setTimeout(() => {
    loadModel3D('avocado');
    loadModel3D('onion');
    loadModel3D('apple');
    loadModel3D('teacup');
    loadModel3D('boot');
  }, 60);

  // ═══════════════════════════════════════════════════════════════════════
  // GLSL CUT-LINE SHADER INJECTORS (Razor-Sharp Cut Seams on Real .glb!)
  // ═══════════════════════════════════════════════════════════════════════
  function cloneMaterialWithGridCuts(baseMat, uniforms) {
    const mat = baseMat ? baseMat.clone() : new THREE.MeshStandardMaterial({ color: 0x2a6620, roughness: 0.42 });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCutPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutPos = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vCutPos;
          uniform vec3 uBoxMin;
          uniform vec3 uBoxMax;
          uniform float uCutsX;
          uniform float uCutsY;
          uniform float uCutsZ;
          uniform float uTotalX;
          uniform float uTotalY;
          uniform float uTotalZ;
          uniform float uLineW;
          uniform vec3 uLineColor;
          `
        )
        .replace(
          '#include <dithering_fragment>',
          `
          vec3 uvw = clamp((vCutPos - uBoxMin) / max(vec3(0.001), uBoxMax - uBoxMin), 0.0, 1.0);
          float seamCore = 0.0;
          float seamRim = 0.0;
          // X cuts sweep from right (1.0) to left (0.0)
          if (uCutsX > 0.5 && uTotalX > 0.5) {
            float tx = (1.0 - uvw.x) * (uTotalX + 1.0);
            float idx = floor(tx + 0.5);
            if (idx >= 1.0 && idx <= uCutsX) {
              float d = abs(tx - idx) / (uTotalX + 1.0);
              seamCore = max(seamCore, 1.0 - smoothstep(uLineW * 0.18, uLineW * 0.58, d));
              seamRim  = max(seamRim,  1.0 - smoothstep(uLineW * 0.50, uLineW * 1.25, d));
            }
          }
          // Y cuts sweep from top (1.0) to bottom (0.0)
          if (uCutsY > 0.5 && uTotalY > 0.5) {
            float ty = (1.0 - uvw.y) * (uTotalY + 1.0);
            float idy = floor(ty + 0.5);
            if (idy >= 1.0 && idy <= uCutsY) {
              float d = abs(ty - idy) / (uTotalY + 1.0);
              seamCore = max(seamCore, 1.0 - smoothstep(uLineW * 0.18, uLineW * 0.58, d));
              seamRim  = max(seamRim,  1.0 - smoothstep(uLineW * 0.50, uLineW * 1.25, d));
            }
          }
          // Z cuts sweep from front (1.0) to back (0.0)
          if (uCutsZ > 0.5 && uTotalZ > 0.5) {
            float tz = (1.0 - uvw.z) * (uTotalZ + 1.0);
            float idz = floor(tz + 0.5);
            if (idz >= 1.0 && idz <= uCutsZ) {
              float d = abs(tz - idz) / (uTotalZ + 1.0);
              seamCore = max(seamCore, 1.0 - smoothstep(uLineW * 0.18, uLineW * 0.58, d));
              seamRim  = max(seamRim,  1.0 - smoothstep(uLineW * 0.50, uLineW * 1.25, d));
            }
          }
          // Crisp recessed hairline incision: subtle inner-flesh edge + dark razor groove in center
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uLineColor, seamRim * 0.58);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.02, 0.03, 0.015), seamCore * 0.72);
          #include <dithering_fragment>`
        );
    };
    mat.customProgramCacheKey = () => 'trd_grid_cuts_v2';
    mat.needsUpdate = true;
    return mat;
  }

  function cloneMaterialWithPlaneCuts(baseMat, uniforms) {
    const mat = baseMat ? baseMat.clone() : new THREE.MeshStandardMaterial({ color: 0x8b2252, roughness: 0.32 });
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCutPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCutPos = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vCutPos;
          uniform vec4 uPlanes[48];
          uniform int uPlaneCount;
          uniform vec3 uCenter;
          uniform float uLineW;
          uniform vec3 uLineColor;
          `
        )
        .replace(
          '#include <dithering_fragment>',
          `
          vec3 rel = vCutPos - uCenter;
          float seamCore = 0.0;
          float seamRim = 0.0;
          for (int i = 0; i < 48; i++) {
            if (i >= uPlaneCount) break;
            float d = abs(dot(rel, uPlanes[i].xyz) - uPlanes[i].w);
            seamCore = max(seamCore, 1.0 - smoothstep(uLineW * 0.16, uLineW * 0.45, d));
            seamRim  = max(seamRim,  1.0 - smoothstep(uLineW * 0.42, uLineW * 1.15, d));
          }
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uLineColor, seamRim * 0.72);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.04, 0.01, 0.02), seamCore * 0.65);
          #include <dithering_fragment>`
        );
    };
    mat.customProgramCacheKey = () => 'trd_plane_cuts_v2';
    mat.needsUpdate = true;
    return mat;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // REAL 3D TRIANGLE MESH PLANE SLICER (Produces Genuine 3D Halves & Wedges!)
  // ═══════════════════════════════════════════════════════════════════════
  function sliceGeometryByPlane(geometry, normal, offset, center) {
    // Splits non-indexed BufferGeometry into posGeo (side >= 0) and negGeo (side < 0),
    // PLUS builds flat triangulated cross-section caps on the exact cut plane!
    const posAttr = geometry.attributes.position;
    const normAttr = geometry.attributes.normal;
    const uvAttr = geometry.attributes.uv;
    if (!posAttr) return [null, null];

    const out = [
      { pos: [], norm: [], uv: [], capPos: [], capNorm: [], capUv: [] }, // positive side
      { pos: [], norm: [], uv: [], capPos: [], capNorm: [], capUv: [] }, // negative side
    ];
    const cutPoints = []; // intersection points on the cut plane for cap fan

    const nx = normal.x, ny = normal.y, nz = normal.z;
    const cx = center.x, cy = center.y, cz = center.z;

    // Build orthonormal 2D basis (uAxis, vAxis) on the cut plane for crisp cross-section UVs
    const up = Math.abs(ny) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const uAxis = new THREE.Vector3().crossVectors(up, normal).normalize();
    const vAxis = new THREE.Vector3().crossVectors(normal, uAxis).normalize();

    const triCount = Math.floor(posAttr.count / 3);
    const vP = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const vN = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const vU = [[0, 0], [0, 0], [0, 0]];
    const dist = [0, 0, 0];

    function pushVert(bucket, p, n, u) {
      bucket.pos.push(p[0], p[1], p[2]);
      bucket.norm.push(n[0], n[1], n[2]);
      bucket.uv.push(u[0], u[1]);
    }

    function lerp3(a, b, t) {
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
    }
    function lerp2(a, b, t) {
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }

    for (let t = 0; t < triCount; t++) {
      for (let k = 0; k < 3; k++) {
        const i = t * 3 + k;
        const px = posAttr.getX(i), py = posAttr.getY(i), pz = posAttr.getZ(i);
        vP[k][0] = px; vP[k][1] = py; vP[k][2] = pz;
        vN[k][0] = normAttr.getX(i); vN[k][1] = normAttr.getY(i); vN[k][2] = normAttr.getZ(i);
        vU[k][0] = uvAttr.getX(i); vU[k][1] = uvAttr.getY(i);
        dist[k] = (px - cx) * nx + (py - cy) * ny + (pz - cz) * nz - offset;
      }

      const p0 = dist[0] >= 0, p1 = dist[1] >= 0, p2 = dist[2] >= 0;
      const sum = (p0 ? 1 : 0) + (p1 ? 1 : 0) + (p2 ? 1 : 0);

      if (sum === 3) {
        for (let k = 0; k < 3; k++) pushVert(out[0], vP[k], vN[k], vU[k]);
      } else if (sum === 0) {
        for (let k = 0; k < 3; k++) pushVert(out[1], vP[k], vN[k], vU[k]);
      } else {
        // One vertex alone on side `loneSide`, two on opposite side
        let lone = 0;
        if (sum === 1) { lone = p0 ? 0 : (p1 ? 1 : 2); }
        else { lone = !p0 ? 0 : (!p1 ? 1 : 2); }
        const a = lone, b = (lone + 1) % 3, c = (lone + 2) % 3;
        const loneBucket = dist[a] >= 0 ? out[0] : out[1];
        const pairBucket = dist[a] >= 0 ? out[1] : out[0];

        const tAB = dist[a] / (dist[a] - dist[b]);
        const tAC = dist[a] / (dist[a] - dist[c]);
        const pAB = lerp3(vP[a], vP[b], tAB);
        const pAC = lerp3(vP[a], vP[c], tAC);
        const nAB = lerp3(vN[a], vN[b], tAB);
        const nAC = lerp3(vN[a], vN[c], tAC);
        const uAB = lerp2(vU[a], vU[b], tAB);
        const uAC = lerp2(vU[a], vU[c], tAC);

        // Lone triangle (a, pAB, pAC)
        pushVert(loneBucket, vP[a], vN[a], vU[a]);
        pushVert(loneBucket, pAB, nAB, uAB);
        pushVert(loneBucket, pAC, nAC, uAC);

        // Pair quad split into 2 triangles: (b, c, pAC) and (b, pAC, pAB)
        pushVert(pairBucket, vP[b], vN[b], vU[b]);
        pushVert(pairBucket, vP[c], vN[c], vU[c]);
        pushVert(pairBucket, pAC, nAC, uAC);
        pushVert(pairBucket, vP[b], vN[b], vU[b]);
        pushVert(pairBucket, pAC, nAC, uAC);
        pushVert(pairBucket, pAB, nAB, uAB);

        cutPoints.push([pAB, pAC]);
      }
    }

    // Build flat cross-section cap fan from cut segments (using centroid fan on plane)
    if (cutPoints.length >= 3) {
      let mx = 0, my = 0, mz = 0, cnt = 0;
      for (let i = 0; i < cutPoints.length; i++) {
        mx += cutPoints[i][0][0] + cutPoints[i][1][0];
        my += cutPoints[i][0][1] + cutPoints[i][1][1];
        mz += cutPoints[i][0][2] + cutPoints[i][1][2];
        cnt += 2;
      }
      mx /= cnt; my /= cnt; mz /= cnt;

      // Compute planar UV bounding radius for clean centered cross-section texture
      let maxR = 0.01;
      for (let i = 0; i < cutPoints.length; i++) {
        for (let k = 0; k < 2; k++) {
          const dx = cutPoints[i][k][0] - mx, dy = cutPoints[i][k][1] - my, dz = cutPoints[i][k][2] - mz;
          const u = dx * uAxis.x + dy * uAxis.y + dz * uAxis.z;
          const v = dx * vAxis.x + dy * vAxis.y + dz * vAxis.z;
          maxR = Math.max(maxR, Math.hypot(u, v));
        }
      }

      const toUV = (p) => {
        const dx = p[0] - mx, dy = p[1] - my, dz = p[2] - mz;
        const u = (dx * uAxis.x + dy * uAxis.y + dz * uAxis.z) / (maxR * 2.05) + 0.5;
        const v = (dx * vAxis.x + dy * vAxis.y + dz * vAxis.z) / (maxR * 2.05) + 0.5;
        return [u, v];
      };

      const mid = [mx, my, mz];
      const midUV = [0.5, 0.5];
      for (let i = 0; i < cutPoints.length; i++) {
        const a = cutPoints[i][0], b = cutPoints[i][1];
        // Ensure consistent winding relative to plane normal
        const ax = a[0] - mx, ay = a[1] - my, az = a[2] - mz;
        const bx = b[0] - mx, by = b[1] - my, bz = b[2] - mz;
        const crossDot = (ay * bz - az * by) * nx + (az * bx - ax * bz) * ny + (ax * by - ay * bx) * nz;
        const p1 = crossDot >= 0 ? a : b;
        const p2 = crossDot >= 0 ? b : a;
        const uv1 = toUV(p1), uv2 = toUV(p2);

        // Positive side cap faces -normal
        out[0].capPos.push(mid[0], mid[1], mid[2], p2[0], p2[1], p2[2], p1[0], p1[1], p1[2]);
        out[0].capNorm.push(-nx, -ny, -nz, -nx, -ny, -nz, -nx, -ny, -nz);
        out[0].capUv.push(midUV[0], midUV[1], uv2[0], uv2[1], uv1[0], uv1[1]);

        // Negative side cap faces +normal
        out[1].capPos.push(mid[0], mid[1], mid[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
        out[1].capNorm.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
        out[1].capUv.push(midUV[0], midUV[1], uv1[0], uv1[1], uv2[0], uv2[1]);
      }
    }

    return out.map((b) => {
      if (b.pos.length < 9) return null;
      const gOuter = new THREE.BufferGeometry();
      gOuter.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      gOuter.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
      gOuter.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      gOuter.computeBoundingBox();

      let gCap = null;
      if (b.capPos.length >= 9) {
        gCap = new THREE.BufferGeometry();
        gCap.setAttribute('position', new THREE.Float32BufferAttribute(b.capPos, 3));
        gCap.setAttribute('normal', new THREE.Float32BufferAttribute(b.capNorm, 3));
        gCap.setAttribute('uv', new THREE.Float32BufferAttribute(b.capUv, 2));
      }
      return { outer: gOuter, cap: gCap };
    });
  }

  // Recursively slice a real 3D mesh by N arbitrary planes into real solid 3D pieces!
  function sliceMeshByPlanes(baseGeometry, outerMat, interiorMat, planes, center, maxPieces = 24) {
    let pieces = [{ outer: baseGeometry, caps: [] }];
    for (let p = 0; p < planes.length; p++) {
      const pl = planes[p];
      const next = [];
      for (let i = 0; i < pieces.length; i++) {
        const piece = pieces[i];
        const [posRes, negRes] = sliceGeometryByPlane(piece.outer, pl.normal, pl.offset, center);
        // Also slice existing cap geometries so multi-cut wedges stay razor-clean!
        if (posRes) {
          const caps = [];
          for (const cGeo of piece.caps) {
            const [cp] = sliceGeometryByPlane(cGeo, pl.normal, pl.offset, center);
            if (cp && cp.outer) caps.push(cp.outer);
          }
          if (posRes.cap) caps.push(posRes.cap);
          next.push({ outer: posRes.outer, caps });
        }
        if (negRes) {
          const caps = [];
          for (const cGeo of piece.caps) {
            const [, cn] = sliceGeometryByPlane(cGeo, pl.normal, pl.offset, center);
            if (cn && cn.outer) caps.push(cn.outer);
          }
          if (negRes.cap) caps.push(negRes.cap);
          next.push({ outer: negRes.outer, caps });
        }
      }
      pieces = next;
      if (pieces.length >= maxPieces) break;
    }

    // Wrap each sliced piece into its own centered THREE.Group for real rigid-body physics!
    const results = [];
    for (const piece of pieces) {
      piece.outer.computeBoundingBox();
      const bb = piece.outer.boundingBox;
      if (!bb) continue;
      const c = new THREE.Vector3();
      bb.getCenter(c);
      const sz = new THREE.Vector3();
      bb.getSize(sz);
      if (sz.length() < 0.08) continue;

      // Translate geometries to piece local centroid so rotation looks 100% natural!
      piece.outer.translate(-c.x, -c.y, -c.z);
      const grp = new THREE.Group();
      const mOuter = new THREE.Mesh(piece.outer, outerMat);
      mOuter.castShadow = true;
      mOuter.receiveShadow = true;
      grp.add(mOuter);

      for (const cg of piece.caps) {
        cg.translate(-c.x, -c.y, -c.z);
        const mCap = new THREE.Mesh(cg, interiorMat);
        mCap.castShadow = true;
        mCap.receiveShadow = true;
        grp.add(mCap);
      }

      grp.position.copy(c);
      results.push({
        group: grp,
        centroid: c,
        halfH: Math.max(0.12, sz.y * 0.5),
        radius: Math.max(0.14, sz.length() * 0.35),
      });
    }
    return results;
  }

  function createRoundedBoardMesh(bw, bd, bh, withSlot) {
    const r = Math.min(0.26, bw * 0.05, bd * 0.08);
    const hw = bw * 0.5, hd = bd * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hw + r, -hd);
    shape.lineTo(hw - r, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
    shape.lineTo(hw, hd - r);
    shape.quadraticCurveTo(hw, hd, hw - r, hd);
    shape.lineTo(-hw + r, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
    shape.lineTo(-hw, -hd + r);
    shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

    if (withSlot) {
      const sx = hw - 0.36;
      const sw = 0.085, sh = 0.36, sr = 0.06;
      const hole = new THREE.Path();
      hole.moveTo(sx - sw + sr, -sh);
      hole.lineTo(sx + sw - sr, -sh);
      hole.quadraticCurveTo(sx + sw, -sh, sx + sw, -sh + sr);
      hole.lineTo(sx + sw, sh - sr);
      hole.quadraticCurveTo(sx + sw, sh, sx + sw - sr, sh);
      hole.lineTo(sx - sw + sr, sh);
      hole.quadraticCurveTo(sx - sw, sh, sx - sw, sh - sr);
      hole.lineTo(sx - sw, -sh + sr);
      hole.quadraticCurveTo(sx - sw, -sh, sx - sw + sr, -sh);
      shape.holes.push(hole);
    }

    const bevel = 0.032;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.06, bh - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: 0.028,
      bevelSegments: 3,
      curveSegments: 10,
    });
    // Rotate flat onto XZ so top surface lies cleanly at Y = 0
    geo.rotateX(-Math.PI / 2);
    geo.computeBoundingBox();
    geo.translate(0, -geo.boundingBox.max.y, 0);

    // Normalize UVs across full board dimensions so wood grain runs cleanly along X
    const pos = geo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + hw) / bw;
      uvs[i * 2 + 1] = (pos.getZ(i) + hd) / bd;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    const topMat = new THREE.MeshStandardMaterial({
      map: getWoodTexture(),
      roughness: 0.56,
      metalness: 0.02,
      envMapIntensity: 0.18,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      map: getBoardEdgeTexture(),
      roughness: 0.62,
      metalness: 0.02,
      envMapIntensity: 0.14,
    });
    const mesh = new THREE.Mesh(geo, [topMat, edgeMat]);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    return mesh;
  }

  // ═══════════════════════════════════════════════════════════════════════
  // STUDIO ENVIRONMENT + SLEEK RAZOR-THIN 3D CHEF KNIFE
  // ═══════════════════════════════════════════════════════════════════════
  function buildStudioEnvironment(scene, opts = {}) {
    const gl = getSharedRenderer();
    if (gl.envMap) scene.environment = gl.envMap;

    if (opts.voidGradient) {
      scene.background = getVoidBackdropTexture(opts.voidGradient[0], opts.voidGradient[1]);
      scene.fog = new THREE.Fog(opts.voidGradient[0], 11, 24);
    } else {
      scene.background = new THREE.Color(opts.bgColor || 0x101412);
      scene.fog = new THREE.Fog(opts.bgColor || 0x101412, 18, 42);
    }

    const hemi = new THREE.HemisphereLight(0xfff5e8, 0x20262b, 0.52);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ec, 1.85);
    key.position.set(opts.keyPos ? opts.keyPos[0] : -3.8, opts.keyPos ? opts.keyPos[1] : 9.8, opts.keyPos ? opts.keyPos[2] : 6.4);
    key.castShadow = true;
    key.shadow.mapSize.width = 2048;
    key.shadow.mapSize.height = 2048;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 28;
    const d = 5.4;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xdbeafe, 0.42);
    fill.position.set(6.5, 5.2, 4.0);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xbcd6ff, 0.48);
    rim.position.set(-5.0, 4.5, -6.0);
    scene.add(rim);

    // Matte dark kitchen counter (speckled slate/stone matching 01_avocado_cuts.mp4)
    const counterTex = getCounterTexture();
    counterTex.repeat.set(8, 8);
    const counter = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 34),
      opts.voidGradient
        ? new THREE.MeshStandardMaterial({ color: 0x221928, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.05 })
        : new THREE.MeshStandardMaterial({ map: counterTex, color: 0x76706b, roughness: 0.86, metalness: 0.03, envMapIntensity: 0.10 })
    );
    counter.rotation.x = -Math.PI / 2;
    counter.position.y = -(opts.boardH || 0.22);
    counter.receiveShadow = true;
    scene.add(counter);

    // Dark green-black brick kitchen backdrop (01_avocado_cuts.mp4)
    if (opts.withWall !== false) {
      const wallTex = getTileWallTexture();
      wallTex.repeat.set(3.2, 2.2);
      const wall = new THREE.Mesh(
        new THREE.PlaneGeometry(26, 18),
        new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.82, metalness: 0.03, envMapIntensity: 0.12 })
      );
      wall.position.set(0, 6.2, -5.8);
      scene.add(wall);
    }

    // Beveled Rounded Blonde-Beech Cutting Board
    const boardGroup = new THREE.Group();
    if (cuttingBoardAsset && opts.useRealBoard === true) {
      boardGroup.add(cuttingBoardAsset.clone(true));
    } else {
      const bw = opts.boardW || 6.0;
      const bd = opts.boardD || 3.9;
      const bh = opts.boardH || 0.22;
      const board = createRoundedBoardMesh(bw, bd, bh, opts.boardSlot !== false);
      boardGroup.add(board);
    }
    scene.add(boardGroup);
    return { boardGroup, key };
  }

  // Canonical Sleek Razor-Thin 3D Chef Knife:
  // - Cutting edge lies strictly on Y = 0 along X (blade edge faces -Y!)
  // - Blade center lies strictly on Z = 0 (thickness only 0.012 along Z!)
  // - Long slim brushed-steel blade spans X = -3.1 (heel) to X = +2.85 (tapered tip)
  // - Compact slim dark handle spans X = -3.15 to -4.25 (mostly stays off-frame so the sleek steel blade is the star!)
  function createChefKnife(opts = {}) {
    const g = new THREE.Group();
    const isGhost = !!opts.ghost;
    const bladeLenL = opts.bladeLenL ?? 3.1;
    const bladeLenR = opts.bladeLenR ?? 2.85;
    const bladeH = opts.bladeH ?? 0.42;

    const shape = new THREE.Shape();
    shape.moveTo(-bladeLenL, 0.0);
    shape.lineTo(bladeLenR - 0.95, 0.0);
    shape.quadraticCurveTo(bladeLenR - 0.25, 0.03, bladeLenR, bladeH * 0.72);
    shape.lineTo(bladeLenR, bladeH * 0.84);
    shape.lineTo(-bladeLenL, bladeH);
    shape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.012,
      bevelEnabled: !isGhost,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 12,
    });
    bladeGeo.translate(0, 0, -0.006);

    // Map UVs cleanly along blade length & height for brushed-steel sheen
    const pos = bladeGeo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    const spanX = bladeLenL + bladeLenR;
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) + bladeLenL) / spanX;
      uvs[i * 2 + 1] = pos.getY(i) / bladeH;
    }
    bladeGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

    const bladeMat = new THREE.MeshStandardMaterial({
      map: isGhost ? null : getBrushedSteelTexture(),
      color: isGhost ? 0xe5ecf4 : 0xf2f6fa,
      metalness: isGhost ? 0.55 : 0.92,
      roughness: isGhost ? 0.35 : 0.18,
      envMapIntensity: isGhost ? 0.6 : 1.15,
      transparent: isGhost,
      opacity: isGhost ? (opts.opacity ?? 0.18) : 1.0,
      depthWrite: !isGhost,
    });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = !isGhost;
    g.add(blade);

    if (!isGhost) {
      // Razor-honed mirror bevel edge right along Y = 0
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(spanX - 0.95, 0.016, 0.015),
        new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.98, roughness: 0.05, envMapIntensity: 1.4 })
      );
      edge.position.set((-bladeLenL + bladeLenR - 0.95) * 0.5, 0.008, 0);
      g.add(edge);
    }

    if (!opts.bladeOnly) {
      // Minimal slim bolster & compact dark ergonomic handle (never chunky!)
      const hMat = new THREE.MeshStandardMaterial({
        color: 0x261a14,
        roughness: 0.52,
        metalness: 0.08,
        transparent: isGhost,
        opacity: isGhost ? (opts.opacity ?? 0.14) : 1.0,
        depthWrite: !isGhost,
      });
      const bolster = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, bladeH * 0.62, 0.045),
        new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          metalness: 0.90,
          roughness: 0.22,
          transparent: isGhost,
          opacity: isGhost ? (opts.opacity ?? 0.14) : 1.0,
          depthWrite: !isGhost,
        })
      );
      bolster.position.set(-bladeLenL - 0.05, bladeH * 0.68, 0);
      g.add(bolster);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.19, 0.072), hMat);
      handle.position.set(-bladeLenL - 0.62, bladeH * 0.72, 0);
      handle.castShadow = !isGhost;
      g.add(handle);

      if (!isGhost) {
        const rivetGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.082, 10);
        rivetGeo.rotateX(Math.PI / 2);
        const rivetMat = new THREE.MeshStandardMaterial({ color: 0xd9b36c, metalness: 0.88, roughness: 0.24 });
        for (const rx of [-bladeLenL - 0.34, -bladeLenL - 0.64, -bladeLenL - 0.94]) {
          const rv = new THREE.Mesh(rivetGeo, rivetMat);
          rv.position.set(rx, bladeH * 0.72, 0);
          g.add(rv);
        }
      }
    }
    return g;
  }

  function setRenderSize(w, h) {
    if (!sharedGL) return;
    if (sharedGL.canvas.width !== w || sharedGL.canvas.height !== h) {
      sharedGL.canvas.width = w;
      sharedGL.canvas.height = h;
      sharedGL.renderer.setSize(w, h, false);
    }
  }

  window.TRD = window.TRD || {};
  window.TRD.THREE_STUDIO = {
    OBJECTS_3D,
    getObject3D(id) { return OBJECT_MAP[id] || OBJECTS_3D[0]; },
    getSharedRenderer,
    setRenderSize,
    buildStudioEnvironment,
    createChefKnife,
    getInteriorTexture,
    getWoodTexture,
    loadModel3D,
    loadCuttingBoard,
    getLoadedModelSync,
    ensureObjectLoaded,
    onModelLoaded,
    cloneMaterialWithGridCuts,
    cloneMaterialWithPlaneCuts,
    sliceGeometryByPlane,
    sliceMeshByPlanes,
  };
})();
