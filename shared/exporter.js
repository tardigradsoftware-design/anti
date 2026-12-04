// Universal Offline Fast H.264+AAC MP4 Exporter + MediaRecorder Fallback
(function () {
  function buildMp4(vSamples, avcC, aSamples, aacCfg, width, height, fps, sampleRate) {
    const u32 = v => new Uint8Array([(v>>>24)&255,(v>>>16)&255,(v>>>8)&255,v&255]);
    const u16 = v => new Uint8Array([(v>>>8)&255,v&255]);
    const str = s => Uint8Array.from([...s].map(c => c.charCodeAt(0)));
    const cat = (...arrs) => {
      let n=0; for (const a of arrs) n+=a.length;
      const o=new Uint8Array(n); let p=0; for (const a of arrs) { o.set(a,p); p+=a.length; } return o;
    };
    const box = (type, ...parts) => { const body=cat(...parts); return cat(u32(body.length+8), str(type), body); };
    const fullBox = (type, ver, flags, ...parts) => box(type, new Uint8Array([ver,(flags>>>16)&255,(flags>>>8)&255,flags&255]), ...parts);

    const vTimescale = fps * 1000, vStep = 1000, vDur = vSamples.length * vStep;
    const mvhdDur = Math.round((vSamples.length / fps) * 1000);
    const ftyp = box('ftyp', str('isom'), u32(512), str('isom'), str('iso2'), str('avc1'), str('mp41'));

    let mdatSize = 8, cur = ftyp.length + 8;
    const vOffsets = [], aOffsets = [];
    for (const s of vSamples) { vOffsets.push(cur); cur += s.data.length; mdatSize += s.data.length; }
    for (const s of aSamples) { aOffsets.push(cur); cur += s.data.length; mdatSize += s.data.length; }

    const avc1 = box('avc1',
      new Uint8Array(6), u16(1), new Uint8Array(16), u16(width), u16(height),
      u32(0x00480000), u32(0x00480000), u32(0), u16(1), new Uint8Array(32), u16(0x0018), u16(0xFFFF),
      box('avcC', avcC)
    );
    const vKeys = []; vSamples.forEach((s, i) => { if (s.key) vKeys.push(i + 1); });
    const dref = fullBox('dref', 0, 0, u32(1), fullBox('url ', 0, 1));
    const vTrak = box('trak',
      fullBox('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(mvhdDur), new Uint8Array(8), u16(0), u16(0), u16(0), u16(0),
        u32(0x00010000),u32(0),u32(0), u32(0),u32(0x00010000),u32(0), u32(0),u32(0),u32(0x40000000), u32(width<<16), u32(height<<16)),
      box('mdia',
        fullBox('mdhd', 0, 0, u32(0), u32(0), u32(vTimescale), u32(vDur), u16(0x55C4), u16(0)),
        fullBox('hdlr', 0, 0, u32(0), str('vide'), new Uint8Array(12), str('VideoHandler\0')),
        box('minf', fullBox('vmhd', 0, 1, new Uint8Array(8)), box('dinf', dref), box('stbl',
          fullBox('stsd', 0, 0, u32(1), avc1),
          fullBox('stts', 0, 0, u32(1), u32(vSamples.length), u32(vStep)),
          fullBox('stss', 0, 0, u32(vKeys.length), ...vKeys.map(k => u32(k))),
          fullBox('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
          fullBox('stsz', 0, 0, u32(0), u32(vSamples.length), ...vSamples.map(s => u32(s.data.length))),
          fullBox('stco', 0, 0, u32(vOffsets.length), ...vOffsets.map(o => u32(o)))
        ))
      )
    );

    const tracks = [vTrak];
    if (aSamples.length > 0 && aacCfg && aacCfg.length > 0) {
      const aDur = aSamples.length * 1024;
      const esds = cat(
        new Uint8Array([0x03, 23 + aacCfg.length, 0x00, 0x02, 0x00,
          0x04, 15 + aacCfg.length, 0x40, 0x15, 0x00, 0x00, 0x00, 0x00, 0x02, 0xEE, 0x00, 0x00, 0x02, 0xEE, 0x00,
          0x05, aacCfg.length]),
        aacCfg, new Uint8Array([0x06, 0x01, 0x02])
      );
      const mp4a = box('mp4a', new Uint8Array(6), u16(1), new Uint8Array(8), u16(1), u16(16), u16(0), u16(0), u32(sampleRate << 16), fullBox('esds', 0, 0, esds));
      tracks.push(box('trak',
        fullBox('tkhd', 0, 3, u32(0), u32(0), u32(2), u32(0), u32(mvhdDur), new Uint8Array(8), u16(0), u16(0), u16(0x0100), u16(0),
          u32(0x00010000),u32(0),u32(0), u32(0),u32(0x00010000),u32(0), u32(0),u32(0),u32(0x40000000), u32(0), u32(0)),
        box('mdia',
          fullBox('mdhd', 0, 0, u32(0), u32(0), u32(sampleRate), u32(aDur), u16(0x55C4), u16(0)),
          fullBox('hdlr', 0, 0, u32(0), str('soun'), new Uint8Array(12), str('SoundHandler\0')),
          box('minf', fullBox('smhd', 0, 0, new Uint8Array(4)), box('dinf', dref), box('stbl',
            fullBox('stsd', 0, 0, u32(1), mp4a),
            fullBox('stts', 0, 0, u32(1), u32(aSamples.length), u32(1024)),
            fullBox('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
            fullBox('stsz', 0, 0, u32(0), u32(aSamples.length), ...aSamples.map(s => u32(s.data.length))),
            fullBox('stco', 0, 0, u32(aOffsets.length), ...aOffsets.map(o => u32(o)))
          ))
        )
      ));
    }

    const moov = box('moov',
      fullBox('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(mvhdDur), u32(0x00010000), u16(0x0100), new Uint8Array(10),
        u32(0x00010000),u32(0),u32(0), u32(0),u32(0x00010000),u32(0), u32(0),u32(0),u32(0x40000000), new Uint8Array(24), u32(tracks.length + 1)),
      ...tracks
    );
    const parts = [ftyp, u32(mdatSize), str('mdat')];
    for (const s of vSamples) parts.push(s.data);
    for (const s of aSamples) parts.push(s.data);
    parts.push(moov);
    return new Blob(parts, { type: 'video/mp4' });
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  // Deterministic Offline Fast Export (no need to watch video in real time!)
  // opts: { canvas, fps, maxDurationSec, fileName, onProgress(pct, msg), setup(), step(dt, t, emitSfx) -> doneBool, render() }
  async function exportFastMp4(opts) {
    const { canvas, fileName, onProgress, setup, step, render } = opts;
    const fps = opts.fps || 30;
    const dt = 1 / fps;
    const maxFrames = Math.ceil((opts.maxDurationSec || 120) * fps);
    const W = canvas.width, H = canvas.height;

    if (typeof VideoEncoder === 'undefined') {
      return exportLiveFallback(opts);
    }

    const vSamples = [];
    let avcC = null;
    const vEnc = new VideoEncoder({
      output: (chunk, meta) => {
        if (!avcC && meta?.decoderConfig?.description) avcC = new Uint8Array(meta.decoderConfig.description);
        const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
        vSamples.push({ data, key: chunk.type === 'key' });
      },
      error: e => { throw e; },
    });

    const codec = (W * H > 1280 * 720) ? 'avc1.420028' : 'avc1.42001f';
    vEnc.configure({
      codec, width: W, height: H,
      bitrate: W >= 1080 ? 8_500_000 : 5_500_000,
      framerate: fps,
      avc: { format: 'avc' },
    });

    const sfxEvents = [];
    const emitSfx = (ev) => sfxEvents.push(ev);

    setup();
    let frame = 0;
    let done = false;
    while (!done && frame < maxFrames) {
      done = !!step(dt, frame * dt, emitSfx);
      render();
      const vf = new VideoFrame(canvas, { timestamp: Math.round(frame * (1_000_000 / fps)), duration: Math.round(1_000_000 / fps) });
      vEnc.encode(vf, { keyFrame: frame % (fps * 2) === 0 });
      vf.close();
      frame++;
      if (frame % 10 === 0) {
        const pct = Math.min(82, Math.round((frame / Math.max(60, (opts.estSec || 25) * fps)) * 82));
        if (onProgress) onProgress(pct, `Kare işleniyor: ${frame} (${(frame / fps).toFixed(1)}s)`);
        await new Promise(r => setTimeout(r, 0));
      }
    }
    await vEnc.flush();
    vEnc.close();

    // Synthesize & encode AAC audio
    const aSamples = [];
    let aacCfg = null;
    const SR = 48000;
    const totalSec = Math.max(0.5, frame / fps);
    if (!window.RS.audio.muted && typeof AudioEncoder !== 'undefined' && sfxEvents.length > 0) {
      if (onProgress) onProgress(88, 'ASMR ses hazırlanıyor...');
      await new Promise(r => setTimeout(r, 0));
      const rendered = await window.RS.renderOfflineAudio(sfxEvents, totalSec, SR);
      if (rendered) {
        const pcm = rendered.getChannelData(0);
        const sup = await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', numberOfChannels: 1, sampleRate: SR, bitrate: 128000 });
        if (sup.supported) {
          const aEnc = new AudioEncoder({
            output: (chunk, meta) => {
              if (!aacCfg && meta?.decoderConfig?.description) aacCfg = new Uint8Array(meta.decoderConfig.description);
              const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data);
              aSamples.push({ data });
            },
            error: () => {},
          });
          aEnc.configure({ codec: 'mp4a.40.2', numberOfChannels: 1, sampleRate: SR, bitrate: 128000 });
          for (let off = 0; off < pcm.length; off += 1024) {
            const slice = new Float32Array(1024);
            slice.set(pcm.subarray(off, Math.min(pcm.length, off + 1024)));
            const ad = new AudioData({ format: 'f32', sampleRate: SR, numberOfFrames: 1024, numberOfChannels: 1, timestamp: Math.round((off / SR) * 1_000_000), data: slice });
            aEnc.encode(ad); ad.close();
          }
          await aEnc.flush(); aEnc.close();
        }
      }
    }

    if (onProgress) onProgress(98, 'MP4 paketleniyor...');
    const blob = buildMp4(vSamples, avcC, aSamples, aacCfg, W, H, fps, SR);
    triggerDownload(blob, fileName.endsWith('.mp4') ? fileName : fileName + '.mp4');
    return { sizeMB: (blob.size / 1048576).toFixed(1), sec: totalSec.toFixed(1) };
  }

  function exportLiveFallback(opts) {
    return new Promise((resolve) => {
      const { canvas, fileName, onProgress, setup, step, render } = opts;
      const fps = 30, dt = 1 / fps;
      const stream = new MediaStream([
        ...canvas.captureStream(fps).getVideoTracks(),
        ...window.RS.audio.getStream().getAudioTracks(),
      ]);
      const mime = ['video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)) || '';
      const rec = new MediaRecorder(stream, { mimeType: mime || undefined, videoBitsPerSecond: 6000000 });
      const chunks = [];
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      rec.onstop = () => {
        const ext = mime.includes('mp4') ? '.mp4' : '.webm';
        const blob = new Blob(chunks, { type: mime || 'video/webm' });
        triggerDownload(blob, fileName.replace(/\.(mp4|webm)$/i, '') + ext);
        resolve({ sizeMB: (blob.size / 1048576).toFixed(1), sec: (frame / fps).toFixed(1) });
      };
      setup();
      rec.start(200);
      let frame = 0;
      const iv = setInterval(() => {
        const done = step(dt, frame * dt, ev => window.RS.audio.play(ev));
        render();
        frame++;
        if (onProgress) onProgress(Math.min(95, Math.round((frame / ((opts.estSec || 25) * fps)) * 95)), `Kaydediliyor... ${(frame / fps).toFixed(1)}s`);
        if (done || frame > (opts.maxDurationSec || 120) * fps) { clearInterval(iv); rec.stop(); }
      }, 1000 / fps);
    });
  }

  window.RS = Object.assign(window.RS || {}, { exportFastMp4, triggerDownload });
})();
