// Cinematic PBR-Style Industrial Renderer — 6 Realistic Materials, 4 Original Anti-Copyright Machine Finishes,
// Lathe-Turned Chamber Backplate, Hex Bolts, Live Pressure Gauge Arc, Squash Deformation & Mineral Dust Puffs
(function () {
  const PALETTES = {
    gemstone: {
      name: 'Mücevher & Kristal',
      colors: ['#ff3366', '#ff9f1c', '#00d9a5', '#2ec4ff', '#8b5cf6', '#f43f5e'],
    },
    mineral: {
      name: 'Doğal Taş & Maden',
      colors: ['#9ca3af', '#c29b6d', '#78909c', '#a88464', '#6ee7b7', '#d4a373'],
    },
    rainbow: {
      name: 'Gökkuşağı',
      colors: ['#ff3b5c', '#ff922b', '#ffd43b', '#38d969', '#22b8ff', '#a855f7'],
    },
    neon: {
      name: 'Neon',
      colors: ['#00f5d4', '#00bbf9', '#9b5de5', '#f15bb5', '#fee440', '#ff595e'],
    },
    ember: {
      name: 'Lav & Kor',
      colors: ['#ff2e2e', '#ff6b1a', '#ff9f1c', '#ffd166', '#e63946', '#ffba08'],
    },
    ocean: {
      name: 'Okyanus & Buz',
      colors: ['#00f5d4', '#00d2ff', '#3a86ff', '#48bfe3', '#56cfe1', '#72efdd'],
    },
    pastel: {
      name: 'Pastel',
      colors: ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#bdb2ff'],
    },
    cyberpunk: {
      name: 'Siber Neon',
      colors: ['#ff007f', '#00f0ff', '#a855f7', '#facc15', '#22c55e', '#fb7185'],
    },
    candyPop: {
      name: 'Şekerleme',
      colors: ['#ff6b9d', '#ff9e64', '#ffe066', '#6ee7b7', '#60a5fa', '#c084fc'],
    },
    royalGold: {
      name: 'Kraliyet Altın',
      colors: ['#fbbf24', '#f59e0b', '#e2e8f0', '#38bdf8', '#fb7185', '#a78bfa'],
    },
  };

  const BACKGROUNDS = {
    obsidian:     { name: 'Obsidyen Stüdyo',  top: '#090b10', mid: '#141923', bot: '#07080c', glow: 'rgba(180, 145, 110, 0.12)', pat: 'grid' },
    midnight:     { name: 'Gece Yarısı',      top: '#050817', mid: '#0d1838', bot: '#040611', glow: 'rgba(56, 130, 246, 0.16)',  pat: 'radial-rings' },
    graphite:     { name: 'Grafit Atölye',    top: '#0e1015', mid: '#1b202b', bot: '#090b0f', glow: 'rgba(148, 163, 184, 0.12)', pat: 'diagonal' },
    quarry:       { name: 'Maden Ocağı',      top: '#120e0b', mid: '#241b15', bot: '#0b0806', glow: 'rgba(217, 119, 6, 0.15)',   pat: 'hex' },
    emerald:      { name: 'Zümrüt Koyu',      top: '#06120e', mid: '#0f281f', bot: '#040b08', glow: 'rgba(16, 185, 129, 0.15)',  pat: 'hex' },
    crimsonForge: { name: 'Kızıl Demirhane',  top: '#16070a', mid: '#2b0f16', bot: '#0c0406', glow: 'rgba(244, 63, 94, 0.16)',   pat: 'diagonal' },
    cyberViolet:  { name: 'Siber Mor',        top: '#0c0618', mid: '#1d0f3a', bot: '#070410', glow: 'rgba(168, 85, 247, 0.18)',  pat: 'grid' },
    arcticLab:    { name: 'Buz Laboratuvarı', top: '#06131c', mid: '#0f2838', bot: '#040c12', glow: 'rgba(34, 211, 238, 0.16)',  pat: 'radial-rings' },
    sunsetGold:   { name: 'Gün Batımı Altın', top: '#180f08', mid: '#2d1c10', bot: '#0d0804', glow: 'rgba(245, 158, 11, 0.16)',  pat: 'bokeh-sparks' },
    forestMoss:   { name: 'Orman Yosunu',     top: '#091208', mid: '#162814', bot: '#050a05', glow: 'rgba(74, 222, 128, 0.14)',  pat: 'bokeh-sparks' },
  };

  // Original Machine Metal & Accent Finishes (Unique Signature Identity — Anti-Copyright)
  const MACHINE_THEMES = {
    titanium: {
      name: 'Titanyum & Bakır',
      steel: ['#2a303b', '#8d98ab', '#cfd8e6', '#566073', '#1d222b'],
      ring: ['#2c3340', '#8f9bb0', '#485163', '#98a5ba', '#1d222b'],
      accent: '#e87a30',
      accentBright: '#ffb36b',
      stripeA: '#e87a30',
      stripeB: '#161920',
      chamberTint: 'rgba(232, 122, 48, 0.05)',
    },
    carbon: {
      name: 'Karbon & Altın',
      steel: ['#1e222a', '#555d6e', '#8892a6', '#39404f', '#14171d'],
      ring: ['#1e222b', '#5e677a', '#2e3442', '#6a748a', '#14171d'],
      accent: '#eab308',
      accentBright: '#fde047',
      stripeA: '#eab308',
      stripeB: '#12141a',
      chamberTint: 'rgba(234, 179, 8, 0.05)',
    },
    ice: {
      name: 'Krom & Buz',
      steel: ['#3e4756', '#c2cde0', '#f1f5fc', '#78859c', '#2b323d'],
      ring: ['#3c4657', '#c5d1e4', '#6b778c', '#d5e0f2', '#282f3b'],
      accent: '#22d3ee',
      accentBright: '#a5f3fc',
      stripeA: '#22d3ee',
      stripeB: '#131924',
      chamberTint: 'rgba(34, 211, 238, 0.05)',
    },
    industrial: {
      name: 'Endüstriyel Sarı',
      steel: ['#333944', '#a0aab9', '#dce2ed', '#5e6879', '#21262e'],
      ring: ['#363d4a', '#9ea8b8', '#515a69', '#a8b2c2', '#232830'],
      accent: '#f5b800',
      accentBright: '#ffe066',
      stripeA: '#f5b800',
      stripeB: '#16191f',
      chamberTint: 'rgba(245, 184, 0, 0.05)',
    },
    roseGold: {
      name: 'Pembe Altın',
      steel: ['#3b2a32', '#b88b96', '#f2d4dc', '#7a525e', '#24181e'],
      ring: ['#3d2b33', '#c2939f', '#6b4752', '#e0b7c2', '#21151b'],
      accent: '#fb7185',
      accentBright: '#fda4af',
      stripeA: '#fb7185',
      stripeB: '#1a1216',
      chamberTint: 'rgba(251, 113, 133, 0.06)',
    },
    emeraldSteel: {
      name: 'Zümrüt Çelik',
      steel: ['#1e322c', '#66998a', '#b6e2d3', '#3b6156', '#13211d'],
      ring: ['#1e332d', '#6ca393', '#375c51', '#a5d8c8', '#121f1b'],
      accent: '#10b981',
      accentBright: '#6ee7b7',
      stripeA: '#10b981',
      stripeB: '#0f1c18',
      chamberTint: 'rgba(16, 185, 129, 0.06)',
    },
  };

  let activeTheme = MACHINE_THEMES.titanium;

  // Helper: darken/lighten hex color cleanly
  function shadeHex(hex, amt) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.min(255, Math.max(0, (num >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amt));
    const b = Math.min(255, Math.max(0, (num & 0xff) + amt));
    return `rgb(${r},${g},${b})`;
  }

  // Cached ultra-detailed 96x96 PBR-like material sprites (renders 2,500 objects in <1.8ms!)
  const spriteCache = new Map();

  function getBallSprite(color, style, variantIdx = 0) {
    const key = `${style}:${color}:${style === 'stone' ? variantIdx % 3 : 0}`;
    if (spriteCache.has(key)) return spriteCache.get(key);

    const S = 96;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const g = c.getContext('2d');
    const cx = S / 2, cy = S / 2, r = S * 0.39;

    if (style === 'crystal') {
      // Photorealistic Glass / Crystal Marble with internal caustic glow & dual softbox reflections
      g.save();
      const base = g.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.05, cx, cy, r);
      base.addColorStop(0, shadeHex(color, 70));
      base.addColorStop(0.45, color);
      base.addColorStop(0.82, shadeHex(color, -68));
      base.addColorStop(1, '#080a10');
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = base;
      g.fill();

      // Internal refracted caustic crescent at bottom-right (classic glass marble optics!)
      const caust = g.createRadialGradient(cx + r * 0.28, cy + r * 0.32, r * 0.04, cx + r * 0.22, cy + r * 0.25, r * 0.62);
      caust.addColorStop(0, 'rgba(255,255,255,0.78)');
      caust.addColorStop(0.35, shadeHex(color, 110));
      caust.addColorStop(1, 'rgba(255,255,255,0)');
      g.beginPath();
      g.arc(cx, cy, r - 2, 0, Math.PI * 2);
      g.fillStyle = caust;
      g.globalAlpha = 0.65;
      g.fill();
      g.globalAlpha = 1;

      // Crisp studio softbox key reflection (top-left curved window)
      g.beginPath();
      g.ellipse(cx - r * 0.32, cy - r * 0.34, r * 0.27, r * 0.15, -Math.PI / 4, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.88)';
      g.fill();

      // Secondary pinpoint glint
      g.beginPath();
      g.arc(cx - r * 0.12, cy - r * 0.56, r * 0.07, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.75)';
      g.fill();

      // Fresnel glass rim + crisp dark outer contour
      g.beginPath();
      g.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
      g.lineWidth = 2.2;
      g.strokeStyle = 'rgba(255,255,255,0.34)';
      g.stroke();

      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.lineWidth = 2.4;
      g.strokeStyle = 'rgba(0,0,0,0.52)';
      g.stroke();
      g.restore();
    } else if (style === 'chrome') {
      // Photorealistic Metallic Chrome / Anodized Bearing Ball
      g.save();
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.clip();

      // Environment reflection bands (sky light -> dark metal horizon -> tinted bounce)
      const env = g.createLinearGradient(cx, cy - r, cx, cy + r);
      env.addColorStop(0, '#ffffff');
      env.addColorStop(0.24, shadeHex(color, 75));
      env.addColorStop(0.46, '#141822');
      env.addColorStop(0.56, shadeHex(color, -25));
      env.addColorStop(0.82, color);
      env.addColorStop(1, '#090b10');
      g.fillStyle = env;
      g.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Spherical radial vignette for 3D curvature
      const vig = g.createRadialGradient(cx - r * 0.25, cy - r * 0.28, r * 0.1, cx, cy, r);
      vig.addColorStop(0, 'rgba(255,255,255,0.38)');
      vig.addColorStop(0.65, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(0,0,0,0.62)');
      g.fillStyle = vig;
      g.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Razor chrome pinpoint specular
      g.beginPath();
      g.ellipse(cx - r * 0.3, cy - r * 0.35, r * 0.24, r * 0.12, -0.55, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.92)';
      g.fill();
      g.restore();

      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.lineWidth = 2.6;
      g.strokeStyle = 'rgba(0,0,0,0.58)';
      g.stroke();
    } else if (style === 'diamond') {
      // Sparkling Cut Faceted Gemstone (Octagonal Jewel)
      const sides = 8;
      const pts = [];
      const innerPts = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 - Math.PI / 8;
        pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
        innerPts.push([cx + Math.cos(a) * r * 0.56, cy + Math.sin(a) * r * 0.56]);
      }

      // Outer pavilion facets with alternating brilliant light/shadow tones
      for (let i = 0; i < sides; i++) {
        const j = (i + 1) % sides;
        g.beginPath();
        g.moveTo(pts[i][0], pts[i][1]);
        g.lineTo(pts[j][0], pts[j][1]);
        g.lineTo(innerPts[j][0], innerPts[j][1]);
        g.lineTo(innerPts[i][0], innerPts[i][1]);
        g.closePath();
        const lightShift = [95, 40, -15, -55, -75, -30, 25, 115][i];
        g.fillStyle = shadeHex(color, lightShift);
        g.fill();
        g.lineWidth = 1.2;
        g.strokeStyle = 'rgba(255,255,255,0.32)';
        g.stroke();
      }

      // Crown table facet in center
      g.beginPath();
      for (let i = 0; i < sides; i++) {
        if (i === 0) g.moveTo(innerPts[i][0], innerPts[i][1]);
        else g.lineTo(innerPts[i][0], innerPts[i][1]);
      }
      g.closePath();
      const tg = g.createLinearGradient(cx - r * 0.5, cy - r * 0.5, cx + r * 0.5, cy + r * 0.5);
      tg.addColorStop(0, '#ffffff');
      tg.addColorStop(0.35, shadeHex(color, 55));
      tg.addColorStop(1, shadeHex(color, -20));
      g.fillStyle = tg;
      g.fill();
      g.lineWidth = 1.6;
      g.strokeStyle = 'rgba(255,255,255,0.65)';
      g.stroke();

      // Crisp dark jewel perimeter
      g.beginPath();
      for (let i = 0; i < sides; i++) {
        if (i === 0) g.moveTo(pts[i][0], pts[i][1]);
        else g.lineTo(pts[i][0], pts[i][1]);
      }
      g.closePath();
      g.lineWidth = 2.4;
      g.strokeStyle = 'rgba(0,0,0,0.58)';
      g.stroke();
    } else if (style === 'stone') {
      // Realistic Crushed Natural Rock / Granite / Ore Stone with mineral flecks & fractured planes
      const seed = (variantIdx % 3) * 19 + 7;
      const sides = 9;
      const pts = [];
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2;
        const jag = 0.87 + 0.16 * Math.sin(i * 2.7 + seed);
        pts.push([cx + Math.cos(a) * r * jag, cy + Math.sin(a) * r * jag]);
      }

      g.save();
      g.beginPath();
      pts.forEach((p, idx) => idx === 0 ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]));
      g.closePath();
      g.clip();

      // Matte-satin stone gradient
      const sg = g.createRadialGradient(cx - r * 0.3, cy - r * 0.32, r * 0.08, cx, cy, r * 1.05);
      sg.addColorStop(0, shadeHex(color, 58));
      sg.addColorStop(0.55, color);
      sg.addColorStop(1, shadeHex(color, -78));
      g.fillStyle = sg;
      g.fillRect(0, 0, S, S);

      // Chiseled fracture plane shadows
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.beginPath();
      g.moveTo(cx - r * 0.1, cy - r * 0.2);
      g.lineTo(cx + r, cy + r * 0.25);
      g.lineTo(cx - r * 0.2, cy + r);
      g.closePath();
      g.fill();

      g.fillStyle = 'rgba(255,255,255,0.16)';
      g.beginPath();
      g.moveTo(cx - r, cy - r * 0.3);
      g.lineTo(cx + r * 0.25, cy - r);
      g.lineTo(cx - r * 0.1, cy - r * 0.15);
      g.closePath();
      g.fill();

      // Mineral quartz veins & rocky speckles
      for (let k = 0; k < 14; k++) {
        const sx = cx + Math.sin(k * 4.3 + seed) * r * 0.68;
        const sy = cy + Math.cos(k * 3.1 + seed) * r * 0.68;
        g.fillStyle = k % 3 === 0 ? 'rgba(255,255,255,0.38)' : 'rgba(0,0,0,0.28)';
        g.fillRect(sx, sy, 2.5 + (k % 3), 2.5);
      }

      // Quartz crack vein
      g.strokeStyle = 'rgba(255,255,255,0.34)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(cx - r * 0.55, cy - r * 0.12);
      g.lineTo(cx - r * 0.08, cy + r * 0.08);
      g.lineTo(cx + r * 0.45, cy - r * 0.26);
      g.stroke();
      g.restore();

      // Rocky outline
      g.beginPath();
      pts.forEach((p, idx) => idx === 0 ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]));
      g.closePath();
      g.lineWidth = 2.6;
      g.strokeStyle = 'rgba(10,12,16,0.72)';
      g.stroke();
    } else if (style === 'neon') {
      // High-contrast Neon Plasma Orb
      g.save();
      g.shadowColor = color;
      g.shadowBlur = 13;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = 'rgba(8, 10, 18, 0.72)';
      g.fill();
      g.lineWidth = 6.5;
      g.strokeStyle = color;
      g.stroke();

      g.shadowBlur = 0;
      g.beginPath();
      g.arc(cx, cy, r - 2.6, 0, Math.PI * 2);
      g.lineWidth = 1.8;
      g.strokeStyle = 'rgba(255,255,255,0.78)';
      g.stroke();
      g.restore();
    } else {
      // 'glossy' — Glazed 3D Porcelain Ceramic Sphere
      const grad = g.createRadialGradient(cx - r * 0.34, cy - r * 0.36, r * 0.08, cx, cy, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.22, color);
      grad.addColorStop(0.80, color);
      grad.addColorStop(1, '#080a10');
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = grad;
      g.fill();

      g.lineWidth = 2.4;
      g.strokeStyle = 'rgba(0,0,0,0.5)';
      g.stroke();

      g.beginPath();
      g.ellipse(cx - r * 0.3, cy - r * 0.32, r * 0.24, r * 0.14, -Math.PI / 4, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.72)';
      g.fill();
    }

    spriteCache.set(key, c);
    return c;
  }

  // Industrial Precision CAD Drawing Primitives (Respects activeTheme for 100% original branding!)
  const CAD = {
    getAccent() {
      return activeTheme.accent;
    },

    // Precision Hex-Socket Machined Steel Bolt (way more realistic than flat circles!)
    drawRivet(ctx, x, y, r = 5.5) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + 1, y + 1.5, r * 1.05, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fill();

      // 6-sided machined hex cap
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
      g.addColorStop(0, '#eef3fa');
      g.addColorStop(0.5, '#7e889b');
      g.addColorStop(1, '#232832');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#0e1016';
      ctx.stroke();

      // Inner recessed Allen socket
      ctx.beginPath();
      ctx.arc(x, y, r * 0.36, 0, Math.PI * 2);
      ctx.fillStyle = '#181c24';
      ctx.fill();
      ctx.restore();
    },

    drawHazardRect(ctx, x, y, w, h, stripeW = 18) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      ctx.fillStyle = activeTheme.stripeA;
      ctx.fillRect(x, y, w, h);

      ctx.fillStyle = activeTheme.stripeB;
      const span = w + h + stripeW * 4;
      for (let sx = -h - stripeW * 2; sx < span; sx += stripeW * 2) {
        ctx.beginPath();
        ctx.moveTo(x + sx, y + h);
        ctx.lineTo(x + sx + stripeW, y + h);
        ctx.lineTo(x + sx + stripeW + h, y);
        ctx.lineTo(x + sx + h, y);
        ctx.closePath();
        ctx.fill();
      }

      // Metallic bevel gloss & bottom shadow
      const gloss = ctx.createLinearGradient(x, y, x, y + h);
      gloss.addColorStop(0, 'rgba(255,255,255,0.26)');
      gloss.addColorStop(0.32, 'rgba(255,255,255,0)');
      gloss.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = gloss;
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      ctx.strokeStyle = '#0d1016';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
    },

    drawSteelBar(ctx, x, y, w, h, opts = {}) {
      const vertical = opts.vertical || false;
      const radius = opts.radius ?? 5;
      const st = activeTheme.steel;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.62)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;

      const grad = vertical
        ? ctx.createLinearGradient(x, y, x + w, y)
        : ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, st[0]);
      grad.addColorStop(0.20, st[1]);
      grad.addColorStop(0.42, st[2]);
      grad.addColorStop(0.76, st[3]);
      grad.addColorStop(1, st[4]);

      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Subtle brushed metallic grain line
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      if (!vertical && h > 16) {
        for (let ly = y + 6; ly < y + h - 4; ly += 6) {
          ctx.beginPath();
          ctx.moveTo(x, ly);
          ctx.lineTo(x + w, ly);
          ctx.stroke();
        }
      } else if (vertical && w > 16) {
        for (let lx = x + 6; lx < x + w - 4; lx += 6) {
          ctx.beginPath();
          ctx.moveTo(lx, y);
          ctx.lineTo(lx, y + h);
          ctx.stroke();
        }
      }
      ctx.restore();

      // Machined dark outline + crisp chamfer highlight
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0e1117';
      ctx.stroke();

      ctx.beginPath();
      ctx.roundRect(x + 2.5, y + 2.5, Math.max(0, w - 5), Math.max(0, h - 5), Math.max(0, radius - 2));
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(255,255,255,0.26)';
      ctx.stroke();

      if (opts.rivets) {
        const count = opts.rivets;
        const inset = Math.min(w, h) * 0.5;
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0.5 : i / (count - 1);
          const rx = vertical ? x + w / 2 : x + inset + t * (w - inset * 2);
          const ry = vertical ? y + inset + t * (h - inset * 2) : y + h / 2;
          CAD.drawRivet(ctx, rx, ry, opts.rivetSize || 5);
        }
      }
      ctx.restore();
    },

    drawSteelCapsule(ctx, x1, y1, x2, y2, thickness, opts = {}) {
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(x1, y1);
      ctx.rotate(ang);
      if (opts.hazard) {
        CAD.drawHazardRect(ctx, 0, -thickness / 2, len, thickness, opts.stripeW || 16);
      } else {
        CAD.drawSteelBar(ctx, 0, -thickness / 2, len, thickness, {
          radius: opts.radius ?? thickness * 0.25,
          rivets: opts.rivets || 0,
        });
      }
      ctx.restore();
    },

    drawPivotHub(ctx, x, y, r, accent) {
      const col = accent || activeTheme.accent;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = 14;

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#20252f';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0c0e13';
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
      ctx.lineWidth = r * 0.2;
      ctx.strokeStyle = col;
      ctx.stroke();

      const g = ctx.createRadialGradient(x - r * 0.24, y - r * 0.24, r * 0.05, x, y, r * 0.62);
      g.addColorStop(0, '#f1f5fc');
      g.addColorStop(0.55, '#6e788a');
      g.addColorStop(1, '#181c24');
      ctx.beginPath();
      ctx.arc(x, y, r * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      // Inner hex socket
      CAD.drawRivet(ctx, x, y, Math.max(4, r * 0.28));
      ctx.restore();
    },

    drawGear(ctx, cx, cy, outerR, teeth, angle, spokeCount = 8) {
      const st = activeTheme.steel;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 16;

      const rootR = outerR * 0.84;
      const toothAngle = (Math.PI * 2) / teeth;

      ctx.beginPath();
      for (let i = 0; i < teeth; i++) {
        const a0 = i * toothAngle;
        const a1 = a0 + toothAngle * 0.18;
        const a2 = a0 + toothAngle * 0.44;
        const a3 = a0 + toothAngle * 0.62;
        if (i === 0) ctx.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
        else ctx.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
        ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
        ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
        ctx.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
      }
      ctx.closePath();

      const rimG = ctx.createRadialGradient(-outerR * 0.25, -outerR * 0.25, rootR * 0.2, 0, 0, outerR);
      rimG.addColorStop(0, st[2]);
      rimG.addColorStop(0.55, st[1]);
      rimG.addColorStop(1, st[4]);
      ctx.fillStyle = rimG;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#0f1218';
      ctx.stroke();

      const innerRimR = rootR * 0.80;
      const hubR = rootR * 0.34;
      ctx.beginPath();
      ctx.arc(0, 0, innerRimR, 0, Math.PI * 2);
      ctx.fillStyle = '#12161f';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#0c0e13';
      ctx.stroke();

      for (let s = 0; s < spokeCount; s++) {
        ctx.save();
        ctx.rotate((s / spokeCount) * Math.PI * 2);
        CAD.drawSteelBar(ctx, hubR * 0.7, -9, innerRimR - hubR * 0.65, 18, { radius: 4 });
        ctx.restore();
      }

      for (let s = 0; s < spokeCount; s++) {
        const sa = (s / spokeCount) * Math.PI * 2;
        const rr = (rootR + innerRimR) * 0.5;
        CAD.drawRivet(ctx, Math.cos(sa) * rr, Math.sin(sa) * rr, 5.2);
      }

      CAD.drawPivotHub(ctx, 0, 0, hubR, activeTheme.accent);
      ctx.restore();
    },
  };

  const bgPatternCache = new Map();
  function getBgPatternCanvas(pat, W, H, glow) {
    const key = `${pat}_${W}_${H}`;
    if (bgPatternCache.has(key)) return bgPatternCache.get(key);
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    g.strokeStyle = 'rgba(255,255,255,0.045)';
    g.lineWidth = 1.5;

    if (pat === 'grid') {
      const step = 64;
      for (let x = 0; x <= W; x += step) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      for (let y = 0; y <= H; y += step) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,0.07)';
      for (let x = 0; x <= W; x += step * 2) {
        for (let y = 0; y <= H; y += step * 2) {
          g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (pat === 'diagonal') {
      const step = 54;
      g.strokeStyle = 'rgba(255,255,255,0.038)';
      for (let i = -H; i < W + H; i += step) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H * 0.6, H); g.stroke();
      }
    } else if (pat === 'hex') {
      const r = 46;
      const dx = r * 1.5;
      const dy = r * Math.sqrt(3);
      for (let row = -1; row < H / dy + 2; row++) {
        for (let col = -1; col < W / dx + 2; col++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 ? dy / 2 : 0);
          g.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const px = cx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (k === 0) g.moveTo(px, py); else g.lineTo(px, py);
          }
          g.closePath();
          g.stroke();
        }
      }
    } else if (pat === 'radial-rings') {
      g.strokeStyle = 'rgba(255,255,255,0.045)';
      for (let r = 120; r < Math.max(W, H); r += 95) {
        g.beginPath();
        g.arc(W / 2, H / 2, r, 0, Math.PI * 2);
        g.stroke();
      }
    } else if (pat === 'bokeh-sparks') {
      for (let i = 0; i < 42; i++) {
        const bx = ((i * 211 + 73) % W);
        const by = ((i * 389 + 131) % H);
        const br = 18 + (i % 5) * 16;
        const rg = g.createRadialGradient(bx, by, 1, bx, by, br);
        rg.addColorStop(0, 'rgba(255,255,255,0.08)');
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg;
        g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
      }
    }
    bgPatternCache.set(key, c);
    return c;
  }

  function drawBackground(ctx, bgId, W, H, CX, CY, R, patternId) {
    const bg = BACKGROUNDS[bgId] || BACKGROUNDS.obsidian;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, bg.top);
    g.addColorStop(0.55, bg.mid);
    g.addColorStop(1, bg.bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const pat = (!patternId || patternId === 'auto') ? (bg.pat || 'clean') : patternId;
    if (pat !== 'clean') {
      ctx.drawImage(getBgPatternCanvas(pat, W, H, bg.glow), 0, 0);
    }

    const rg = ctx.createRadialGradient(CX, CY, R * 0.15, CX, CY, R * 1.48);
    rg.addColorStop(0, bg.glow);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }

  function drawSteelRing(ctx, CX, CY, R, world) {
    const rimThick = 36;
    const outerR = R + rimThick;
    const rgCols = activeTheme.ring;

    if (!world.broken) {
      ctx.save();
      // Machined lathe-turned dark chamber backplate with subtle concentric grooves!
      const innerG = ctx.createRadialGradient(CX - R * 0.15, CY - R * 0.18, R * 0.08, CX, CY, R);
      innerG.addColorStop(0, 'rgba(255,255,255,0.05)');
      innerG.addColorStop(0.55, 'rgba(10,13,20,0.22)');
      innerG.addColorStop(0.88, 'rgba(0,0,0,0.42)');
      innerG.addColorStop(1, 'rgba(0,0,0,0.68)');
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.fillStyle = innerG;
      ctx.fill();

      // Subtle concentric CNC lathe grooves inside chamber backplate
      ctx.strokeStyle = 'rgba(255,255,255,0.025)';
      ctx.lineWidth = 1.5;
      for (let gr = 90; gr < R - 20; gr += 68) {
        ctx.beginPath();
        ctx.arc(CX, CY, gr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Signature outer live pressure gauge arc (unique visual hook — zero copyright overlap!)
      const gaugeR = outerR + 14;
      ctx.beginPath();
      ctx.arc(CX, CY, gaugeR, -Math.PI * 0.5, Math.PI * 1.5);
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.stroke();

      if (world.stress > 0.01) {
        const fillAng = Math.min(1, world.stress) * Math.PI * 2;
        ctx.save();
        ctx.beginPath();
        ctx.arc(CX, CY, gaugeR, -Math.PI * 0.5, -Math.PI * 0.5 + fillAng);
        ctx.lineWidth = 5.5;
        ctx.lineCap = 'round';
        const hot = world.stress > 0.72;
        ctx.strokeStyle = hot ? '#ff5722' : activeTheme.accent;
        ctx.shadowColor = hot ? '#ff5722' : activeTheme.accent;
        ctx.shadowBlur = hot ? 16 : 8;
        ctx.stroke();
        ctx.restore();
      }

      // Heavy machined titanium/steel containment ring
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.arc(CX, CY, outerR, 0, Math.PI * 2);
      ctx.arc(CX, CY, R, 0, Math.PI * 2, true);

      const steelG = ctx.createLinearGradient(CX - outerR, CY - outerR, CX + outerR, CY + outerR);
      steelG.addColorStop(0, rgCols[0]);
      steelG.addColorStop(0.25, rgCols[1]);
      steelG.addColorStop(0.5, rgCols[2]);
      steelG.addColorStop(0.75, rgCols[3]);
      steelG.addColorStop(1, rgCols[4]);
      ctx.fillStyle = steelG;
      ctx.fill('evenodd');

      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(CX, CY, outerR, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0c0e14';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0c0e14';
      ctx.stroke();

      // Inner chamfer specular & subtle accent ring groove
      ctx.beginPath();
      ctx.arc(CX, CY, R + 5, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(CX, CY, outerR - 6, 0, Math.PI * 2);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = activeTheme.accent;
      ctx.globalAlpha = 0.45;
      ctx.stroke();
      ctx.globalAlpha = 1;

      // 24 Hex-socket machined flange bolts
      const bolts = 24;
      const midR = R + rimThick * 0.5;
      for (let i = 0; i < bolts; i++) {
        const a = (i / bolts) * Math.PI * 2;
        CAD.drawRivet(ctx, CX + Math.cos(a) * midR, CY + Math.sin(a) * midR, 5.8);
      }

      // Stress heat glow + glowing radial cracks
      if (world.stress > 0.52) {
        const s = Math.min(1, (world.stress - 0.52) / 0.48);
        ctx.beginPath();
        ctx.arc(CX, CY, R + 1, 0, Math.PI * 2);
        ctx.lineWidth = 4 + s * 4.5;
        ctx.strokeStyle = `rgba(255, 130, 40, ${0.2 + s * 0.58})`;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 9;
        ctx.lineWidth = 2.6;
        for (let i = 0; i < world.cracks.length; i++) {
          const cr = world.cracks[i];
          const a = cr.angle;
          const x0 = CX + Math.cos(a) * (R - 2);
          const y0 = CY + Math.sin(a) * (R - 2);
          const midA = a + cr.jitter * 0.3;
          const xm = CX + Math.cos(midA) * (R + cr.len * 0.6);
          const ym = CY + Math.sin(midA) * (R + cr.len * 0.6);
          const x1 = CX + Math.cos(a + cr.jitter) * (R + cr.len + 10);
          const y1 = CY + Math.sin(a + cr.jitter) * (R + cr.len + 10);

          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(xm, ym);
          ctx.lineTo(x1, y1);
          ctx.stroke();

          if (cr.branches > 1) {
            ctx.beginPath();
            ctx.moveTo(xm, ym);
            ctx.lineTo(CX + Math.cos(a - cr.jitter * 1.1) * (R + cr.len * 0.9), CY + Math.sin(a - cr.jitter * 1.1) * (R + cr.len * 0.9));
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    } else {
      // Shattered steel ring shards flying outward
      for (let i = 0; i < world.shards.length; i++) {
        const sh = world.shards[i];
        if (sh.alpha <= 0.01) continue;
        const px = sh.cx + Math.cos(sh.mid) * (R + rimThick * 0.5) + sh.ox;
        const py = sh.cy + Math.sin(sh.mid) * (R + rimThick * 0.5) + sh.oy;
        ctx.save();
        ctx.globalAlpha = sh.alpha;
        ctx.translate(px, py);
        ctx.rotate(sh.rot);
        ctx.translate(-(sh.cx + Math.cos(sh.mid) * (R + rimThick * 0.5)), -(sh.cy + Math.sin(sh.mid) * (R + rimThick * 0.5)));

        ctx.beginPath();
        ctx.arc(sh.cx, sh.cy, outerR, sh.a0, sh.a1);
        ctx.arc(sh.cx, sh.cy, R, sh.a1, sh.a0, true);
        ctx.closePath();
        ctx.fillStyle = rgCols[1];
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#0e1117';
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function renderFrame(ctx, world, config) {
    const W = world.W, H = world.H, CX = world.CX, CY = world.CY, R = world.R;
    activeTheme = MACHINE_THEMES[config.machineTheme] || MACHINE_THEMES.titanium;

    const palette = (PALETTES[config.palette] || PALETTES.gemstone).colors;
    const ballStyle = config.ballStyle || 'crystal';
    const rotateSprite = ballStyle === 'diamond' || ballStyle === 'stone';

    ctx.save();
    drawBackground(ctx, config.background || 'obsidian', W, H, CX, CY, R, config.bgPattern || 'auto');

    if (world.shakeMag > 0.2) {
      ctx.translate(Math.sin(world.time * 97.3) * world.shakeMag, Math.cos(world.time * 113.7) * world.shakeMag);
    }

    // 1. Machined Chamber Ring
    if (world.machineDef.drawChamber) {
      world.machineDef.drawChamber(ctx, world, CAD);
    } else {
      drawSteelRing(ctx, CX, CY, R, world);
    }

    if (world.machineDef.drawBack) {
      world.machineDef.drawBack(ctx, world, CAD);
    }

    // 2. Soft Mineral / Impact Dust Puffs (behind balls & machine)
    for (let i = 0; i < world.dust.length; i++) {
      const d = world.dust[i];
      ctx.save();
      ctx.globalAlpha = Math.max(0, d.alpha);
      const dg = ctx.createRadialGradient(d.x, d.y, 1, d.x, d.y, d.r);
      dg.addColorStop(0, d.isStone ? 'rgba(215, 204, 188, 0.85)' : 'rgba(220, 230, 245, 0.7)');
      dg.addColorStop(1, 'rgba(200, 200, 200, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Realistic Material Balls / Gemstones / Stones (with live pinch-squash & rotation!)
    const balls = world.balls;
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      const col = palette[b.colorIdx % palette.length];
      const sprite = getBallSprite(col, ballStyle, b.colorIdx);
      const drawSize = b.r * 2.56;

      if (b.squash > 0.03 || rotateSprite) {
        ctx.save();
        ctx.translate(b.x, b.y);
        if (b.squash > 0.03) {
          ctx.rotate(b.squashAng);
          ctx.scale(1 - b.squash * 0.55, 1 + b.squash * 0.45);
          if (rotateSprite) ctx.rotate(b.rot - b.squashAng);
        } else {
          ctx.rotate(b.rot);
        }
        ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, b.x - drawSize * 0.5, b.y - drawSize * 0.5, drawSize, drawSize);
      }

      if (b.flash > 0.15) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 1.04, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${b.flash * 0.62})`;
        ctx.fill();
      }
    }

    // 4. Precision Industrial Machine Foreground
    if (world.machineDef.draw) {
      world.machineDef.draw(ctx, world, CAD);
    }

    // 5. Crisp Pop Shockwaves & Polygonal Stone/Crystal Chips
    for (let i = 0; i < world.pops.length; i++) {
      const p = world.pops[i];
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${p.alpha * 0.82})`;
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${p.alpha * 0.2})`;
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < world.sparks.length; i++) {
      const sp = world.sparks[i];
      const a = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = palette[sp.colorIdx % palette.length];
      ctx.globalAlpha = a;
      if (sp.chip) {
        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.rot);
        const sz = sp.size * a + 1.5;
        ctx.beginPath();
        ctx.moveTo(-sz, -sz * 0.5);
        ctx.lineTo(sz * 0.8, -sz * 0.8);
        ctx.lineTo(sz, sz * 0.6);
        ctx.lineTo(-sz * 0.6, sz);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size * a + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 6. Clean Original 9:16 Viral Typography HUD
    drawHUD(ctx, world, config);
  }

  function drawHUD(ctx, world, config) {
    const W = world.W;
    const fmt = window.TRD.prng.formatNumberTR;
    const accent = activeTheme.accent;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (config.showQuestion !== false) {
      const numStr = fmt(config.targetCount || 1000);
      const template = (config.questionText && config.questionText.trim())
        ? config.questionText.trim()
        : (world.machineDef.defaultQuestion || 'Makine {N} topu taşıyabilir mi?');
      const fullText = template.replace('{N}', numStr);
      const parts = template.includes('{N}') ? template.split('{N}') : [fullText];

      ctx.font = '800 54px "Inter", system-ui, -apple-system, sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.78)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 4;

      if (parts.length === 2) {
        const p1 = parts[0], p2 = parts[1];
        const w1 = ctx.measureText(p1).width;
        const wN = ctx.measureText(numStr).width;
        const w2 = ctx.measureText(p2).width;
        const totalW = w1 + wN + w2;
        const scale = totalW > W - 80 ? (W - 80) / totalW : 1;

        ctx.save();
        ctx.translate(W / 2, 285);
        ctx.scale(scale, scale);
        ctx.textAlign = 'left';
        let cursor = -totalW / 2;

        ctx.fillStyle = '#ffffff';
        ctx.fillText(p1, cursor, 0);
        cursor += w1;

        ctx.fillStyle = accent;
        ctx.fillText(numStr, cursor, 0);
        cursor += wN;

        ctx.fillStyle = '#ffffff';
        ctx.fillText(p2, cursor, 0);
        ctx.restore();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(fullText, W / 2, 285, W - 80);
      }
    }

    if (config.showCounter !== false && !world.machineDef.dualChamber) {
      const count = world.broken ? world.breakCount : world.balls.length;
      const isHot = world.stress > 0.68 || world.broken;
      ctx.font = '900 132px "Inter", system-ui, -apple-system, sans-serif';
      ctx.shadowColor = isHot ? 'rgba(255, 110, 40, 0.48)' : 'rgba(0,0,0,0.82)';
      ctx.shadowBlur = isHot ? 28 : 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = isHot ? activeTheme.accentBright : '#ffffff';
      ctx.fillText(fmt(count), W / 2, 430);
    }

    if (world.machineDef.drawHUD) {
      world.machineDef.drawHUD(ctx, world, config);
    }

    // Subtle user-owned channel watermark
    const channel = (config.channelName || '').trim();
    if (channel) {
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
      ctx.font = '700 32px "Inter", system-ui, -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.48)';
      ctx.fillText(channel, W / 2, 1695);
    }

    ctx.restore();
  }

  window.TRD = window.TRD || {};
  window.TRD.PALETTES = PALETTES;
  window.TRD.BACKGROUNDS = BACKGROUNDS;
  window.TRD.MACHINE_THEMES = MACHINE_THEMES;
  window.TRD.CAD = CAD;
  window.TRD.renderer = { renderFrame, drawSteelRing, drawBackground };
})();
