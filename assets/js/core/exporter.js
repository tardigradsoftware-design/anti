// Deterministic 1080x1920 60fps MP4 Exporter (WebCodecs H.264 + AAC via bundled Mp4Muxer)
// Falls back cleanly to MediaRecorder if WebCodecs is unavailable.
(function () {
  async function exportVideo({ machineDef, config, seed, maxDuration = 35, onProgress, signal }) {
    const useWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined' && typeof Mp4Muxer !== 'undefined';

    if (useWebCodecs) {
      try {
        return await exportWebCodecsMP4({ machineDef, config, seed, maxDuration, onProgress, signal });
      } catch (err) {
        if (err && err.name === 'AbortError') throw err;
        console.warn('WebCodecs MP4 failed, falling back to MediaRecorder:', err);
      }
    }
    return await exportMediaRecorderFallback({ machineDef, config, seed, maxDuration, onProgress, signal });
  }

  async function exportWebCodecsMP4({ machineDef, config, seed, maxDuration, onProgress, signal }) {
    const W = 1080;
    const H = 1920;
    const FPS = 60;
    const sampleRate = 48000;

    // Check AAC AudioEncoder support
    let hasAudioEncoder = false;
    if (typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined') {
      try {
        const sup = await AudioEncoder.isConfigSupported({
          codec: 'mp4a.40.2',
          sampleRate,
          numberOfChannels: 2,
          bitrate: 192000,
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
    const videoEncoder = new VideoEncoder({
      output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
      error: (e) => { encoderError = e; },
    });

    // Pick best supported H.264 AVC profile
    const codecsToTry = ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a'];
    let chosenCodec = codecsToTry[0];
    for (const c of codecsToTry) {
      try {
        const check = await VideoEncoder.isConfigSupported({
          codec: c, width: W, height: H, bitrate: 10_000_000, framerate: FPS,
        });
        if (check && check.supported) { chosenCodec = c; break; }
      } catch (_) {}
    }

    videoEncoder.configure({
      codec: chosenCodec,
      width: W,
      height: H,
      bitrate: 10_000_000,
      framerate: FPS,
    });

    // Offscreen 1080x1920 render canvas
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { alpha: false });

    // Create deterministic cloned physics world with the EXACT same seed
    const world = new window.TRD.PhysicsWorld(machineDef, config, seed);
    const maxFrames = Math.floor(maxDuration * FPS);
    const postBreakFrames = Math.floor(2.6 * FPS);
    let afterBreak = 0;
    let frame = 0;
    const allAudioEvents = [];

    if (onProgress) onProgress({ pct: 1, phase: 'Kareler işleniyor (1080×1920 @ 60fps)...', frame: 0 });

    while (frame < maxFrames) {
      if (signal && signal.aborted) {
        videoEncoder.close();
        const ab = new Error('İptal edildi');
        ab.name = 'AbortError';
        throw ab;
      }
      if (encoderError) throw encoderError;

      const evs = world.step(1 / FPS);
      for (let i = 0; i < evs.length; i++) {
        allAudioEvents.push(Object.assign({}, evs[i]));
      }

      window.TRD.renderer.renderFrame(ctx, world, config);

      const timestamp = Math.round((frame * 1_000_000) / FPS);
      const vf = new VideoFrame(canvas, { timestamp, duration: Math.round(1_000_000 / FPS) });
      videoEncoder.encode(vf, { keyFrame: frame % 120 === 0 });
      vf.close();

      // Backpressure so memory never spikes on mobile
      if (videoEncoder.encodeQueueSize > 10) {
        await new Promise((r) => setTimeout(r, 8));
      } else if (frame % 6 === 0) {
        await new Promise((r) => setTimeout(r, 0));
      }

      frame++;

      if (world.broken) {
        afterBreak++;
        if (afterBreak >= postBreakFrames) break;
      }

      if (onProgress && frame % 4 === 0) {
        const estTotal = world.broken
          ? frame + (postBreakFrames - afterBreak)
          : Math.max(frame + 120, Math.min(maxFrames, Math.round(maxFrames * 0.72)));
        const pct = Math.min(88, Math.round((frame / estTotal) * 88));
        onProgress({
          pct,
          phase: `Video render: ${(frame / FPS).toFixed(1)} sn (${world.balls.length} top)`,
          frame,
        });
      }
    }

    if (onProgress) onProgress({ pct: 90, phase: 'Video kodlaması tamamlanıyor...' });
    await videoEncoder.flush();
    videoEncoder.close();

    // Render and encode synchronized stereo AAC audio track
    const totalDur = frame / FPS;
    if (hasAudioEncoder) {
      if (onProgress) onProgress({ pct: 93, phase: 'Ses efekti senkronize ediliyor...' });
      const audioBuffer = await window.TRD.audio.renderOfflineTrack(allAudioEvents, totalDur, sampleRate);
      const audioEncoder = new AudioEncoder({
        output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
        error: (e) => { console.warn('AudioEncoder error:', e); },
      });
      audioEncoder.configure({
        codec: 'mp4a.40.2',
        sampleRate,
        numberOfChannels: 2,
        bitrate: 192000,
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
    }

    if (onProgress) onProgress({ pct: 98, phase: 'MP4 dosyası hazırlanıyor...' });
    muxer.finalize();
    const { buffer } = muxer.target;
    const blob = new Blob([buffer], { type: 'video/mp4' });
    return { blob, ext: 'mp4', duration: totalDur, frames: frame, finalBalls: world.breakCount || world.balls.length };
  }

  async function exportMediaRecorderFallback({ machineDef, config, seed, maxDuration, onProgress, signal }) {
    const W = 1080, H = 1920, FPS = 60;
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
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 9_000_000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };

    const done = new Promise((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    });

    const world = new window.TRD.PhysicsWorld(machineDef, config, seed);
    recorder.start(250);

    const startMs = performance.now();
    let frame = 0;
    let afterBreak = 0;
    const maxFrames = Math.floor(maxDuration * FPS);

    while (frame < maxFrames) {
      if (signal && signal.aborted) {
        recorder.stop();
        const ab = new Error('İptal edildi');
        ab.name = 'AbortError';
        throw ab;
      }
      world.step(1 / FPS);
      window.TRD.renderer.renderFrame(ctx, world, config);
      frame++;
      if (world.broken) {
        afterBreak++;
        if (afterBreak >= FPS * 2.4) break;
      }
      if (onProgress && frame % 6 === 0) {
        onProgress({
          pct: Math.min(95, Math.round((frame / maxFrames) * 95)),
          phase: `Canlı kayıt: ${(frame / FPS).toFixed(1)} sn`,
          frame,
        });
      }
      const targetElapsed = (frame / FPS) * 1000;
      const wait = targetElapsed - (performance.now() - startMs);
      await new Promise((r) => setTimeout(r, Math.max(0, wait)));
    }

    recorder.stop();
    const blob = await done;
    return { blob, ext, duration: frame / FPS, frames: frame, finalBalls: world.breakCount || world.balls.length };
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
    }, 3000);
  }

  window.TRD = window.TRD || {};
  window.TRD.exporter = { exportVideo, triggerDownload };
})();
