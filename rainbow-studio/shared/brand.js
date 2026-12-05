// Global Branding, Theme, Background, Palette, Channel Watermark & Ad-Slot Manager
(function () {
  const STORE_KEY = 'rainbow_asmr_studio_v1';

  const PALETTES = {
    rainbow: { name: 'Gökkuşağı', colors: ['#ff4d6d', '#ff9f1c', '#ffd166', '#2ec4b6', '#3a86ff', '#9b5de5'] },
    candy:   { name: 'Şeker',     colors: ['#ff5c8a', '#ff85a1', '#fbb1bd', '#72efdd', '#56cfe1', '#a0c4ff'] },
    neon:    { name: 'Neon',      colors: ['#ff006e', '#fb5607', '#ffbe0b', '#00f5d4', '#3a86ff', '#8338ec'] },
    pastel:  { name: 'Pastel',    colors: ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#9bf6ff', '#bdb2ff'] },
    ocean:   { name: 'Okyanus',   colors: ['#00b4d8', '#48cae4', '#90e0ef', '#00f5d4', '#0077b6', '#5e60ce'] },
    ember:   { name: 'Ateş',      colors: ['#ff4800', '#ff6d00', '#ff9100', '#ffb600', '#ff0a54', '#ffd166'] },
    forest:  { name: 'Doğa',      colors: ['#2d6a4f', '#40916c', '#52b788', '#74c69d', '#95d5b2', '#d8f3dc'] },
    gold:    { name: 'Altın',     colors: ['#f7b801', '#f18701', '#ffd166', '#ffe599', '#e5a54b', '#fff1c1'] },
  };

  const DEFAULTS = {
    channelName: '@RainbowASMR001',
    showWatermark: true,
    wmPos: 'bottom-center', // top-left | top-right | bottom-left | bottom-right | bottom-center
    wmOpacity: 0.55,
    wmSize: 22,
    wmColor: '#ffffff',

    // Reklam / Sponsor Alanı
    adEnabled: false,
    adPos: 'bottom-card', // top-bar | bottom-card | top-right-badge
    adTitle: 'SPONSOR / REKLAM ALANI',
    adSub: 'rainbowasmr.com · Takip Et!',
    adBg: '#121518',
    adAccent: '#ff9f1c',
    adText: '#ffffff',
    adOpacity: 0.90,
    adLogoDataUrl: '',

    // Arka Plan & Palet
    palette: 'rainbow',
    bgType: 'gradient', // solid | gradient | pattern | image
    bgColor1: '#12151a',
    bgColor2: '#1f1926',
    bgPattern: 'dots', // none | dots | grid | tiles | stars | radial
    bgImageDataUrl: '',

    // Video Çıktı & Dil
    aspect: '9:16', // 9:16 | 16:9
    quality: '720', // 720 | 1080
    fps: 30,        // 30 | 60
    lang: 'tr',     // tr | en
  };

  let cfg = load();
  let bgImgObj = null;
  let adLogoImgObj = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      return raw ? Object.assign({}, DEFAULTS, JSON.parse(raw)) : Object.assign({}, DEFAULTS);
    } catch { return Object.assign({}, DEFAULTS); }
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cfg)); } catch {}
    window.dispatchEvent(new CustomEvent('rs-brand-change', { detail: cfg }));
  }

  function refreshImages() {
    if (cfg.bgImageDataUrl) {
      const im = new Image(); im.onload = () => { bgImgObj = im; }; im.src = cfg.bgImageDataUrl;
    } else bgImgObj = null;
    if (cfg.adLogoDataUrl) {
      const im = new Image(); im.onload = () => { adLogoImgObj = im; }; im.src = cfg.adLogoDataUrl;
    } else adLogoImgObj = null;
  }
  refreshImages();

  function getDimensions() {
    const q = Number(cfg.quality) === 1080 ? 1080 : 720;
    if (cfg.aspect === '16:9') return q === 1080 ? { w: 1920, h: 1080 } : { w: 1280, h: 720 };
    return q === 1080 ? { w: 1080, h: 1920 } : { w: 720, h: 1280 };
  }

  function getPalette() {
    return (PALETTES[cfg.palette] || PALETTES.rainbow).colors;
  }

  function drawBackground(ctx, W, H, timeSec = 0) {
    if (cfg.bgType === 'image' && bgImgObj && bgImgObj.complete) {
      const ir = bgImgObj.width / bgImgObj.height, cr = W / H;
      let sw = bgImgObj.width, sh = bgImgObj.height, sx = 0, sy = 0;
      if (ir > cr) { sw = sh * cr; sx = (bgImgObj.width - sw) / 2; }
      else { sh = sw / cr; sy = (bgImgObj.height - sh) / 2; }
      ctx.drawImage(bgImgObj, sx, sy, sw, sh, 0, 0, W, H);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, 0, W, H);
      return;
    }

    if (cfg.bgType === 'solid') {
      ctx.fillStyle = cfg.bgColor1;
      ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
      g.addColorStop(0, cfg.bgColor1);
      g.addColorStop(1, cfg.bgColor2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    if (cfg.bgPattern === 'radial') {
      const rg = ctx.createRadialGradient(W / 2, H * 0.48, 20, W / 2, H * 0.48, Math.max(W, H) * 0.65);
      rg.addColorStop(0, 'rgba(255,255,255,0.08)');
      rg.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    } else if (cfg.bgPattern === 'dots') {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      const step = Math.round(W * 0.055);
      for (let y = step / 2; y < H; y += step)
        for (let x = step / 2; x < W; x += step) {
          ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
        }
    } else if (cfg.bgPattern === 'grid') {
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      const step = Math.round(W * 0.07);
      ctx.beginPath();
      for (let x = 0; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (let y = 0; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
    } else if (cfg.bgPattern === 'tiles') {
      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 2;
      const bw = Math.round(W * 0.16), bh = Math.round(bw * 0.48);
      for (let r = 0; r * bh < H; r++) {
        const off = (r % 2) * (bw / 2);
        for (let x = -bw; x < W + bw; x += bw) ctx.strokeRect(x + off, r * bh, bw, bh);
      }
    } else if (cfg.bgPattern === 'stars') {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let i = 0; i < 65; i++) {
        const sx = ((Math.sin(i * 127.1) * 43758.5) % 1 + 1) % 1 * W;
        const sy = ((Math.sin(i * 311.7) * 23421.3) % 1 + 1) % 1 * H;
        const tw = 1.2 + Math.sin(timeSec * 2.5 + i) * 0.9;
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.5, tw), 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function drawBrandAndAd(ctx, W, H) {
    const scale = W / 720;
    ctx.save();

    // 1. Channel Name Watermark
    if (cfg.showWatermark && cfg.channelName.trim()) {
      ctx.globalAlpha = Number(cfg.wmOpacity);
      ctx.fillStyle = cfg.wmColor || '#ffffff';
      const fs = Math.round((Number(cfg.wmSize) || 22) * scale);
      ctx.font = `800 ${fs}px Inter, system-ui, sans-serif`;
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 8 * scale;
      const padX = 24 * scale, padY = 28 * scale;
      const adOffsetBot = (cfg.adEnabled && cfg.adPos === 'bottom-card') ? 105 * scale : 0;
      const adOffsetTop = (cfg.adEnabled && cfg.adPos === 'top-bar') ? 70 * scale : 0;

      if (cfg.wmPos === 'top-left') { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(cfg.channelName, padX, padY + adOffsetTop); }
      else if (cfg.wmPos === 'top-right') { ctx.textAlign = 'right'; ctx.textBaseline = 'top'; ctx.fillText(cfg.channelName, W - padX, padY + adOffsetTop); }
      else if (cfg.wmPos === 'bottom-left') { ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(cfg.channelName, padX, H - padY - adOffsetBot); }
      else if (cfg.wmPos === 'bottom-right') { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(cfg.channelName, W - padX, H - padY - adOffsetBot); }
      else { ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(cfg.channelName, W / 2, H - padY - adOffsetBot); }
    }

    // 2. Optional Ad / Sponsor Slot
    if (cfg.adEnabled && (cfg.adTitle.trim() || cfg.adSub.trim())) {
      ctx.shadowBlur = 0;
      ctx.globalAlpha = Number(cfg.adOpacity || 0.9);
      const hasLogo = adLogoImgObj && adLogoImgObj.complete;

      if (cfg.adPos === 'top-bar') {
        const bh = 58 * scale;
        ctx.fillStyle = cfg.adBg;
        ctx.fillRect(0, 0, W, bh);
        ctx.fillStyle = cfg.adAccent;
        ctx.fillRect(0, bh - 3 * scale, W, 3 * scale);
        ctx.fillStyle = cfg.adText;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(18 * scale)}px Inter, system-ui, sans-serif`;
        ctx.fillText(`${cfg.adTitle}  ·  ${cfg.adSub}`, W / 2, bh / 2);
      } else if (cfg.adPos === 'top-right-badge') {
        const bw = 230 * scale, bh = 66 * scale, bx = W - bw - 18 * scale, by = 18 * scale;
        roundRect(ctx, bx, by, bw, bh, 14 * scale);
        ctx.fillStyle = cfg.adBg; ctx.fill();
        ctx.lineWidth = 2 * scale; ctx.strokeStyle = cfg.adAccent; ctx.stroke();
        const tx = hasLogo ? bx + 62 * scale : bx + 14 * scale;
        if (hasLogo) ctx.drawImage(adLogoImgObj, bx + 10 * scale, by + 10 * scale, 44 * scale, 44 * scale);
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = cfg.adAccent; ctx.font = `800 ${Math.round(13 * scale)}px Inter, system-ui, sans-serif`;
        ctx.fillText(cfg.adTitle, tx, by + 23 * scale);
        ctx.fillStyle = cfg.adText; ctx.font = `600 ${Math.round(13 * scale)}px Inter, system-ui, sans-serif`;
        ctx.fillText(cfg.adSub, tx, by + 44 * scale);
      } else {
        // bottom-card
        const bw = Math.min(W - 44 * scale, 560 * scale), bh = 84 * scale;
        const bx = (W - bw) / 2, by = H - bh - 18 * scale;
        roundRect(ctx, bx, by, bw, bh, 16 * scale);
        ctx.fillStyle = cfg.adBg; ctx.fill();
        ctx.lineWidth = 2.5 * scale; ctx.strokeStyle = cfg.adAccent; ctx.stroke();
        const tx = hasLogo ? bx + 84 * scale : bx + 20 * scale;
        if (hasLogo) {
          ctx.save();
          roundRect(ctx, bx + 14 * scale, by + 14 * scale, 56 * scale, 56 * scale, 10 * scale);
          ctx.clip();
          ctx.drawImage(adLogoImgObj, bx + 14 * scale, by + 14 * scale, 56 * scale, 56 * scale);
          ctx.restore();
        }
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillStyle = cfg.adAccent; ctx.font = `800 ${Math.round(15 * scale)}px Inter, system-ui, sans-serif`;
        ctx.fillText(cfg.adTitle, tx, by + 29 * scale);
        ctx.fillStyle = cfg.adText; ctx.font = `700 ${Math.round(17 * scale)}px Inter, system-ui, sans-serif`;
        ctx.fillText(cfg.adSub, tx, by + 55 * scale);
      }
    }

    ctx.restore();
  }

  // Mounts the full Brand / Theme / Background / Ad-Slot editor UI into any container element!
  function mountBrandPanel(container, onUpdate) {
    container.innerHTML = `
      <div class="sec">
        <div class="sec-title">📺 Kanal Adı & Filigran</div>
        <label class="check-row"><span>Kanal adını videoda göster</span><input id="rs-wm-on" type="checkbox" ${cfg.showWatermark?'checked':''}></label>
        <div class="grid-2">
          <div class="field"><label>Kanal Adı</label><input id="rs-ch-name" type="text" value="${cfg.channelName}"></div>
          <div class="field"><label>Konum</label>
            <select id="rs-wm-pos">
              <option value="bottom-center" ${cfg.wmPos==='bottom-center'?'selected':''}>Alt Orta</option>
              <option value="bottom-left" ${cfg.wmPos==='bottom-left'?'selected':''}>Alt Sol</option>
              <option value="bottom-right" ${cfg.wmPos==='bottom-right'?'selected':''}>Alt Sağ</option>
              <option value="top-left" ${cfg.wmPos==='top-left'?'selected':''}>Üst Sol</option>
              <option value="top-right" ${cfg.wmPos==='top-right'?'selected':''}>Üst Sağ</option>
            </select>
          </div>
        </div>
        <div class="grid-3">
          <div class="field"><label>Renk</label><input id="rs-wm-col" type="color" value="${cfg.wmColor}"></div>
          <div class="field"><label>Boyut <span>${cfg.wmSize}</span></label><input id="rs-wm-sz" type="range" min="14" max="42" value="${cfg.wmSize}"></div>
          <div class="field"><label>Saydamlık</label><input id="rs-wm-op" type="range" min="0.15" max="1" step="0.05" value="${cfg.wmOpacity}"></div>
        </div>
      </div>

      <div class="sec">
        <div class="sec-title">🎨 Renk Paleti & Arka Plan</div>
        <div class="pal-grid" id="rs-pal-grid"></div>
        <div class="grid-2">
          <div class="field"><label>Arka Plan Tipi</label>
            <select id="rs-bg-type">
              <option value="gradient" ${cfg.bgType==='gradient'?'selected':''}>Degrade</option>
              <option value="solid" ${cfg.bgType==='solid'?'selected':''}>Düz Renk</option>
              <option value="image" ${cfg.bgType==='image'?'selected':''}>Özel Görsel</option>
            </select>
          </div>
          <div class="field"><label>Desen</label>
            <select id="rs-bg-pat">
              <option value="none" ${cfg.bgPattern==='none'?'selected':''}>Yok</option>
              <option value="dots" ${cfg.bgPattern==='dots'?'selected':''}>Noktalı</option>
              <option value="grid" ${cfg.bgPattern==='grid'?'selected':''}>Izgara</option>
              <option value="tiles" ${cfg.bgPattern==='tiles'?'selected':''}>Tuğla / Fayans</option>
              <option value="stars" ${cfg.bgPattern==='stars'?'selected':''}>Yıldızlı</option>
              <option value="radial" ${cfg.bgPattern==='radial'?'selected':''}>Stüdyo Işık</option>
            </select>
          </div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Arka Plan Renk 1</label><input id="rs-bg1" type="color" value="${cfg.bgColor1}"></div>
          <div class="field"><label>Arka Plan Renk 2</label><input id="rs-bg2" type="color" value="${cfg.bgColor2}"></div>
        </div>
        <label class="btn btn-sm" style="text-align:center">🖼️ Arka Plan Resmi Yükle <input id="rs-bg-img" type="file" accept="image/*" hidden></label>
      </div>

      <div class="sec">
        <div class="sec-title">📢 Sponsor / Reklam Alanı</div>
        <label class="check-row"><span>Reklam / Sponsor kutusunu göster</span><input id="rs-ad-on" type="checkbox" ${cfg.adEnabled?'checked':''}></label>
        <div class="grid-2">
          <div class="field"><label>Başlık</label><input id="rs-ad-t" type="text" value="${cfg.adTitle}"></div>
          <div class="field"><label>Alt Metin / Link</label><input id="rs-ad-s" type="text" value="${cfg.adSub}"></div>
        </div>
        <div class="grid-3">
          <div class="field"><label>Konum</label>
            <select id="rs-ad-pos">
              <option value="bottom-card" ${cfg.adPos==='bottom-card'?'selected':''}>Alt Kart</option>
              <option value="top-bar" ${cfg.adPos==='top-bar'?'selected':''}>Üst Şerit</option>
              <option value="top-right-badge" ${cfg.adPos==='top-right-badge'?'selected':''}>Sağ Üst Rozet</option>
            </select>
          </div>
          <div class="field"><label>Kutu Rengi</label><input id="rs-ad-bg" type="color" value="${cfg.adBg}"></div>
          <div class="field"><label>Vurgu Rengi</label><input id="rs-ad-ac" type="color" value="${cfg.adAccent}"></div>
        </div>
        <label class="btn btn-sm" style="text-align:center">🏷️ Reklam Logosu Yükle <input id="rs-ad-logo" type="file" accept="image/*" hidden></label>
      </div>

      <div class="sec">
        <div class="sec-title">📐 Video Çıktı & Dil</div>
        <div class="grid-3">
          <div class="field"><label>Format</label>
            <select id="rs-aspect">
              <option value="9:16" ${cfg.aspect==='9:16'?'selected':''}>9:16 Dikey</option>
              <option value="16:9" ${cfg.aspect==='16:9'?'selected':''}>16:9 Yatay</option>
            </select>
          </div>
          <div class="field"><label>Kalite</label>
            <select id="rs-qual">
              <option value="720" ${cfg.quality==='720'?'selected':''}>720p (Hızlı)</option>
              <option value="1080" ${cfg.quality==='1080'?'selected':''}>1080p HD</option>
            </select>
          </div>
          <div class="field"><label>Dil</label>
            <select id="rs-lang">
              <option value="tr" ${cfg.lang==='tr'?'selected':''}>Türkçe</option>
              <option value="en" ${cfg.lang==='en'?'selected':''}>English</option>
            </select>
          </div>
        </div>
      </div>
    `;

    const palGrid = container.querySelector('#rs-pal-grid');
    Object.entries(PALETTES).forEach(([k, p]) => {
      const b = document.createElement('button');
      b.className = 'pal-btn' + (cfg.palette === k ? ' active' : '');
      b.innerHTML = `<div class="pal-dots">${p.colors.slice(0,4).map(c=>`<span style="background:${c}"></span>`).join('')}</div><div class="pal-name">${p.name}</div>`;
      b.onclick = () => {
        cfg.palette = k; save();
        palGrid.querySelectorAll('.pal-btn').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        if (onUpdate) onUpdate(cfg);
      };
      palGrid.appendChild(b);
    });

    const bind = (sel, key, ev = 'input', isBool = false) => {
      const el = container.querySelector(sel);
      if (!el) return;
      el.addEventListener(ev, () => {
        cfg[key] = isBool ? el.checked : el.value;
        save();
        if (onUpdate) onUpdate(cfg);
      });
    };
    bind('#rs-wm-on', 'showWatermark', 'change', true);
    bind('#rs-ch-name', 'channelName');
    bind('#rs-wm-pos', 'wmPos', 'change');
    bind('#rs-wm-col', 'wmColor');
    bind('#rs-wm-sz', 'wmSize');
    bind('#rs-wm-op', 'wmOpacity');
    bind('#rs-bg-type', 'bgType', 'change');
    bind('#rs-bg-pat', 'bgPattern', 'change');
    bind('#rs-bg1', 'bgColor1');
    bind('#rs-bg2', 'bgColor2');
    bind('#rs-ad-on', 'adEnabled', 'change', true);
    bind('#rs-ad-t', 'adTitle');
    bind('#rs-ad-s', 'adSub');
    bind('#rs-ad-pos', 'adPos', 'change');
    bind('#rs-ad-bg', 'adBg');
    bind('#rs-ad-ac', 'adAccent');
    bind('#rs-aspect', 'aspect', 'change');
    bind('#rs-qual', 'quality', 'change');
    bind('#rs-lang', 'lang', 'change');

    const bindFile = (sel, key, setType) => {
      const el = container.querySelector(sel);
      if (!el) return;
      el.onchange = () => {
        const f = el.files?.[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          cfg[key] = rd.result;
          if (setType) { cfg.bgType = 'image'; container.querySelector('#rs-bg-type').value = 'image'; }
          refreshImages(); save();
          if (onUpdate) onUpdate(cfg);
        };
        rd.readAsDataURL(f);
      };
    };
    bindFile('#rs-bg-img', 'bgImageDataUrl', true);
    bindFile('#rs-ad-logo', 'adLogoDataUrl', false);
  }

  window.RS = Object.assign(window.RS || {}, {
    PALETTES,
    get cfg() { return cfg; },
    saveBrand: save,
    getDimensions,
    getPalette,
    drawBackground,
    drawBrandAndAd,
    mountBrandPanel,
  });
})();
