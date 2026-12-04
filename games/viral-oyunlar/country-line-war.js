// Kategori: Viral Fizik & Arena — Ülke Bayrakları Çizgi Savaşı (Country Flag Line-Cutting War!)
(function () {
  window.TRD = window.TRD || {};
  window.TRD.machines = window.TRD.machines || {};

  // 6 Crisp Vector Country Flags + Signature Glowing Laser Colors
  const COUNTRIES = [
    {
      code: 'TR', name: 'TÜRKİYE', color: '#ef4444',
      drawFlag(ctx, r) {
        ctx.fillStyle = '#e30a17'; ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-r * 0.16, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e30a17';
        ctx.beginPath(); ctx.arc(-r * 0.05, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
        // Crisp 5-point star
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const sr = i % 2 === 0 ? r * 0.20 : r * 0.08;
          const sx = r * 0.36 + Math.cos(a) * sr, sy = Math.sin(a) * sr;
          if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        }
        ctx.closePath(); ctx.fill();
      },
    },
    {
      code: 'BR', name: 'BREZİLYA', color: '#f59e0b',
      drawFlag(ctx, r) {
        ctx.fillStyle = '#009c3b'; ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = '#ffdf00';
        ctx.beginPath(); ctx.moveTo(0, -r * 0.72); ctx.lineTo(r * 0.82, 0); ctx.lineTo(0, r * 0.72); ctx.lineTo(-r * 0.82, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#002776';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.1;
        ctx.beginPath(); ctx.moveTo(-r * 0.32, -r * 0.05); ctx.quadraticCurveTo(0, r * 0.12, r * 0.32, r * 0.05); ctx.stroke();
      },
    },
    {
      code: 'AR', name: 'ARJANTİN', color: '#e2e8f0',
      drawFlag(ctx, r) {
        ctx.fillStyle = '#74acdf'; ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-r, -r * 0.34, r * 2, r * 0.68);
        ctx.fillStyle = '#f6b40e'; ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2); ctx.fill();
      },
    },
    {
      code: 'GB', name: 'İNGİLTERE', color: '#a855f7',
      drawFlag(ctx, r) {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-r * 0.2, -r, r * 0.4, r * 2);
        ctx.fillRect(-r, -r * 0.2, r * 2, r * 0.4);
      },
    },
    {
      code: 'JP', name: 'JAPONYA', color: '#38bdf8',
      drawFlag(ctx, r) {
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = '#bc002d'; ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.fill();
      },
    },
    {
      code: 'MX', name: 'MEKSİKA', color: '#ec4899',
      drawFlag(ctx, r) {
        ctx.fillStyle = '#006847'; ctx.fillRect(-r, -r, r * 0.68, r * 2);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-r * 0.32, -r, r * 0.64, r * 2);
        ctx.fillStyle = '#ce1126'; ctx.fillRect(r * 0.32, -r, r * 0.68, r * 2);
        ctx.fillStyle = '#854d0e'; ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
      },
    },
  ];

  // Segment-Circle intersection check for crisp laser string cutting!
  function segHitsCircle(x1, y1, x2, y2, cx, cy, r) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
    if (t < 0.04 || t > 0.96) return false;
    const px = x1 + dx * t, py = y1 + dy * t;
    const ddx = cx - px, ddy = cy - py;
    return (ddx * ddx + ddy * ddy) < r * r;
  }

  function createSession(config, seed) {
    const rng = window.TRD.prng.create(seed);
    const CX = 540, CY = 1040, R = 438;
    const orbR = 46;

    // Initialize 6 country flag orbs evenly around the ring with dense 38-line starter laser fans!
    const players = COUNTRIES.map((c, idx) => {
      const a = (idx / COUNTRIES.length) * Math.PI * 2 - Math.PI / 2;
      const px = CX + Math.cos(a) * (R * 0.62);
      const py = CY + Math.sin(a) * (R * 0.62);
      const speed = 380 + rng() * 90;
      const moveA = a + Math.PI * (0.68 + (rng() - 0.5) * 0.45);
      // Pre-anchor 38 starter glowing lines on their wall sector
      const lines = [];
      for (let k = -19; k <= 18; k++) {
        const la = a + k * 0.016;
        lines.push({ wx: CX + Math.cos(la) * R, wy: CY + Math.sin(la) * R });
      }
      return {
        country: c,
        x: px, y: py,
        vx: Math.cos(moveA) * speed,
        vy: Math.sin(moveA) * speed,
        lines,
        alive: true,
        cutsMade: 0,
        shieldCd: 0.9,
      };
    });

    let time = 0;
    let winner = null;
    let winT = 0;
    let finished = false;
    const popups = [];
    const bursts = [];
    const confetti = [];

    function spawnBurst(x, y, col, count = 24) {
      for (let i = 0; i < count; i++) {
        const a = rng() * Math.PI * 2;
        const sp = 140 + rng() * 440;
        bursts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.55, col, sz: 4 + rng() * 6 });
      }
    }

    function step(dt) {
      if (finished) return [];
      const audio = [];
      const pace = Math.max(0.65, Math.min(1.8, config.pace || 1.0));
      const effDt = dt * pace;
      time += dt;

      const alive = players.filter((p) => p.alive);
      if (alive.length <= 1 && !winner) {
        winner = alive[0] || players[0];
        winT = 0;
        audio.push({ type: 'fanfare', intensity: 0.95 });
        const confCols = ['#f59e0b', '#ef4444', '#22c55e', '#38bdf8', '#ec4899', '#facc15'];
        for (let k = 0; k < 90; k++) {
          confetti.push({
            x: rng() * 1080, y: -rng() * 400,
            vx: (rng() - 0.5) * 160, vy: 220 + rng() * 320,
            rot: rng() * 6, vrot: (rng() - 0.5) * 10,
            col: confCols[k % confCols.length], w: 14, h: 24,
          });
        }
      }

      if (winner) {
        winner.x += (CX - winner.x) * 0.08;
        winner.y += (CY - winner.y) * 0.08;
        winT += dt;
        for (const cf of confetti) {
          cf.x += cf.vx * dt; cf.y += cf.vy * dt; cf.rot += cf.vrot * dt;
        }
        if (winT > 3.4) finished = true;
        return audio;
      }

      // Move all alive flag orbs + bounce off ring anchoring +12..+16 new glowing laser strings!
      for (let i = 0; i < alive.length; i++) {
        const p = alive[i];
        if (p.shieldCd > 0) p.shieldCd -= effDt;
        p.x += p.vx * effDt;
        p.y += p.vy * effDt;

        const dx = p.x - CX, dy = p.y - CY;
        const maxD = R - orbR;
        const d = Math.hypot(dx, dy);
        if (d > maxD && d > 0.001) {
          const nx = -dx / d, ny = -dy / d;
          p.x = CX - nx * maxD;
          p.y = CY - ny * maxD;
          const vn = p.vx * nx + p.vy * ny;
          if (vn < 0) {
            p.vx -= 2 * vn * nx;
            p.vy -= 2 * vn * ny;
            const j = (rng() - 0.5) * 0.16;
            const c = Math.cos(j), s = Math.sin(j);
            const nvx = p.vx * c - p.vy * s, nvy = p.vx * s + p.vy * c;
            p.vx = nvx; p.vy = nvy;
          }
          const wallA = Math.atan2(dy, dx);
          // Gradually taper line additions after 20s so matches always resolve cleanly in ~26-32s!
          const addN = time > 22 ? 4 : 12;
          if (p.lines.length < 180) {
            const half = Math.floor(addN / 2);
            for (let k = -half; k <= half && p.lines.length < 180; k++) {
              const a2 = wallA + k * 0.011;
              p.lines.push({ wx: CX + Math.cos(a2) * R, wy: CY + Math.sin(a2) * R });
            }
            popups.push({
              x: p.x, y: p.y - 54,
              text: `+${addN} ÇİZGİ`,
              color: p.country.color, life: 0.72,
            });
          }
          audio.push({ type: 'marimba', noteIdx: i * 2 + 2, intensity: 0.42, variant: rng() });
        }
      }

      // Orb vs Orb elastic bounce
      for (let i = 0; i < alive.length; i++) {
        const a = alive[i];
        for (let j = i + 1; j < alive.length; j++) {
          const b = alive[j];
          const dx = b.x - a.x, dy = b.y - a.y;
          const minD = orbR * 2;
          const dSq = dx * dx + dy * dy;
          if (dSq < minD * minD && dSq > 0.001) {
            const d = Math.sqrt(dSq);
            const ux = dx / d, uy = dy / d;
            const ov = (minD - d) * 0.5;
            a.x -= ux * ov; a.y -= uy * ov;
            b.x += ux * ov; b.y += uy * ov;
            const vn = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
            if (vn < 0) {
              a.vx += vn * ux; a.vy += vn * uy;
              b.vx -= vn * ux; b.vy -= vn * uy;
            }
          }
        }
      }

      // Line Cutting: musical rate-limited snipping (1 line per 0.055s cooldown) for epic 20-28s battles!
      const snipCooldown = time > 20 ? 0.022 : 0.055;
      for (let i = 0; i < alive.length; i++) {
        const cutter = alive[i];
        let cutThisFrame = 0;
        for (let j = 0; j < alive.length; j++) {
          if (i === j) continue;
          const victim = alive[j];
          if (!victim.alive || victim.shieldCd > 0) continue;
          if (victim.snipCd > 0) { victim.snipCd -= effDt; continue; }

          let cutVictim = 0;
          for (let l = victim.lines.length - 1; l >= 0 && cutVictim < 2; l--) {
            const ln = victim.lines[l];
            if (segHitsCircle(ln.wx, ln.wy, victim.x, victim.y, cutter.x, cutter.y, orbR * 0.72)) {
              victim.lines.splice(l, 1);
              cutVictim++;
            }
          }

          if (cutVictim > 0) {
            victim.snipCd = snipCooldown;
            cutThisFrame += cutVictim;
            cutter.cutsMade += cutVictim;
            if (victim.lines.length === 0) {
              victim.alive = false;
              spawnBurst(victim.x, victim.y, victim.country.color, 38);
              audio.push({ type: 'boom', intensity: 0.95 });
              popups.push({ x: victim.x, y: victim.y - 30, text: `${victim.country.name} ELENDİ!`, color: '#ffffff', life: 1.2 });
            }
          }
        }

        if (cutThisFrame > 0) {
          audio.push({ type: 'snip', intensity: 0.72, pitchBoost: Math.min(1, cutThisFrame / 25), variant: rng() });
          if (cutThisFrame >= 3 && popups.length < 18) {
            popups.push({
              x: cutter.x, y: cutter.y - 54,
              text: `+${cutThisFrame} ÇİZGİ`,
              color: cutter.country.color,
              life: 0.85,
            });
          }
        }
      }

      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].y -= 42 * dt;
        popups[i].life -= dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.life <= 0) bursts.splice(i, 1);
      }

      return audio;
    }

    function render(ctx, W, H, liveCfg) {
      ctx.save();
      ctx.fillStyle = '#030406';
      ctx.fillRect(0, 0, W, H);

      // Top Bold Viral Title
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 84px "Inter", sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('KİM KAZANACAK?', W / 2, 235);
      ctx.font = '800 44px "Inter", sans-serif';
      ctx.fillStyle = winner ? '#facc15' : '#ef4444';
      ctx.fillText(winner ? 'KAZANAN BELLİ OLDU!' : 'ÇİZGİ SAVAŞI · TUR 1', W / 2, 316);

      // Crisp White Arena Ring
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, Math.PI * 2);
      ctx.stroke();

      // 1. Glowing Colored Laser Line Fans for Every Alive Country
      ctx.save();
      ctx.lineWidth = 2.0;
      for (const p of players) {
        if (!p.alive) continue;
        ctx.strokeStyle = p.country.color;
        ctx.globalAlpha = 0.62;
        ctx.beginPath();
        for (let i = 0; i < p.lines.length; i++) {
          ctx.moveTo(p.lines[i].wx, p.lines[i].wy);
          ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // 2. Crisp Vector Country Flag Orbs
      for (const p of players) {
        if (!p.alive) continue;
        const r = winner === p ? orbR * 1.45 : orbR;
        ctx.save();
        ctx.translate(p.x, p.y);
        // Glowing colored halo ring
        ctx.shadowColor = p.country.color;
        ctx.shadowBlur = 22;
        ctx.beginPath(); ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
        ctx.fillStyle = p.country.color; ctx.fill();
        ctx.shadowBlur = 0;

        // Clip crisp vector flag inside circle
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
        p.country.drawFlag(ctx, r);
        ctx.restore();
      }

      // 3. Elimination Sparks & Floating "+N ÇİZGİ" Popups
      for (const b of bursts) {
        ctx.fillStyle = b.col;
        ctx.globalAlpha = Math.max(0, b.life / 0.55);
        ctx.beginPath(); ctx.arc(b.x, b.y, b.sz, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const pop of popups) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.4);
        ctx.font = '800 32px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = pop.color;
        ctx.shadowColor = '#000000'; ctx.shadowBlur = 10;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }

      // 4. Winner Crown + Confetti + Victory Banner!
      if (winner) {
        // Golden Crown above winner orb
        ctx.save();
        ctx.translate(winner.x, winner.y - 108);
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(-58, 22); ctx.lineTo(-70, -34); ctx.lineTo(-28, -4);
        ctx.lineTo(0, -48); ctx.lineTo(28, -4); ctx.lineTo(70, -34); ctx.lineTo(58, 22);
        ctx.closePath(); ctx.fill();
        ctx.restore();

        ctx.textAlign = 'center';
        ctx.font = '900 76px "Inter", sans-serif';
        ctx.fillStyle = '#facc15';
        ctx.fillText(winner.country.name, W / 2, CY + 145);
        ctx.font = '800 42px "Inter", sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${winner.cutsMade} ÇİZGİ KESTİ!`, W / 2, CY + 215);

        for (const cf of confetti) {
          ctx.save();
          ctx.translate(cf.x, cf.y); ctx.rotate(cf.rot);
          ctx.fillStyle = cf.col;
          ctx.fillRect(-cf.w / 2, -cf.h / 2, cf.w, cf.h);
          ctx.restore();
        }
      }

      const ch = (liveCfg.channelName || '').trim();
      if (ch) {
        ctx.textAlign = 'center';
        ctx.font = '700 28px "Inter", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillText(ch, W / 2, 1740);
      }
      ctx.restore();
    }

    return {
      step,
      render,
      isFinished: () => finished,
      getStats: () => {
        const aliveCnt = players.filter((p) => p.alive).length;
        return {
          time,
          label: winner ? `Kazanan: ${winner.country.name}` : `${aliveCnt}/6 Ülke Hayatta`,
          progress: winner ? 0.96 : Math.min(0.9, (6 - aliveCnt) / 6),
        };
      },
      updateConfig(next) { Object.assign(config, next); },
      dispose() {},
    };
  }

  window.TRD.machines['country-line-war'] = {
    id: 'country-line-war',
    category: 'viral-oyunlar',
    name: 'Ülke Bayrakları Çizgi Savaşı',
    badge: 'Viral',
    isCustom: true,
    desc: '6 ülke bayrağı lazer çizgileri örer ve rakiplerinin çizgilerini keserek eler — son kalan taç giyer!',
    defaultQuestion: 'Hangi ülke kazanacak?',
    defaults: { pace: 1.0 },
    createSession,
  };
})();
