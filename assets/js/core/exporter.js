// Fast, Crash-Proof 9:16 MP4 Exporter (WebCodecs H.264 + AAC via Mp4Muxer + MediaRecorder fallback)
// Supports Quality Presets (720p 30fps Fast / 1080p 30fps HD / 1080p 60fps Ultra),
// Level 5.0 + software fallback, real ondequeue backpressure, and works even if never played/watched!
(function () {
  const PRESETS = {
    fast: { label: '720 × 1280 · 30 FPS (Hızlı)', width: 720, height: 1280, fps: 30, bitrate: 5_000_000 },
    hd30: { label: '1080 × 1920 · 30 FPS (Full HD)', width: 1080, height: 1920, fps: 30, bitrate: 8_000_000 },
    hd60: { label: '1080 × 1920 · 60 FPS (Ultra)', width: 1080, height: 1920, fps: 60, bitrate: 11_000_000 },
  };

  function createExportRunner(machineDef, config, seed) {
    if (machineDef.isCustom && machineDef.createSession) {
      const session = machineDef.createSession(Object.assign({}, config), seed, true);
      return {
        step(dt) { return session.step(dt) || []; },
        render(ctx) { session.render(ctx, 1080, 1920, config); },
        isDone() { return !!(session.isFinished && session.isFinished()); },
        getStatusText(frame, fps) {
          const st = session.getStats ? session.getStats() : null;
          return st && st.label ? `${(frame / fps).toFixed(1)} sn · ${st.label}` : `${(frame / fps).toFixed(1)} sn`;
        },
        getProgressHint(frame, maxFrames) {
          const st = session.getStats ? session.getStats() : null;
          if (st && typeof st.progress === 'number') return Math.min(88, Math.round(st.progress * 88));
          return Math.min(88, Math.round((frame / maxFrames) * 88));
        },
        dispose() { if (session.dispose) session.dispose(); },
      };
    }

    const world = new window.TRD.PhysicsWorld(machineDef, config, seed);
    let afterBreak = 0;
    const postBreakFrames = (fps) => Math.round(2.6 * fps);
    return {
      step(dt) {
        const evs = world.step(dt);
        if (world.broken) afterBreak++;
        return evs;
      },
      render(ctx) { window.TRD.renderer.renderFrame(ctx, world, config); },
      isDone(fps) { return world.broken && afterBreak >= postBreakFrames(fps || 30); },
      getStatusText(frame, fps) {
        return `${(frame / fps).toFixed(1)} sn · ${world.balls.length} top`;
      },
      getProgressHint(frame, maxFrames, fps) {
        const pbf = postBreakFrames(fps || 30);
        const est = world.broken
          ? frame + (pbf - afterBreak)
          : Math.max(frame + Math.round(2 * (fps || 30)), Math.min(maxFrames, Math.round(maxFrames * 0.72)));
        return Math.min(88, Math.round((frame / est) * 88));
      },
      dispose() {},
    };
  }

  async function pickVideoEncoderConfig(W, H, FPS, bitrate) {
    // Try Level 5.0 first (handles 1080x1920 portrait cleanly on Chrome desktop & Android), then 4.2, then 3.1
    const codecs = ['avc1.640032', 'avc1.4d0032', 'avc1.64002a', 'avc1.4d002a', 'avc1.42002a', 'avc1.42001f'];
    const accelModes = ['no-preference', 'prefer-software'];
    for (const hardwareAcceleration of accelModes) {
      for (const codec of codecs) {
        const cfg = {
          codec,
          width: W,
          height: H,
          bitrate,
          framerate: FPS,
          hardwareAcceleration,
          latencyMode: 'quality',
        };
        try {
          const check = await VideoEncoder.isConfigSupported(cfg);
          if (check && check.supported) return cfg;
        } catch (_) {}
      }
    }
    return null;
  }

  async function exportVideo({ machineDef, config, seed, maxDuration = 32, quality = 'fast', onProgress, signal }) {
    const preset = PRESETS[quality] || PRESETS.fast;

    if (machineDef && machineDef.uses3DObject && window.TRD.THREE_STUDIO && window.TRD.THREE_STUDIO.ensureObjectLoaded) {
      if (onProgress) onProgress({ pct: 1, phase: '3D model yükleniyor...' });
      await window.TRD.THREE_STUDIO.ensureObjectLoaded(config.object3d || 'avocado');
    }

    const useWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' && typeof Mp4Muxer !== 'undefined';

    if (useWebCodecs) {
      // Try hardware/default first, then automatically retry once with pure software H.264 before MediaRecorder
      for (const forceSoft of [false, true]) {
        try {
          return await exportWebCodecsMP4({ machineDef, config, seed, maxDuration, preset, forceSoft, onProgress, signal });
        } catch (err) {
          if (err && err.name === 'AbortError') throw err;
          console.warn(`WebCodecs MP4 (soft=${forceSoft}) failed:`, err);
          if (forceSoft) break;
        }
      }
    }
    return await exportMediaRecorderFallback({ machineDef, config, seed, maxDuration, preset, onProgress, signal });
  }

  async function exportWebCodecsMP4({ machineDef, config, seed, maxDuration, preset, forceSoft, onProgress, signal }) {
    const W = preset.width, H = preset.height, FPS = preset.fps, sampleRate = 48000;

    let encCfg = await pickVideoEncoderConfig(W, H, FPS, preset.bitrate);
    if (!encCfg) throw new Error('H.264 encoder desteklenmiyor');
    if (forceSoft) encCfg = Object.assign({}, encCfg, { hardwareAcceleration: 'prefer-software' });

    let hasAudioEncoder = false;
    if (typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
      try {
        const sup = await AudioEncoder.isConfigSupported({
          codec: 'mp4a.40.2', sampleRate, numberOfChannels: 2, bitrate: 160000,
        });
        hasAudioEncoder = !!(sup && sup.supported);
      } catch (_) {}
    }

    const muxer = new Mp4Muxer.Muxer({
      target: new Mp4Muxer.ArrayBufferTarget(),
      video: { codec: 'avc', width: W, height: H },
      audio: hasAudioEncoder ? { codec: 'aac', sampleRate, numberOfChannels: 2 } : undefined,
      fastStart: 'in-memory',
    });

    let encoderError = null;
    let dequeueResolver = null;
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => {
        encoderError = e;
        if (dequeueResolver) { const r = dequeueResolver; dequeueResolver = null; r(); }
      },
    });
    videoEncoder.ondequeue = () => {
      if (dequeueResolver && videoEncoder.encodeQueueSize <= 2) {
        const r = dequeueResolver;
        dequeueResolver = null;
        r();
      }
    };

    videoEncoder.configure(encCfg);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });

    // Scale shared Three.js WebGL canvas to export resolution (2.25x faster at 720x1280!)
    const S3D = window.TRD.THREE_STUDIO;
    if (S3D && S3D.setRenderSize) S3D.setRenderSize(W, H);

    const runner = createExportRunner(machineDef, config, seed);
    const maxFrames = Math.floor(maxDuration * FPS);
    let frame = 0;
    const allAudioEvents = [];
    const scaleX = W / 1080;
    const scaleY = H / 1920;

    try {
      if (onProgress) onProgress({ pct: 2, phase: `Hazırlanıyor (${preset.label})...`, frame: 0 });

      while (frame < maxFrames) {
        if (signal && signal.aborted) {
          try { videoEncoder.close(); } catch (_) {}
          const ab = new Error('İptal edildi');
          ab.name = 'AbortError';
          throw ab;
        }
        if (encoderError) throw encoderError;

        const evs = runner.step(1 / FPS);
        for (let i = 0; i < evs.length; i++) {
          const ev = Object.assign({}, evs[i]);
          if (ev.t == null) ev.t = frame / FPS;
          allAudioEvents.push(ev);
        }

        // Virtual 1080x1920 coordinate space scaled cleanly to W x H!
        ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
        runner.render(ctx);

        const timestamp = Math.round((frame * 1_000_000) / FPS);
        const vf = new VideoFrame(canvas, { timestamp, duration: Math.round(1_000_000 / FPS) });
        videoEncoder.encode(vf, { keyFrame: frame % (FPS * 2) === 0 });
        vf.close();

        // Real backpressure: never let Chrome accumulate > 3 frames in RAM!
        if (videoEncoder.encodeQueueSize >= 3) {
          await new Promise((resolve) => {
            dequeueResolver = resolve;
            setTimeout(resolve, 60);
          });
        } else if (frame % 6 === 0) {
          await new Promise((r) => setTimeout(r, 0));
        }

        frame++;
        if (runner.isDone(FPS)) break;

        if (onProgress && frame % 4 === 0) {
          onProgress({
            pct: runner.getProgressHint(frame, maxFrames, FPS),
            phase: `Render: ${runner.getStatusText(frame, FPS)}`,
            frame,
          });
        }
      }
    } finally {
      runner.dispose();
      if (S3D && S3D.setRenderSize) S3D.setRenderSize(1080, 1920);
    }

    if (encoderError) throw encoderError;
    if (onProgress) onProgress({ pct: 90, phase: 'Video kodlaması tamamlanıyor...' });
    await videoEncoder.flush();
    videoEncoder.close();

    const totalDur = Math.max(0.5, frame / FPS);
    if (hasAudioEncoder) {
      try {
        if (onProgress) onProgress({ pct: 93, phase: 'Ses efekti ekleniyor...' });
        const audioBuffer = await window.TRD.audio.renderOfflineTrack(allAudioEvents, totalDur, sampleRate);
        const audioEncoder = new AudioEncoder({
          output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
          error: (e) => { console.warn('AudioEncoder error:', e); },
        });
        audioEncoder.configure({
          codec: 'mp4a.40.2', sampleRate, numberOfChannels: 2, bitrate: 160000,
        });

        const ch0 = audioBuffer.getChannelData(0);
        const ch1 = audioBuffer.getChannelData(1);
        const totalSamples = Math.min(ch0.length, Math.ceil(totalDur * sampleRate));
        const chunkLen = 4096;

        for (let off = 0; off < totalSamples; off += chunkLen) {
          const n = Math.min(chunkLen, totalSamples - off);
          const planar = new Float32Array(n * 2);
          planar.set(ch0.subarray(off, off + n), 0);
          planar.set(ch1.subarray(off, off + n), n);
          const ad = new AudioData({
            format: 'f32-planar',
            sampleRate,
            numberOfFrames: n,
            numberOfChannels: 2,
            timestamp: Math.round((off / sampleRate) * 1_000_000),
            data: planar,
          });
          audioEncoder.encode(ad);
          ad.close();
        }
        await audioEncoder.flush();
        audioEncoder.close();
      } catch (audioErr) {
        console.warn('Audio mux skipped safely:', audioErr);
      }
    }

    if (onProgress) onProgress({ pct: 98, phase: 'MP4 dosyası paketleniyor...' });
    muxer.finalize();
    const { buffer } = muxer.target;
    const blob = new Blob([buffer], { type: 'video/mp4' });
    return { blob, ext: 'mp4', duration: totalDur, frames: frame, width: W, height: H, fps: FPS };
  }

  async function exportMediaRecorderFallback({ machineDef, config, seed, maxDuration, preset, onProgress, signal }) {
    const W = preset.width, H = preset.height, FPS = preset.fps;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { alpha: false });

    const mimeCandidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const stream = canvas.captureStream(FPS);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: preset.bitrate });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };

    const done = new Promise((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    });

    const S3D = window.TRD.THREE_STUDIO;
    if (S3D && S3D.setRenderSize) S3D.setRenderSize(W, H);

    const runner = createExportRunner(machineDef, config, seed);
    recorder.start(250);

    const startMs = performance.now();
    let frame = 0;
    const maxFrames = Math.floor(maxDuration * FPS);
    const scaleX = W / 1080;
    const scaleY = H / 1920;

    try {
      while (frame < maxFrames) {
        if (signal && signal.aborted) {
          recorder.stop();
          const ab = new Error('İptal edildi');
          ab.name = 'AbortError';
          throw ab;
        }
        runner.step(1 / FPS);
        ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
        runner.render(ctx);
        frame++;
        if (runner.isDone(FPS)) break;
        if (onProgress && frame % 5 === 0) {
          onProgress({
            pct: runner.getProgressHint(frame, maxFrames, FPS),
            phase: `Canlı kayıt: ${runner.getStatusText(frame, FPS)}`,
            frame,
          });
        }
        const wait = (frame / FPS) * 1000 - (performance.now() - startMs);
        await new Promise((r) => setTimeout(r, Math.max(0, wait)));
      }
    } finally {
      runner.dispose();
      if (S3D && S3D.setRenderSize) S3D.setRenderSize(1080, 1920);
    }

    recorder.stop();
    const blob = await done;
    return { blob, ext, duration: frame / FPS, frames: frame, width: W, height: H, fps: FPS };
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 5000);
  }

  window.TRD = window.TRD || {};
  window.TRD.exporter = { PRESETS, exportVideo, triggerDownload };
})();
