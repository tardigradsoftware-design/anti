// Kategori: Viral Fizik & Arena — Piksel Nesne Kesme (1 → 4.096 Piksel · Can You Guess?)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // 8 High-Resolution Vector-Drawn Hidden Subjects (Fruits + Everyday Objects!)
  const PIXEL_SUBJECTS = [
    {
      id: 'banana', name: 'Muz Salkımı',
      draw(g, S) {
        g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, S, S);
        // Bunch of 5 curved ripe yellow bananas with green stem & brown tips!
        const curves = [
          { ang: -0.22, dy: -16, len: 0.92, col: '#facc15' },
          { ang: -0.05, dy: -4,  len: 0.98, col: '#fde047' },
          { ang:  0.14, dy:  10, len: 1.00, col: '#eab308' },
          { ang:  0.34, dy:  22, len: 0.92, col: '#facc15' },
          { ang:  0.54, dy:  32, len: 0.80, col: '#ca8a04' },
        ];
        // Green stem crown at upper-left
        g.fillStyle = '#4d7c0f';
        g.beginPath(); g.ellipse(S * 0.24, S * 0.30, S * 0.08, S * 0.05, 0.5, 0, Math.PI * 2); g.fill();
        curves.forEach((b) => {
          g.save();
          g.translate(S * 0.26, S * 0.32 + b.dy);
          g.rotate(b.ang);
          g.fillStyle = b.col;
          g.beginPath();
          g.moveTo(0, -14);
          g.quadraticCurveTo(S * 0.32 * b.len, -44, S * 0.56 * b.len, 18);
          g.quadraticCurveTo(S * 0.28 * b.len, 16, 0, 14);
          g.closePath();
          g.fill();
          // Brown banana tip
          g.fillStyle = '#451a03';
          g.beginPath(); g.arc(S * 0.55 * b.len, 16, 8, 0, Math.PI * 2); g.fill();
          g.restore();
        });
      },
    },
    {
      id: 'watermelon', name: 'Karpuz Dilimi',
      draw(g, S) {
        g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, S, S);
        g.save(); g.translate(S * 0.5, S * 0.62);
        // Dark green rind arc
        g.fillStyle = '#15803d';
        g.beginPath(); g.arc(0, 0, S * 0.40, Math.PI, 0, true); g.closePath(); g.fill();
        // Crisp white pith
        g.fillStyle = '#ecfccb';
        g.beginPath(); g.arc(0, 0, S * 0.34, Math.PI, 0, true); g.closePath(); g.fill();
        // Juicy ruby red flesh
        g.fillStyle = '#f43f5e';
        g.beginPath(); g.arc(0, 0, S * 0.30, Math.PI, 0, true); g.closePath(); g.fill();
        // Black seeds
        g.fillStyle = '#18181b';
        [[-55, 42], [-22, 62], [18, 58], [52, 38], [-35, 22], [35, 22], [0, 32]].forEach(([x, y]) => {
          g.beginPath(); g.ellipse(x, y, 5, 9, 0.2, 0, Math.PI * 2); g.fill();
        });
        g.restore();
      },
    },
    {
      id: 'strawberry', name: 'Çilek',
      draw(g, S) {
        g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, S, S);
        g.fillStyle = '#e11d48';
        g.beginPath();
        g.moveTo(S * 0.5, S * 0.84);
        g.bezierCurveTo(S * 0.14, S * 0.62, S * 0.16, S * 0.24, S * 0.5, S * 0.26);
        g.bezierCurveTo(S * 0.84, S * 0.24, S * 0.86, S * 0.62, S * 0.5, S * 0.84);
        g.fill();
        // Green leafy crown
        g.fillStyle = '#16a34a';
        for (let i = -2; i <= 2; i++) {
          g.beginPath(); g.ellipse(S * 0.5 + i * 24, S * 0.25, 26, 12, i * 0.35, 0, Math.PI * 2); g.fill();
        }
        // Golden strawberry seeds
        g.fillStyle = '#fde047';
        for (let r = 0; r < 5; r++) {
          for (let c = -2; c <= 2; c++) {
            const x = S * 0.5 + c * (30 - r * 4);
            const y = S * 0.38 + r * 24;
            g.beginPath(); g.ellipse(x, y, 3, 5, 0, 0, Math.PI * 2); g.fill();
          }
        }
      },
    },
    {
      id: 'avocado', name: 'Avokado',
      draw(g, S) {
        g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, S, S);
        g.fillStyle = '#14532d';
        g.beginPath(); g.ellipse(S * 0.5, S * 0.56, S * 0.28, S * 0.34, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(S * 0.5, S * 0.32, S * 0.18, S * 0.20, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#bef264';
        g.beginPath(); g.ellipse(S * 0.5, S * 0.56, S * 0.23, S * 0.28, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(S * 0.5, S * 0.33, S * 0.14, S * 0.16, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#78350f';
        g.beginPath(); g.ellipse(S * 0.5, S * 0.60, S * 0.12, S * 0.14, 0, 0, Math.PI * 2); g.fill();
      },
    },
    {
      id: 'mug', name: 'Kahve Kupası',
      draw(g, S) {
        g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, S, S);
        g.strokeStyle = '#1d4ed8'; g.lineWidth = 24;
        g.beginPath(); g.arc(S * 0.72, S * 0.56, S * 0.14, -Math.PI / 2, Math.PI / 2); g.stroke();
        g.fillStyle = '#2563eb';
        g.beginPath(); g.roundRect(S * 0.24, S * 0.34, S * 0.46, S * 0.48, 22); g.fill();
        g.fillStyle = '#f59e0b';
        g.fillRect(S * 0.24, S * 0.34, S * 0.46, 16);
        // Steam wisps
        g.strokeStyle = '#94a3b8'; g.lineWidth = 10; g.lineCap = 'round';
        [0.38, 0.48, 0.58].forEach((x) => {
          g.beginPath(); g.moveTo(S * x, S * 0.28); g.quadraticCurveTo(S * (x - 0.04), S * 0.20, S * (x + 0.03), S * 0.14); g.stroke();
        });
      },
    },
    {
      id: 'slipper', name: 'Terlik',
      draw(g, S) {
        g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, S, S);
        g.save(); g.translate(S * 0.5, S * 0.52); g.rotate(-0.35);
        g.fillStyle = '#f97316';
        g.beginPath(); g.ellipse(0, 0, S * 0.38, S * 0.19, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#1e293b';
        g.beginPath(); g.ellipse(0, 0, S * 0.32, S * 0.14, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#ff6b4a';
        g.beginPath(); g.roundRect(-S * 0.08, -S * 0.18, S * 0.24, S * 0.36, 16); g.fill();
        g.restore();
      },
    },
    {
      id: 'soap', name: 'Sabun Kalıbı',
      draw(g, S) {
        g.fillStyle = '#f5f1e6'; g.fillRect(0, 0, S, S);
        g.fillStyle = '#f472b6';
        g.beginPath(); g.roundRect(S * 0.18, S * 0.30, S * 0.64, S * 0.42, 42); g.fill();
        g.strokeStyle = '#fbcfe8'; g.lineWidth = 12;
        g.beginPath(); g.roundRect(S * 0.24, S * 0.36, S * 0.52, S * 0.30, 30); g.stroke();
        // Soap bubbles
        g.fillStyle = '#38bdf8';
        [[0.78, 0.24, 24], [0.85, 0.34, 14], [0.22, 0.22, 18]].forEach(([x, y, r]) => {
          g.beginPath(); g.arc(S * x, S * y, r, 0, Math.PI * 2); g.fill();
        });
      },
    },
  ];

  window.TRD.PIXEL_SUBJECTS = PIXEL_SUBJECTS;

  function createSession(config, seed) {
    const rng = window.TRD.prng.create(seed);
    const subj = PIXEL_SUBJECTS.find((s) => s.id === config.pixelSubject) || PIXEL_SUBJECTS[0];

    // Pre-render high-res 256x256 source image of the hidden fruit/object!
    const SRC_S = 256;
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = SRC_S; srcCanvas.height = SRC_S;
    const sCtx = srcCanvas.getContext('2d');
    subj.draw(sCtx, SRC_S);
    const imgData = sCtx.getImageData(0, 0, SRC_S, SRC_S).data;

    // Sample average RGB color inside normalized box [u0..u1, v0..v1]
    function sampleAvgColor(u0, v0, u1, v1) {
      const x0 = Math.floor(u0 * SRC_S), x1 = Math.max(x0 + 1, Math.floor(u1 * SRC_S));
      const y0 = Math.floor(v0 * SRC_S), y1 = Math.max(y0 + 1, Math.floor(v1 * SRC_S));
      const step = Math.max(1, Math.floor((x1 - x0) / 4));
      let r = 0, g = 0, b = 0, cnt = 0;
      for (let y = y0; y < y1; y += step) {
        for (let x = x0; x < x1; x += step) {
          const idx = (y * SRC_S + x) * 4;
          r += imgData[idx]; g += imgData[idx + 1]; b += imgData[idx + 2];
          cnt++;
        }
      }
      if (!cnt) return '#f5f1e6';
      return `rgb(${Math.round(r / cnt)},${Math.round(g / cnt)},${Math.round(b / cnt)})`;
    }

    // Build ordered sequence of 126 alternating vertical & horizontal cuts (1 -> 4,096 pixels: 64x64!)
    const cuts = [];
    // Subdivision passes: 1->2, 2->4, 4->8, 8->16, 16->32, 32->64 along X then Y!
    for (let level = 0; level < 6; level++) {
      const count = 1 << level; // 1, 2, 4, 8, 16, 32
      for (let i = 0; i < count; i++) {
        cuts.push({ axis: 'v', pos: (i * 2 + 1) / (count * 2), level });
      }
      for (let i = 0; i < count; i++) {
        cuts.push({ axis: 'h', pos: (i * 2 + 1) / (count * 2), level });
      }
    }

    // Sorted active cut lines along X and Y (starts as [0, 1] -> 1 single giant tile!)
    let vLines = [0, 1];
    let hLines = [0, 1];
    let cutIdx = 0;
    let cutTimer = 0;
    let time = 0;
    let finished = false;
    let holdAfter = 0;
    let knifeAnim = { axis: 'v', pos: 0.5, progress: 0, active: false };

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const pace = Math.max(0.6, Math.min(1.8, config.pace || 1.0));
      time += dt;

      if (cutIdx < cuts.length) {
        const cur = cuts[cutIdx];
        // Slower dramatic cuts at start (0.42s), accelerating to hypnotic 0.08s rhythm by level 5!
        const cutDur = Math.max(0.085, 0.42 - cur.level * 0.068) / pace;
        cutTimer += dt;
        const u = Math.min(1, cutTimer / cutDur);
        knifeAnim = { axis: cur.axis, pos: cur.pos, progress: u, active: true };

        if (cutTimer >= cutDur) {
          cutTimer = 0;
          if (cur.axis === 'v') {
            vLines.push(cur.pos);
            vLines.sort((a, b) => a - b);
          } else {
            hLines.push(cur.pos);
            hLines.sort((a, b) => a - b);
          }
          cutIdx++;
          audio.push({
            type: 'piano',
            noteIdx: cutIdx % 14,
            octave: cur.level >= 4 ? 1.5 : 1,
            intensity: 0.65,
            variant: rng(),
          });
        }
      } else {
        knifeAnim.active = false;
        holdAfter += dt;
        if (holdAfter === dt) audio.push({ type: 'fanfare', intensity: 0.8 });
        if (holdAfter > 2.8) finished = true;
      }

      return audio;
    }

    function render(ctx, W, H, liveCfg) {
      const fmt = window.TRD.prng.formatNumberTR;
      ctx.save();

      // Overhead warm matte studio table (exact clean lighting from reference!)
      ctx.fillStyle = '#c8bfb5';
      ctx.fillRect(0, 0, W, 380);
      ctx.fillStyle = '#9f978e';
      ctx.fillRect(0, 380, W, H - 380);

      // Center Square 3D-Beveled Mosaic Tile Block
      const size = 820;
      const bx = (W - size) / 2;
      const by = 520;

      // Soft tabletop shadow under block
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.38)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetX = 18;
      ctx.shadowOffsetY = 26;
      ctx.fillStyle = '#e8e2d5';
      ctx.fillRect(bx, by, size, size);
      ctx.restore();

      // Draw every subdivided pixel tile with subtle 3D bevel + razor cut seam!
      const cols = vLines.length - 1;
      const rows = hLines.length - 1;
      const gap = cols >= 32 ? 1.2 : cols >= 16 ? 2.0 : 3.2;

      ctx.fillStyle = '#3d3832';
      ctx.fillRect(bx, by, size, size);

      for (let r = 0; r < rows; r++) {
        const v0 = hLines[r], v1 = hLines[r + 1];
        const ty = by + v0 * size + gap * 0.5;
        const th = (v1 - v0) * size - gap;
        for (let c = 0; c < cols; c++) {
          const u0 = vLines[c], u1 = vLines[c + 1];
          const tx = bx + u0 * size + gap * 0.5;
          const tw = (u1 - u0) * size - gap;
          ctx.fillStyle = sampleAvgColor(u0, v0, u1, v1);
          ctx.fillRect(tx, ty, Math.max(1, tw), Math.max(1, th));
          // Subtle top-left ceramic tile highlight
          if (tw > 10) {
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(tx, ty, tw, 2);
            ctx.fillStyle = 'rgba(0,0,0,0.14)';
            ctx.fillRect(tx, ty + th - 2, tw, 2);
          }
        }
      }

      // Sleek Overhead Steel Knife + Directional Shadow slicing along current axis!
      if (knifeAnim.active) {
        const sweep = Math.sin(knifeAnim.progress * Math.PI);
        ctx.save();
        if (knifeAnim.axis === 'v') {
          const kx = bx + knifeAnim.pos * size;
          // Crisp knife shadow on board
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(kx + 18, by - 40, 14, size + 90);
          // Steel blade spine
          const kg = ctx.createLinearGradient(kx - 7, 0, kx + 7, 0);
          kg.addColorStop(0, '#94a3b8'); kg.addColorStop(0.5, '#f8fafc'); kg.addColorStop(1, '#475569');
          ctx.fillStyle = kg;
          ctx.fillRect(kx - 7, by - 140 + sweep * 55, 14, size + 160);
          // Black ergonomic knife handle at top
          ctx.fillStyle = '#18181b';
          ctx.beginPath();
          ctx.roundRect(kx - 11, by - 270 + sweep * 55, 22, 145, 8);
          ctx.fill();
        } else {
          const ky = by + knifeAnim.pos * size;
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.fillRect(bx - 40, ky + 18, size + 90, 14);
          const kg = ctx.createLinearGradient(0, ky - 7, 0, ky + 7);
          kg.addColorStop(0, '#94a3b8'); kg.addColorStop(0.5, '#f8fafc'); kg.addColorStop(1, '#475569');
          ctx.fillStyle = kg;
          ctx.fillRect(bx - 120 + sweep * 55, ky - 7, size + 150, 14);
          ctx.fillStyle = '#18181b';
          ctx.beginPath();
          ctx.roundRect(bx - 255 + sweep * 55, ky - 11, 145, 22, 8);
          ctx.fill();
        }
        ctx.restore();
      }

      // Top Bold Outlined Question Header
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 74px "Inter", sans-serif';
      ctx.lineWidth = 14;
      ctx.strokeStyle = '#18181b';
      ctx.fillStyle = '#ffffff';
      const title = cutIdx >= cuts.length ? subj.name.toUpperCase() + '!' : 'NESNEYİ TAHMİN ET!';
      ctx.strokeText(title, W / 2, 235);
      ctx.fillText(title, W / 2, 235);

      // Bottom Live Cut & Pixel Count
      const pixels = cols * rows;
      ctx.font = '800 44px "Inter", sans-serif';
      ctx.lineWidth = 9;
      ctx.strokeText(`${fmt(cutIdx)} KESİM`, W / 2, 1485);
      ctx.fillText(`${fmt(cutIdx)} KESİM`, W / 2, 1485);

      ctx.font = '900 76px "Inter", sans-serif';
      ctx.lineWidth = 12;
      ctx.strokeText(`${fmt(pixels)} PİKSEL`, W / 2, 1568);
      ctx.fillText(`${fmt(pixels)} PİKSEL`, W / 2, 1568);

      const ch = (liveCfg.channelName || '').trim();
      if (ch) {
        ctx.font = '700 28px "Inter", sans-serif';
        ctx.fillStyle = 'rgba(24,24,27,0.55)';
        ctx.fillText(ch, W / 2, 1735);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished: () => finished,
      getStats: () => ({ time, label: `${subj.name} · ${cutIdx}/${cuts.length} kesim`, progress: Math.min(1, cutIdx / cuts.length) }),
      updateConfig(next) { Object.assign(config, next); },
      dispose() {},
    };
  }

  window.TRD.machines['pixel-guess'] = {
    id: 'pixel-guess',
    category: 'viral-oyunlar',
    name: 'Piksel Nesne Kesme (4.096)',
    badge: 'Viral',
    isCustom: true,
    usesPixelSubject: true,
    desc: 'Bıçak her kesimde pikseli ikiye katlar (1 → 4.096) — gizli meyve veya nesneyi tahmin et!',
    defaultQuestion: 'Nesneyi tahmin edebilir misin?',
    defaults: { pixelSubject: 'banana', pace: 1.0 },
    createSession,
  };
})();
