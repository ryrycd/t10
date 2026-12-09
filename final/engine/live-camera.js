// live-camera.js: webcam for S14's live Polaroid. start() is called by the engine on the first user gesture (never on stage:
// the permission is granted during the tech check; START_SHOW.bat also passes --use-fake-ui-for-media-stream so no prompt appears).
// snap() returns a 1920x1080 cover-cropped canvas, or null if there is no live frame. Scenes: null -> use the fallback photo.
export function createLiveCamera(opts = {}) {
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.autoplay = true;
  video.setAttribute('aria-hidden', 'true');
  // keep it in the DOM (some browsers pause hidden, detached videos) but invisible
  video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none;z-index:-1';
  document.body.appendChild(video);
  let stream = null, status = opts.disabled ? 'off (disabled by ?cam=0)' : 'not started (needs first click)', started = false;
  const cam = {
    video,
    get status() { return status; },
    get live() { return !!stream && video.readyState >= 2 && video.videoWidth > 0; },
    async start() {
      if (started || opts.disabled) return; started = true;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status = 'unavailable (no mediaDevices; needs file:// or https)'; return; }
      status = 'requesting...';
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
        video.srcObject = stream;
        await video.play().catch(() => {});
        const tr = stream.getVideoTracks()[0];
        status = `live ${video.videoWidth || '?'}x${video.videoHeight || '?'} (${(tr && tr.label) || 'camera'})`;
        video.addEventListener('loadedmetadata', () => { status = `live ${video.videoWidth}x${video.videoHeight} (${(tr && tr.label) || 'camera'})`; });
        if (tr) tr.addEventListener('ended', () => { status = 'ended (camera unplugged?)'; stream = null; });
      } catch (e) { status = 'failed: ' + (e && (e.name || e.message) || e); stream = null; }
    },
    // 1920x1080 canvas, cover-cropped from the live frame. mirror: true flips it like a selfie preview.
    snap(o = {}) {
      if (!cam.live) return null;
      const W = o.width || 1920, H = o.height || 1080;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      const vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh);
      const dw = vw * s, dh = vh * s;
      try {
        if (o.mirror) { g.translate(W, 0); g.scale(-1, 1); }
        g.drawImage(video, (W - dw) / 2, (H - dh) / 2, dw, dh);
      } catch (e) { return null; }
      return c;
    },
    stop() { if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; status = 'stopped'; },
  };
  return cam;
}
