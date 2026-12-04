// Kategori: Viral Fizik & Arena — Gezegen Birleştirme Şişesi (Pluto → Jupiter Merge Flask!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // 9 Solar System Tiers (Pluto -> Jupiter) with procedural planet textures!
  const PLANETS = [
    { name: 'Plüton',  r: 22,  c1: '#d8cfc6', c2: '#7a6359', c3: '#3f322c', type: 'rock' },
    { name: 'Ay',      r: 31,  c1: '#e2e5ea', c2: '#9aa0aa', c3: '#5a6069', type: 'crater' },
    { name: 'Mars',    r: 42,  c1: '#e87a4a', c2: '#b84221', c3: '#68210f', type: 'rock' },
    { name: 'Venüs',   r: 54,  c1: '#f5e1b8', c2: '#d9a760', c3: '#94622b', type: 'bands' },
    { name: 'Dünya',   r: 68,  c1: '#2563eb', c2: '#22c55e', c3: '#ffffff', type: 'earth' },
    { name: 'Neptün',  r: 84,  c1: '#3b82f6', c2: '#1d4ed8', c3: '#1e3a8a', type: 'bands' },
    { name: 'Uranüs',  r: 102, c1: '#bae6fd', c2: '#7dd3fc', c3: '#38bdf8', type: 'bands' },
    { name: 'Satürn',  r: 122, c1: '#fde68a', c2: '#d4a359', c3: '#8c622b', type: 'saturn' },
    { name: 'Jüpiter', r: 158, c1: '#f3d2a2', c2: '#c97b42', c3: '#8f4722', type: 'jupiter' },
  ];

  // Cached photorealistic procedural planet sprites (drawn once, ultra-crisp 60fps!)
  const spriteMap = new Map();
  function getPlanetSprite(tier) {
    if (spriteMap.has(tier)) return spriteMap.get(tier);
    const p = PLANETS[tier];
    const S = 260;
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const g = c.getContext('2d');
    const cx = S / 2, cy = S / 2, R = S * 0.42;

    g.save();
    g.beginPath();
    g.arc(cx, cy, R, 0, Math.PI * 2);
    g.clip();

    // Base planetary surface
    const bg = g.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
    bg.addColorStop(0, p.c1);
    bg.addColorStop(0.65, p.c2);
    bg.addColorStop(1, p.c3);
    g.fillStyle = bg;
    g.fillRect(0, 0, S, S);

    if (p.type === 'crater' || p.type === 'rock') {
      for (let i = 0; i < 16; i++) {
        const x = cx + Math.sin(i * 4.7 + tier) * R * 0.72;
        const y = cy + Math.cos(i * 3.1 + tier) * R * 0.72;
        const cr = 5 + (i % 5) * 4;
        g.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.16)';
        g.beginPath(); g.arc(x, y, cr, 0, Math.PI * 2); g.fill();
      }
    } else if (p.type === 'earth') {
      // Green continents + swirling white cloud wisps
      g.fillStyle = '#2da854';
      [[-32, -22, 42, 26], [30, 12, 38, 30], [-14, 42, 34, 20], [18, -44, 28, 18]].forEach(([x, y, rx, ry]) => {
        g.beginPath(); g.ellipse(cx + x, cy + y, rx, ry, 0.3, 0, Math.PI * 2); g.fill();
      });
      g.fillStyle = 'rgba(255,255,255,0.45)';
      [[-20, -40, 52, 10], [20, 32, 48, 9], [0, 0, 56, 8]].forEach(([x, y, rx, ry]) => {
        g.beginPath(); g.ellipse(cx + x, cy + y, rx, ry, -0.2, 0, Math.PI * 2); g.fill();
      });
    } else if (p.type === 'bands' || p.type === 'saturn' || p.type === 'jupiter') {
      for (let y = cy - R; y < cy + R; y += 14) {
        g.fillStyle = (Math.floor(y) % 28 === 0) ? 'rgba(255,255,255,0.22)' : 'rgba(90,40,15,0.24)';
        g.fillRect(cx - R, y, R * 2, 7);
      }
      if (p.type === 'jupiter') {
        // Iconic Great Red Spot!
        g.fillStyle = '#c84b28';
        g.beginPath();
        g.ellipse(cx + R * 0.28, cy + R * 0.16, R * 0.24, R * 0.15, -0.1, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 3D Spherical shadow terminator on bottom-right
    const sh = g.createRadialGradient(cx - R * 0.32, cy - R * 0.32, R * 0.2, cx, cy, R);
    sh.addColorStop(0, 'rgba(255,255,255,0.18)');
    sh.addColorStop(0.62, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.62)');
    g.fillStyle = sh;
    g.fillRect(0, 0, S, S);
    g.restore();

    spriteMap.set(tier, c);
    return c;
  }

  function createSession(config, seed) {
    const rng = window.TRD.prng.create(seed);
    const CX = 540, CY = 1280, R = 415;
    const neckHalfW = 74, neckTopY = 510;

    let time = 0;
    let spawnTimer = 0;
    let maxTier = 0;
    let finished = false;
    let finishHold = 0;
    let dropCount = 0;

    const bodies = [];
    const bursts = [];

    function spawnBurst(x, y, col, r) {
      for (let i = 0; i < 16; i++) {
        const a = rng() * Math.PI * 2;
        const sp = 90 + rng() * 240;
        bursts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, color: col, sz: 3 + rng() * 4 });
      }
    }

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const pace = Math.max(0.65, Math.min(2.0, config.pace || 1.0));
      const effDt = dt * pace;
      time += dt;

      // Rapid rhythmic Pluto drops down the gold chemistry flask neck!
      const dropInterval = maxTier >= 6 ? 0.085 : 0.125;
      spawnTimer += effDt;
      if (spawnTimer >= dropInterval && maxTier < PLANETS.length - 1 && bodies.length < 34) {
        spawnTimer = 0;
        dropCount++;
        // Gradually accelerate tier spawns slightly in late stages so Jupiter arrives cleanly in ~26s!
        let spawnTier = 0;
        if (maxTier >= 7 && dropCount % 3 === 0) spawnTier = 4;
        else if (maxTier >= 5 && dropCount % 3 === 0) spawnTier = 2;
        else if (maxTier >= 3 && dropCount % 4 === 0) spawnTier = 1;

        bodies.push({
          x: CX + (rng() - 0.5) * 4,
          y: neckTopY + 18,
          vx: (rng() - 0.5) * 14,
          vy: 260,
          tier: spawnTier,
          r: PLANETS[spawnTier].r,
          scale: 1,
        });
      }

      // Gravity + Flask Geometry Collisions
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        b.vy += 1280 * effDt;
        b.x += b.vx * effDt;
        b.y += b.vy * effDt;
        b.vx *= 0.992;
        if (b.scale > 1) b.scale = Math.max(1, b.scale - dt * 2.5);

        // Inside narrow flask neck or round flask bulb?
        const bulbJoinY = CY - Math.sqrt(R * R - neckHalfW * neckHalfW);
        if (b.y < bulbJoinY) {
          if (b.x < CX - neckHalfW + b.r) { b.x = CX - neckHalfW + b.r; b.vx = Math.abs(b.vx) * 0.3; }
          if (b.x > CX + neckHalfW - b.r) { b.x = CX + neckHalfW - b.r; b.vx = -Math.abs(b.vx) * 0.3; }
        } else {
          const dx = b.x - CX, dy = b.y - CY;
          const maxD = R - b.r;
          const d = Math.hypot(dx, dy);
          if (d > maxD && d > 0.001) {
            const nx = -dx / d, ny = -dy / d;
            b.x = CX - nx * maxD;
            b.y = CY - ny * maxD;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= 1.25 * vn * nx;
              b.vy -= 1.25 * vn * ny;
            }
          }
        }
      }

      // Check identical-tier Planet Merges + 3-pass smooth non-overlapping stacking!
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          if (!a || a._dead) continue;
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            if (!b || b._dead) continue;
            const dx = b.x - a.x, dy = b.y - a.y;
            const minD = a.r + b.r;
            const dSq = dx * dx + dy * dy;
            if (dSq < minD * minD) {
              if (iter === 0 && a.tier === b.tier && a.tier < PLANETS.length - 1) {
                const nextTier = a.tier + 1;
                a.tier = nextTier;
                a.r = PLANETS[nextTier].r;
                a.x = (a.x + b.x) * 0.5;
                a.y = Math.max(a.y, b.y) - 6;
                a.vx = (a.vx + b.vx) * 0.25;
                a.vy = -120;
                a.scale = 1.24;
                b._dead = true;

                if (nextTier > maxTier) maxTier = nextTier;
                spawnBurst(a.x, a.y, PLANETS[nextTier].c1, a.r);
                audio.push({
                  type: 'marimba',
                  noteIdx: nextTier + 2,
                  intensity: 0.65 + nextTier * 0.04,
                  variant: rng(),
                });
                if (nextTier === PLANETS.length - 1) {
                  audio.push({ type: 'fanfare', intensity: 0.9 });
                }
                break;
              } else if (dSq > 0.001) {
                const d = Math.sqrt(dSq);
                const ux = dx / d, uy = dy / d;
                const ov = (minD - d) * 0.5;
                a.x -= ux * ov; a.y -= uy * ov;
                b.x += ux * ov; b.y += uy * ov;
                if (iter === 0) {
                  const vn = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
                  if (vn < 0) {
                    const imp = -0.62 * vn;
                    a.vx -= imp * ux; a.vy -= imp * uy;
                    b.vx += imp * ux; b.vy += imp * uy;
                  }
                }
              }
            }
          }
          // Re-clamp cleanly inside flask bulb
          const bulbJoinY = CY - Math.sqrt(R * R - neckHalfW * neckHalfW);
          if (a.y >= bulbJoinY) {
            const dx = a.x - CX, dy = a.y - CY;
            const maxD = R - a.r;
            const d = Math.hypot(dx, dy);
            if (d > maxD && d > 0.001) {
              a.x = CX + (dx / d) * maxD;
              a.y = CY + (dy / d) * maxD;
            }
          }
        }
      }

      for (let i = bodies.length - 1; i >= 0; i--) {
        if (bodies[i]._dead) bodies.splice(i, 1);
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const pt = bursts[i];
        pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
        if (pt.life <= 0) bursts.splice(i, 1);
      }

      if (maxTier >= PLANETS.length - 1) {
        finishHold += dt;
        if (finishHold > 3.2) finished = true;
      }

      return audio;
    }

    function render(ctx, W, H, liveCfg) {
      ctx.save();
      ctx.fillStyle = '#0e0e11';
      ctx.fillRect(0, 0, W, H);

      // 1. Top Horizontal Planet Evolution Bar (unlocked planets + '?' mysteries!)
      const barY = 235;
      const startX = 90, endX = W - 90;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(startX, barY); ctx.lineTo(endX, barY); ctx.stroke();

      for (let i = 0; i < PLANETS.length; i++) {
        const px = startX + (i / (PLANETS.length - 1)) * (endX - startX);
        if (i <= maxTier) {
          const sp = getPlanetSprite(i);
          ctx.drawImage(sp, px - 36, barY - 36, 72, 72);
        } else {
          ctx.fillStyle = '#2c3d59';
          ctx.beginPath(); ctx.arc(px, barY, 27, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 30px "Inter", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('?', px, barY + 1);
        }
      }

      // Active Unlocked Planet Name Title
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 66px "Inter", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(PLANETS[maxTier].name, W / 2, 368);

      // 2. Clean Gold-Outlined Round-Bottom Chemistry Flask
      const bulbJoinY = CY - Math.sqrt(R * R - neckHalfW * neckHalfW);
      const joinAng = Math.acos(neckHalfW / R);
      ctx.save();
      ctx.strokeStyle = '#d4aa3b';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(CX - neckHalfW, neckTopY);
      ctx.lineTo(CX - neckHalfW, bulbJoinY);
      ctx.arc(CX, CY, R, -Math.PI + joinAng, -joinAng, true);
      ctx.lineTo(CX + neckHalfW, neckTopY);
      ctx.stroke();
      ctx.restore();

      // 3. Draw Photorealistic Planets (with angled 3D Rings for Saturn!)
      for (const b of bodies) {
        const sp = getPlanetSprite(b.tier);
        const drawR = b.r * b.scale;

        // Back half of Saturn rings
        if (PLANETS[b.tier].type === 'saturn') {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(-0.18);
          ctx.strokeStyle = 'rgba(225, 200, 150, 0.78)';
          ctx.lineWidth = 22;
          ctx.beginPath();
          ctx.ellipse(0, 0, drawR * 1.85, drawR * 0.42, 0, Math.PI, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.drawImage(sp, b.x - drawR * 1.18, b.y - drawR * 1.18, drawR * 2.36, drawR * 2.36);

        // Front half of Saturn rings
        if (PLANETS[b.tier].type === 'saturn') {
          ctx.save();
          ctx.translate(b.x, b.y);
          ctx.rotate(-0.18);
          ctx.strokeStyle = 'rgba(240, 218, 172, 0.90)';
          ctx.lineWidth = 22;
          ctx.beginPath();
          ctx.ellipse(0, 0, drawR * 1.85, drawR * 0.42, 0, 0, Math.PI);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Stardust merge particles
      for (const pt of bursts) {
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.life / 0.45);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.sz, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const ch = (liveCfg.channelName || '').trim();
      if (ch) {
        ctx.textAlign = 'center';
        ctx.font = '700 28px "Inter", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillText(ch, W / 2, 1795);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished: () => finished,
      getStats: () => ({ time, label: `${PLANETS[maxTier].name} (${maxTier + 1}/9)`, progress: Math.min(1, (maxTier + 0.5) / 9) }),
      updateConfig(next) { Object.assign(config, next); },
      dispose() {},
    };
  }

  window.TRD.machines['planet-merge'] = {
    id: 'planet-merge',
    category: 'viral-oyunlar',
    name: 'Gezegen Birleştirme Şişesi',
    badge: 'Viral',
    isCustom: true,
    desc: 'Altın şişeye düşen Plütonlar birleşerek Ay → Mars → Dünya → Satürn → Jüpiter evrimine ulaşır.',
    defaultQuestion: 'Jüpiter oluşabilecek mi?',
    defaults: { pace: 1.0 },
    createSession,
  };
})();
