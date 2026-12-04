// Industrial CAD-Quality 1080x1920 Canvas Renderer + Cached Ball Sprites
(function () {
  const PALETTES = {
    rainbow: {
      name: 'Gökkuşağı',
      colors: ['#ff3b5c', '#ff922b', '#ffd43b', '#38d969', '#22b8ff', '#a855f7'],
    },
    candy: {
      name: 'Şeker',
      colors: ['#ff4d8d', '#ff8a5b', '#ffd166', '#4ade80', '#38bdf8', '#c084fc'],
    },
    neon: {
      name: 'Neon',
      colors: ['#00f5d4', '#00bbf9', '#9b5de5', '#f15bb5', '#fee440', '#ff595e'],
    },
    pastel: {
      name: 'Pastel',
      colors: ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#bdb2ff'],
    },
    sunset: {
      name: 'Gün Batımı',
      colors: ['#ff4e50', '#fc913a', '#f9d423', '#e1306c', '#ff6b6b', '#feca57'],
    },
    ocean: {
      name: 'Okyanus',
      colors: ['#00f5d4', '#00d2ff', '#3a86ff', '#48bfe3', '#56cfe1', '#72efdd'],
    },
    ember: {
      name: 'Kor',
      colors: ['#ff2e2e', '#ff6b1a', '#ff9f1c', '#ffd166', '#e63946', '#ffba08'],
    },
  };

  const BACKGROUNDS = {
    graphite: { name: 'Grafit', top: '#0c0e13', mid: '#171b24', bot: '#090b0f', glow: 'rgba(130, 150, 185, 0.10)' },
    midnight: { name: 'Gece Yarısı', top: '#050817', mid: '#0c1636', bot: '#040611', glow: 'rgba(56, 130, 246, 0.14)' },
    espresso: { name: 'Espresso', top: '#110c0a', mid: '#231814', bot: '#0b0806', glow: 'rgba(217, 119, 6, 0.11)' },
    forest:   { name: 'Orman', top: '#07110d', mid: '#10261d', bot: '#050b08', glow: 'rgba(16, 185, 129, 0.12)' },
    plum:     { name: 'Erik', top: '#110814', mid: '#24122b', bot: '#0a050c', glow: 'rgba(192, 132, 252, 0.12)' },
  };

  // Pre-rendered ball sprite cache for ultra-fast 2,500+ ball rendering at 60fps
  const spriteCache = new Map();

  function getBallSprite(color, style) {
    const key = `${style}:${color}`;
    if (spriteCache.has(key)) return spriteCache.get(key);

    const S = 84;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = S;
    const g = c.getContext('2d');
    const cx = S / 2, cy = S / 2, r = S * 0.39;

    if (style === 'neon') {
      // Splitworks-style hollow glowing neon ring with translucent dark core
      g.save();
      g.shadowColor = color;
      g.shadowBlur = 11;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = 'rgba(10, 12, 20, 0.62)';
      g.fill();
      g.lineWidth = 6.2;
      g.strokeStyle = color;
      g.stroke();

      // Inner bright hot rim
      g.shadowBlur = 0;
      g.beginPath();
      g.arc(cx, cy, r - 2.6, 0, Math.PI * 2);
      g.lineWidth = 1.6;
      g.strokeStyle = 'rgba(255,255,255,0.65)';
      g.stroke();
      g.restore();
    } else if (style === 'flat') {
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
      g.lineWidth = 3.2;
      g.strokeStyle = 'rgba(0,0,0,0.42)';
      g.stroke();
    } else {
      // 'glossy' — rich 3D shaded sphere with off-center specular & dark rim
      const grad = g.createRadialGradient(cx - r * 0.34, cy - r * 0.36, r * 0.08, cx, cy, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.24, color);
      grad.addColorStop(0.80, color);
      grad.addColorStop(1, '#090b10');

      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fillStyle = grad;
      g.fill();

      // Rim darkening
      g.lineWidth = 2.6;
      g.strokeStyle = 'rgba(0,0,0,0.48)';
      g.stroke();

      // Crisp specular highlight
      g.beginPath();
      g.ellipse(cx - r * 0.3, cy - r * 0.32, r * 0.23, r * 0.14, -Math.PI / 4, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,0.62)';
      g.fill();
    }

    spriteCache.set(key, c);
    return c;
  }

  // Industrial CAD Drawing Primitives exposed to every machine module
  const CAD = {
    drawRivet(ctx, x, y, r = 5.5) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + 1, y + 1.4, r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fill();

      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      g.addColorStop(0, '#f3f6fa');
      g.addColorStop(0.55, '#8a94a6');
      g.addColorStop(1, '#262b34');
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    },

    drawHazardRect(ctx, x, y, w, h, stripeW = 18) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();

      ctx.fillStyle = '#f4b41a';
      ctx.fillRect(x, y, w, h);

      ctx.fillStyle = '#171a20';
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

      // Subtle bevel overlay
      const gloss = ctx.createLinearGradient(x, y, x, y + h);
      gloss.addColorStop(0, 'rgba(255,255,255,0.22)');
      gloss.addColorStop(0.35, 'rgba(255,255,255,0)');
      gloss.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = gloss;
      ctx.fillRect(x, y, w, h);
      ctx.restore();

      ctx.strokeStyle = '#0e1015';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, w, h);
    },

    drawSteelBar(ctx, x, y, w, h, opts = {}) {
      const vertical = opts.vertical || false;
      const radius = opts.radius ?? 5;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 5;

      const grad = vertical
        ? ctx.createLinearGradient(x, y, x + w, y)
        : ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, '#363c47');
      grad.addColorStop(0.22, '#a7b0bf');
      grad.addColorStop(0.45, '#d7dde8');
      grad.addColorStop(0.75, '#646d7d');
      grad.addColorStop(1, '#252a33');

      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#11141a';
      ctx.stroke();

      // Inner specular highlight
      ctx.beginPath();
      ctx.roundRect(x + 2.5, y + 2.5, Math.max(0, w - 5), Math.max(0, h - 5), Math.max(0, radius - 2));
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(255,255,255,0.24)';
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

    drawPivotHub(ctx, x, y, r, accent = '#f5a623') {
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 12;

      // Outer dark steel collar
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#252a33';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#0c0e13';
      ctx.stroke();

      // Machined amber/gold ring
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.78, 0, Math.PI * 2);
      ctx.lineWidth = r * 0.22;
      ctx.strokeStyle = accent;
      ctx.stroke();

      // Brushed inner bearing cap
      const g = ctx.createRadialGradient(x - r * 0.22, y - r * 0.22, r * 0.05, x, y, r * 0.62);
      g.addColorStop(0, '#e5ebf5');
      g.addColorStop(0.55, '#6e7787');
      g.addColorStop(1, '#1d222b');
      ctx.beginPath();
      ctx.arc(x, y, r * 0.56, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();

      // Center bolt hole
      ctx.beginPath();
      ctx.arc(x, y, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#12151c';
      ctx.fill();
      ctx.restore();
    },

    drawGear(ctx, cx, cy, outerR, teeth, angle, spokeCount = 8) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 16;

      const rootR = outerR * 0.84;
      const toothAngle = (Math.PI * 2) / teeth;

      // Toothed silhouette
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
      rimG.addColorStop(0, '#cfd6e3');
      rimG.addColorStop(0.55, '#7c8596');
      rimG.addColorStop(1, '#2b313d');
      ctx.fillStyle = rimG;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#101319';
      ctx.stroke();

      // Cutout dark recessed wheel interior with spokes
      const innerRimR = rootR * 0.80;
      const hubR = rootR * 0.34;
      ctx.beginPath();
      ctx.arc(0, 0, innerRimR, 0, Math.PI * 2);
      ctx.fillStyle = '#141821';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#0c0e13';
      ctx.stroke();

      // Radial metallic spokes
      for (let s = 0; s < spokeCount; s++) {
        const sa = (s / spokeCount) * Math.PI * 2;
        ctx.save();
        ctx.rotate(sa);
        CAD.drawSteelBar(ctx, hubR * 0.7, -9, innerRimR - hubR * 0.65, 18, { radius: 4 });
        ctx.restore();
      }

      // Rivets on outer rim + amber bolts
      for (let s = 0; s < spokeCount; s++) {
        const sa = (s / spokeCount) * Math.PI * 2;
        const rr = (rootR + innerRimR) * 0.5;
        ctx.beginPath();
        ctx.arc(Math.cos(sa) * rr, Math.sin(sa) * rr, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#f5a623';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#111';
        ctx.stroke();
      }

      CAD.drawPivotHub(ctx, 0, 0, hubR, '#f5a623');
      ctx.restore();
    },
  };

  function drawBackground(ctx, bgId, W, H, CX, CY, R) {
    const bg = BACKGROUNDS[bgId] || BACKGROUNDS.midnight;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, bg.top);
    g.addColorStop(0.55, bg.mid);
    g.addColorStop(1, bg.bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle central radial glow behind steel ring
    const rg = ctx.createRadialGradient(CX, CY, R * 0.15, CX, CY, R * 1.45);
    rg.addColorStop(0, bg.glow);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  }

  function drawSteelRing(ctx, CX, CY, R, world) {
    const rimThick = 34;
    const outerR = R + rimThick;

    if (!world.broken) {
      // Chamber interior recessed metallic shadow
      ctx.save();
      const innerG = ctx.createRadialGradient(CX, CY - R * 0.12, R * 0.2, CX, CY, R);
      innerG.addColorStop(0, 'rgba(255,255,255,0.035)');
      innerG.addColorStop(0.82, 'rgba(0,0,0,0.18)');
      innerG.addColorStop(1, 'rgba(0,0,0,0.52)');
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.fillStyle = innerG;
      ctx.fill();

      // Brushed heavy metallic rim ring (even-odd path)
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.arc(CX, CY, outerR, 0, Math.PI * 2);
      ctx.arc(CX, CY, R, 0, Math.PI * 2, true);

      const steelG = ctx.createLinearGradient(CX - outerR, CY - outerR, CX + outerR, CY + outerR);
      steelG.addColorStop(0, '#3a414e');
      steelG.addColorStop(0.25, '#9ea8b8');
      steelG.addColorStop(0.5, '#515a69');
      steelG.addColorStop(0.75, '#a8b2c2');
      steelG.addColorStop(1, '#262b34');
      ctx.fillStyle = steelG;
      ctx.fill('evenodd');

      ctx.shadowBlur = 0;
      // Crisp dark outlines on inner & outer walls
      ctx.beginPath();
      ctx.arc(CX, CY, outerR, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0d1016';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0d1016';
      ctx.stroke();

      // Machined bevel groove
      ctx.beginPath();
      ctx.arc(CX, CY, R + 5, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.stroke();

      // 28 Steel rivets around rim
      const rivets = 28;
      const midR = R + rimThick * 0.5;
      for (let i = 0; i < rivets; i++) {
        const a = (i / rivets) * Math.PI * 2;
        CAD.drawRivet(ctx, CX + Math.cos(a) * midR, CY + Math.sin(a) * midR, 5.2);
      }

      // Stress heat rim + radial white fracture cracks as ring nears bursting!
      if (world.stress > 0.52) {
        const s = Math.min(1, (world.stress - 0.52) / 0.48);
        ctx.beginPath();
        ctx.arc(CX, CY, R + 1, 0, Math.PI * 2);
        ctx.lineWidth = 4 + s * 4;
        ctx.strokeStyle = `rgba(255, 165, 45, ${0.18 + s * 0.52})`;
        ctx.stroke();

        // Crisp radial white fracture spikes
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 8;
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
            const x2 = CX + Math.cos(a - cr.jitter * 1.1) * (R + cr.len * 0.9);
            const y2 = CY + Math.sin(a - cr.jitter * 1.1) * (R + cr.len * 0.9);
            ctx.beginPath();
            ctx.moveTo(xm, ym);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    } else {
      // Render flying shattered steel shards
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
        ctx.fillStyle = '#8b95a6';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#11141a';
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  function renderFrame(ctx, world, config) {
    const W = world.W;
    const H = world.H;
    const CX = world.CX;
    const CY = world.CY;
    const R = world.R;

    const palette = (PALETTES[config.palette] || PALETTES.rainbow).colors;
    const ballStyle = config.ballStyle || 'glossy';

    ctx.save();
    drawBackground(ctx, config.background || 'midnight', W, H, CX, CY, R);

    // Subtle impact screen shake
    if (world.shakeMag > 0.2) {
      const sx = (Math.sin(world.time * 97.3) * world.shakeMag);
      const sy = (Math.cos(world.time * 113.7) * world.shakeMag);
      ctx.translate(sx, sy);
    }

    // 1. Chamber Ring (underneath/framing balls)
    if (world.machineDef.drawChamber) {
      world.machineDef.drawChamber(ctx, world, CAD);
    } else {
      drawSteelRing(ctx, CX, CY, R, world);
    }

    // 2. Machine Back Layer (optional, e.g. anvil shadows / tracks)
    if (world.machineDef.drawBack) {
      world.machineDef.drawBack(ctx, world, CAD);
    }

    // 3. Balls (blazingly fast sprite-cached draw)
    const balls = world.balls;
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      const col = palette[b.colorIdx % palette.length];
      const sprite = getBallSprite(col, ballStyle);
      const drawSize = b.r * 2.56;
      ctx.drawImage(sprite, b.x - drawSize * 0.5, b.y - drawSize * 0.5, drawSize, drawSize);

      if (b.flash > 0.15) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 1.05, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${b.flash * 0.65})`;
        ctx.fill();
      }
    }

    // 4. Machine Foreground (machined steel mechanisms!)
    if (world.machineDef.draw) {
      world.machineDef.draw(ctx, world, CAD);
    }

    // 5. Pop Flash Halos & Sparks
    for (let i = 0; i < world.pops.length; i++) {
      const p = world.pops[i];
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${p.alpha * 0.85})`;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${p.alpha * 0.24})`;
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < world.sparks.length; i++) {
      const sp = world.sparks[i];
      const a = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = palette[sp.colorIdx % palette.length];
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size * a + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // 6. Viral 9:16 Typography HUD (Unshaken, razor-sharp!)
    drawHUD(ctx, world, config);
  }

  function drawHUD(ctx, world, config) {
    const W = world.W;
    const fmt = window.TRD.prng.formatNumberTR;

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Top Question Line (with highlighted amber target number!)
    if (config.showQuestion !== false) {
      const numStr = fmt(config.targetCount || 1000);
      const template = (config.questionText && config.questionText.trim())
        ? config.questionText.trim()
        : (world.machineDef.defaultQuestion || 'Makine {N} topu taşıyabilir mi?');
      const fullText = template.replace('{N}', numStr);
      const parts = template.includes('{N}') ? template.split('{N}') : [fullText];

      ctx.font = '800 54px "Inter", system-ui, -apple-system, sans-serif';
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 4;

      if (parts.length === 2) {
        const p1 = parts[0];
        const p2 = parts[1];
        const w1 = ctx.measureText(p1).width;
        const wN = ctx.measureText(numStr).width;
        const w2 = ctx.measureText(p2).width;
        const totalW = w1 + wN + w2;
        const scale = totalW > W - 80 ? (W - 80) / totalW : 1;

        ctx.save();
        ctx.translate(W / 2, 290);
        ctx.scale(scale, scale);
        ctx.textAlign = 'left';
        let cursor = -totalW / 2;

        ctx.fillStyle = '#ffffff';
        ctx.fillText(p1, cursor, 0);
        cursor += w1;

        ctx.fillStyle = '#f5a623';
        ctx.fillText(numStr, cursor, 0);
        cursor += wN;

        ctx.fillStyle = '#ffffff';
        ctx.fillText(p2, cursor, 0);
        ctx.restore();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.fillText(fullText, W / 2, 290, W - 80);
      }
    }

    // Giant Live Counter (transitions to amber/orange under high pressure!)
    if (config.showCounter !== false && !world.machineDef.dualChamber) {
      const count = world.broken ? world.breakCount : world.balls.length;
      const isHot = world.stress > 0.68 || world.broken;
      ctx.font = '900 132px "Inter", system-ui, -apple-system, sans-serif';
      ctx.shadowColor = isHot ? 'rgba(245, 158, 11, 0.45)' : 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = isHot ? 26 : 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = isHot ? '#ff9f1c' : '#ffffff';
      ctx.fillText(fmt(count), W / 2, 435);
    }

    // Dual chamber custom HUD
    if (world.machineDef.drawHUD) {
      world.machineDef.drawHUD(ctx, world, config);
    }

    // Clean understated channel watermark at bottom (user's own brand only!)
    const channel = (config.channelName || '').trim();
    if (channel) {
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 2;
      ctx.font = '700 34px "Inter", system-ui, -apple-system, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      ctx.fillText(channel, W / 2, 1690);
    }

    ctx.restore();
  }

  window.TRD = window.TRD || {};
  window.TRD.PALETTES = PALETTES;
  window.TRD.BACKGROUNDS = BACKGROUNDS;
  window.TRD.CAD = CAD;
  window.TRD.renderer = { renderFrame, drawSteelRing, drawBackground };
})();
