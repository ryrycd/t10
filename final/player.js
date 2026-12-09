// Team 10 film player. Offline, file:// safe (manifest is a script, no fetch). Every cue: intro video -> seamless hold loop
// (or a poster still with slow drift). Audio beds crossfade on cue; same bed name continues across cues.
// Keys: SPACE/RIGHT next, LEFT back, B black, F fullscreen, R replay, G+digits+Enter jump, [ ] volume, P status, M mute.
(function () {
  const M = window.FILM_MANIFEST; const cues = M.cues;
  const stage = document.getElementById('stage'), black = document.getElementById('black'), hud = document.getElementById('hud');
  const gate = document.getElementById('gate'), pol = document.getElementById('polaroid'), snapC = document.getElementById('snap');
  let idx = -1, master = 0.9, muted = false, jumpBuf = null, current = null, started = false;
  const log = [];
  function note(s) { log.push(s); if (log.length > 6) log.shift(); drawHud(); }

  // ---------------------------------------------------------------- visuals
  function makeVideo(src) {
    const v = document.createElement('video'); v.className = 'layer'; v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.src = src; return v;
  }
  function makeImg(src, drift) { const i = document.createElement('img'); i.className = 'layer' + (drift ? ' drift' : ''); i.src = src; return i; }

  function showCue(c) {
    const old = current; const layers = [];
    const poster = c.poster ? makeImg(c.poster, !c.intro && !c.loop) : null;
    if (poster) { stage.appendChild(poster); layers.push(poster); if (!c.intro) requestAnimationFrame(() => poster.classList.add('on')); }
    let intro = null, loop = null;
    if (c.loop) { loop = makeVideo(c.loop); loop.loop = true; stage.appendChild(loop); layers.push(loop); loop.load(); }
    if (c.intro) {
      intro = makeVideo(c.intro); stage.appendChild(intro); layers.push(intro);
      const goLoop = () => {
        if (!loop) { // no loop file: reveal the poster still underneath and let it drift slowly
          if (poster && !c.holdLastFrame) { poster.style.transition = 'none'; poster.classList.add('on', 'drift'); intro.style.transition = 'opacity .3s linear'; intro.classList.remove('on'); }
          return;
        }
        loop.currentTime = 0; loop.play().then(() => { loop.classList.add('on'); loop.style.transition = 'none'; setTimeout(() => { intro.classList.remove('on'); intro.pause(); }, 80); })
          .catch(e => { note('loop play fail ' + e.name); if (poster) { poster.style.transition = 'none'; poster.classList.add('on', 'drift'); } intro.classList.remove('on'); });
      };
      intro.addEventListener('ended', goLoop);
      intro.addEventListener('error', () => { note('intro failed ' + c.id); goLoop(); });
      intro.play().then(() => intro.classList.add('on')).catch(e => { note('intro play fail ' + e.name); goLoop(); });
    } else if (loop) {
      loop.play().then(() => loop.classList.add('on')).catch(e => { note('loop fail ' + e.name); if (poster) poster.classList.add('on', 'drift'); });
    }
    if (loop) loop.addEventListener('error', () => note('loop failed ' + c.id));
    current = { cue: c, layers };
    if (old) { old.layers.forEach(l => l.classList.remove('on')); setTimeout(() => old.layers.forEach(l => { if (l.pause) l.pause(); l.remove(); }), 900); }
    black.classList.toggle('on', !!c.black);
    // live polaroid
    pol.classList.remove('on', 'dev');
    if (c.polaroid) setTimeout(() => takePolaroid(), (c.polaroid.at || 2) * 1000);
  }

  // ---------------------------------------------------------------- live camera (cue 21)
  const camVideo = document.createElement('video'); camVideo.muted = true; camVideo.playsInline = true;
  camVideo.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1';
  document.body.appendChild(camVideo);
  let camStatus = 'not started';
  async function startCam() {
    if (!M.camera || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { camStatus = 'unavailable'; return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      camVideo.srcObject = s; await camVideo.play(); camStatus = 'live';
    } catch (e) { camStatus = 'failed ' + (e.name || e); }
    drawHud();
  }
  function takePolaroid() {
    const g = snapC.getContext('2d'); const W = snapC.width, H = snapC.height;
    let ok = false;
    if (camVideo.videoWidth > 0) {
      const vw = camVideo.videoWidth, vh = camVideo.videoHeight, s = Math.max(W / vw, H / vh);
      try { g.drawImage(camVideo, (W - vw * s) / 2, (H - vh * s) / 2, vw * s, vh * s); ok = true; } catch (e) {}
    }
    if (!ok && M.polaroidFallback) {
      const im = new Image(); im.onload = () => { const s = Math.max(W / im.width, H / im.height); g.drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); };
      im.src = M.polaroidFallback;
    }
    playSfx(M.shutter, 0.8);
    pol.classList.add('on'); setTimeout(() => pol.classList.add('dev'), 400);
    note('polaroid ' + (ok ? 'LIVE' : 'fallback'));
  }

  // ---------------------------------------------------------------- audio
  // Tier 1: Web Audio buffers (sample-accurate gapless loops; needs the launcher's --allow-file-access-from-files).
  // Tier 2 (automatic fallback): <audio loop> elements.
  let AC = null; const bufs = {}; let waOK = false;
  async function loadBuffers() {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const files = new Set(); cues.forEach(c => { if (c.bed) files.add(c.bed); [].concat(c.sfx || []).forEach(s => files.add(s.src || s)); });
      if (M.shutter) files.add(M.shutter);
      const load = f => new Promise((res, rej) => { const x = new XMLHttpRequest(); x.open('GET', f); x.responseType = 'arraybuffer';
        x.onload = () => (x.status === 0 || x.status === 200) && x.response ? res(x.response) : rej(new Error('status ' + x.status)); x.onerror = () => rej(new Error('xhr')); x.send(); });
      await Promise.all([...files].map(async f => { bufs[f] = await AC.decodeAudioData(await load(f)); }));
      waOK = true; note('audio: webaudio ' + files.size + ' files');
    } catch (e) { waOK = false; note('audio: fallback <audio> (' + e.message + ')'); }
  }
  const waBeds = {}; // name -> {src, gain}
  function waFade(g, target, sec) { const t = AC.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(target, t + Math.max(0.02, sec)); }
  const beds = {}; let bedName = null;
  function fadeTo(a, target, sec) {
    const start = a.volume, t0 = performance.now(); a._fadeId = (a._fadeId || 0) + 1; const id = a._fadeId;
    const step = () => {
      if (a._fadeId !== id) return;
      const k = Math.min(1, (performance.now() - t0) / (sec * 1000));
      a.volume = Math.max(0, Math.min(1, start + (target - start) * k));
      if (k < 1) requestAnimationFrame(step); else if (target === 0) a.pause();
    };
    requestAnimationFrame(step);
  }
  function bedVol(c) { return muted ? 0 : Math.min(1, master * (c.bedGain == null ? 0.6 : c.bedGain)); }
  function setBed(c) {
    const want = c.bed === undefined ? bedName : c.bed; // undefined = keep current bed; null = silence
    const xf = c.xfade == null ? 1.2 : c.xfade;
    if (waOK) {
      if (AC.state === 'suspended') AC.resume();
      if (want !== bedName) {
        const old = waBeds[bedName];
        if (old) { waFade(old.gain, 0, c.cut ? 0.05 : xf); const s = old.src; setTimeout(() => { try { s.stop(); } catch (e) {} }, (xf + 0.3) * 1000); delete waBeds[bedName]; }
        if (want && bufs[want]) {
          const src = AC.createBufferSource(); src.buffer = bufs[want]; src.loop = true;
          const g = AC.createGain(); g.gain.value = 0; src.connect(g).connect(AC.destination); src.start();
          waFade(g, bedVol(c), c.slam ? 0.03 : xf); waBeds[want] = { src, gain: g };
        }
        bedName = want;
      } else if (want && waBeds[want]) waFade(waBeds[want].gain, bedVol(c), 0.8);
      return;
    }
    if (want !== bedName) {
      if (bedName && beds[bedName]) fadeTo(beds[bedName], 0, c.cut ? 0.05 : xf);
      if (want) {
        let a = beds[want];
        if (!a) { a = new Audio(want); a.loop = true; a.preload = 'auto'; beds[want] = a; }
        a.volume = 0; a.currentTime = 0; a.play().catch(e => note('bed fail ' + e.name)); fadeTo(a, bedVol(c), c.slam ? 0.03 : xf);
      }
      bedName = want;
    } else if (want && beds[want]) fadeTo(beds[want], bedVol(c), 0.8);
  }
  function playSfx(src, gain) {
    if (!src || muted) return;
    const vol = Math.min(1.5, master * (gain == null ? 1 : gain));
    if (waOK && bufs[src]) { const s = AC.createBufferSource(); s.buffer = bufs[src]; const g = AC.createGain(); g.gain.value = vol; s.connect(g).connect(AC.destination); s.start(); return; }
    const a = new Audio(src); a.volume = Math.min(1, master * (gain == null ? 1 : gain)); a.play().catch(e => note('sfx fail ' + e.name));
  }

  // ---------------------------------------------------------------- cue control
  function go(i) {
    if (i < 0 || i >= cues.length) return;
    idx = i; const c = cues[i];
    showCue(c); setBed(c); if (c.sfx) [].concat(c.sfx).forEach(s => playSfx(s.src || s, s.gain));
    note('cue ' + c.id + ' ' + (c.name || ''));
  }
  function preload(i) { const c = cues[i]; if (!c) return; [c.intro, c.loop].forEach(s => { if (s) { const l = document.createElement('link'); l.rel = 'preload'; l.as = 'video'; l.href = s; document.head.appendChild(l); } }); }

  function drawHud() {
    const c = cues[idx]; hud.textContent = `cue ${c ? c.id : '-'} / ${cues.length}  ${c ? c.name : ''}\nnext: ${cues[idx + 1] ? cues[idx + 1].id + ' ' + cues[idx + 1].name : 'END'}\nvol ${(master * 100) | 0}% ${muted ? 'MUTED' : ''}  cam: ${camStatus}\n` + log.join('\n');
  }
  function applyVol() {
    const c = cues[idx] || {};
    if (bedName && beds[bedName]) beds[bedName].volume = bedVol(c);
    if (waOK && bedName && waBeds[bedName]) waFade(waBeds[bedName].gain, bedVol(c), 0.1);
    drawHud();
  }
  const ready = loadBuffers();
  function start() { if (AC && AC.state === 'suspended') AC.resume(); if (started) return; started = true; gate.remove(); startCam(); cues.forEach((_, i) => preload(i)); }

  document.addEventListener('click', start);
  document.addEventListener('keydown', e => {
    start();
    const k = e.key;
    if (jumpBuf !== null) {
      if (/^[0-9]$/.test(k)) { jumpBuf += k; e.preventDefault(); return; }
      if (k === 'Enter') { const n = parseInt(jumpBuf, 10); jumpBuf = null; const j = cues.findIndex(c => c.id === n); if (j >= 0) go(j); return; }
      jumpBuf = null; if (k === 'Escape') return;
    }
    if (k === ' ' || k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); go(idx + 1); }
    else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); go(Math.max(0, idx - 1)); }
    else if (k === 'b' || k === 'B' || k === '.') { black.classList.toggle('on'); }
    else if (k === 'f' || k === 'F') { if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); else document.exitFullscreen(); }
    else if (k === 'r' || k === 'R') { if (idx >= 0) go(idx); }
    else if (k === 'g' || k === 'G') { jumpBuf = ''; }
    else if (k === ']') { master = Math.min(1, master + 0.1); applyVol(); }
    else if (k === '[') { master = Math.max(0, master - 0.1); applyVol(); }
    else if (k === 'm' || k === 'M') { muted = !muted; Object.values(beds).forEach(a => a.muted = muted); applyVol(); }
    else if (k === 'p' || k === 'P') { hud.classList.toggle('on'); drawHud(); }
  });
  window.__film = { ready, get wa() { return waOK; }, go, get idx() { return idx; }, get bed() { return bedName; }, get cam() { return camStatus; } };
})();
