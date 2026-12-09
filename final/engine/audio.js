// audio.js: WebAudio, fully offline. Every sound in MASTER_PROMPT section 6 has a SYNTHESIZED version (pre-rendered once with
// OfflineAudioContext). A real file in assets/audio/<name>.(mp3|wav|ogg|m4a) overrides the synth when it is listed in
// assets/audio/files.json (tools/audio-index.mjs writes that list; pack.sh runs it). 'alligator-roar.*' overrides 'roar'.
// Master chain: sounds -> [music bus (duckable)] -> mono/stereo blend + low-pass (memory 0: mono + 1.2 kHz, memory 1: stereo full range)
//               -> master volume -> limiter -> speakers.
// API: init(), resume(), play(name, {vol, rate, pan, memory, loop}), loop(name, opts), stop(name, fade), stopAll(), duck(level, holdSec),
//      setMemory(m), setVolume(v), names(), status.
const SR = 44100;
const ALIASES = { 'alligator-roar': 'roar', alligator: 'roar', growl: 'roar', bass: 'sub', 'sub-drop': 'sub', shutter_click: 'shutter',
  chime: 'develop', powerdown: 'crt', 'crt-off': 'crt', 'sad-trombone': 'trombone', brass: 'fanfare', 'steel-drum': 'steel', steeldrum: 'steel',
  flashbulb: 'flash', 'music-slam': 'slam', 'piano-bed': 'piano', 'heroic-bed': 'hero' };
const MUSIC = new Set(['steel', 'piano', 'drone', 'hero', 'hiss']);   // routed through the duckable music bus

// ---------------------------------------------------------------- synth kit (offline context helpers)
function noiseBuf(c, dur, seed = 7) { const n = Math.ceil(dur * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let s = (seed + ch * 99) >>> 0;
    for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; } } return b; }
function noise(c, t0, dur, dest, seed) { const s = c.createBufferSource(); s.buffer = noiseBuf(c, dur, seed); s.connect(dest); s.start(t0); s.stop(t0 + dur); return s; }
function gain(c, v, dest) { const g = c.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; }
function filt(c, type, f, q, dest) { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q != null) n.Q.value = q; if (dest) n.connect(dest); return n; }
function osc(c, type, f, t0, t1, dest) { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(dest); o.start(t0); o.stop(t1); return o; }
function pan(c, p, dest) { const n = c.createStereoPanner(); n.pan.value = p; n.connect(dest); return n; }
// attack/decay envelope on a fresh gain node
function env(c, dest, t0, a, peak, d, sus = 0.0001) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(Math.max(sus, 0.0001), t0 + a + d); g.connect(dest); return g; }
function shaper(c, amt, dest) { const w = c.createWaveShaper(), n = 1024, cu = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; cu[i] = Math.tanh(x * amt) / Math.tanh(amt); } w.curve = cu; w.connect(dest); return w; }
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function bell(c, dest, t, f, d = 1.2, v = 0.4) { [[1, 1], [2.0, 0.35], [3.01, 0.12], [4.2, 0.06]].forEach(([r, a]) => osc(c, 'sine', f * r, t, t + d + 0.05, env(c, dest, t, 0.004, v * a, d / r))); }
function steelNote(c, dest, t, f, v = 0.35) {
  [[1, 1, 0.9], [2.0, 0.5, 0.5], [2.98, 0.22, 0.35], [4.1, 0.1, 0.2]].forEach(([r, a, d]) => { const o = osc(c, 'sine', f * r, t, t + d + 0.1, env(c, dest, t, 0.003, v * a, d));
    o.frequency.setValueAtTime(f * r * 1.03, t); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.03); });
}
function pianoNote(c, dest, t, f, v = 0.22, d = 2.2) { [[1, 1], [2, 0.32], [3, 0.12], [4, 0.05]].forEach(([r, a]) => osc(c, r === 1 ? 'triangle' : 'sine', f * r, t, t + d + 0.1, env(c, dest, t, 0.006, v * a, d / Math.sqrt(r)))); }
function brass(c, dest, t, f, dur, v = 0.18) {
  const lp = filt(c, 'lowpass', 500, 1.5, env(c, dest, t, 0.04, v, dur, v * 0.6));
  lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(3200, t + 0.08); lp.frequency.exponentialRampToValueAtTime(1600, t + dur);
  [-6, 0, 7].forEach(dt => { const o = osc(c, 'sawtooth', f, t, t + dur + 0.05, lp); o.detune.value = dt; });
}

// name: [seconds, build(c, out, dur), loop?]
const SYNTH = {
  tick: [0.14, (c, o) => { noise(c, 0, 0.012, filt(c, 'highpass', 3000, 0.7, env(c, o, 0, 0.001, 0.6, 0.02))); osc(c, 'sine', 1900, 0, 0.06, env(c, o, 0, 0.001, 0.35, 0.05)); osc(c, 'sine', 950, 0, 0.1, env(c, o, 0, 0.002, 0.2, 0.08)); }],
  sub: [2.6, (c, o) => { const g = env(c, shaper(c, 1.6, o), 0, 0.02, 0.9, 2.4); const a = osc(c, 'sine', 90, 0, 2.6, g); a.frequency.exponentialRampToValueAtTime(28, 2.2);
    const b = osc(c, 'sine', 180, 0, 2.6, gain(c, 0.25, g)); b.frequency.exponentialRampToValueAtTime(56, 2.2); }],
  whoosh: [1.5, (c, o) => { const p = pan(c, -0.8, o), g = gain(c, 0.0001, p); g.gain.exponentialRampToValueAtTime(0.7, 0.7); g.gain.exponentialRampToValueAtTime(0.0001, 1.45);
    p.pan.linearRampToValueAtTime(0.8, 1.4); const bp = filt(c, 'bandpass', 300, 1.1, g); bp.frequency.exponentialRampToValueAtTime(2600, 0.7); bp.frequency.exponentialRampToValueAtTime(400, 1.4); noise(c, 0, 1.5, bp, 3); }],
  shutter: [0.3, (c, o) => { noise(c, 0, 0.008, filt(c, 'highpass', 2200, 0.7, env(c, o, 0, 0.001, 0.9, 0.012))); noise(c, 0.065, 0.014, filt(c, 'bandpass', 1300, 2, env(c, o, 0.065, 0.001, 1.0, 0.03)), 5);
    osc(c, 'sawtooth', 110, 0.012, 0.06, env(c, filt(c, 'lowpass', 900, 1, o), 0.012, 0.004, 0.12, 0.04)); }],
  develop: [1.6, (c, o) => { bell(c, o, 0, 1046.5, 1.3, 0.3); bell(c, o, 0.09, 1568, 1.2, 0.22); }],
  crt: [1.8, (c, o) => { osc(c, 'sine', 55, 0, 0.35, env(c, o, 0, 0.005, 0.8, 0.3));
    const w = osc(c, 'sine', 15000, 0, 0.4, env(c, o, 0, 0.002, 0.05, 0.35)); w.frequency.exponentialRampToValueAtTime(6000, 0.35);
    const lp = filt(c, 'lowpass', 2400, 0.8, env(c, o, 0.02, 0.01, 0.35, 1.6)); const s = osc(c, 'square', 720, 0.02, 1.8, lp); s.frequency.exponentialRampToValueAtTime(38, 1.5); lp.frequency.exponentialRampToValueAtTime(200, 1.5); }],
  hiss: [4, (c, o) => { noise(c, 0, 4, filt(c, 'lowpass', 5200, 0.5, gain(c, 0.16, o)), 11); osc(c, 'sine', 60, 0, 4, gain(c, 0.05, o)); osc(c, 'sine', 120, 0, 4, gain(c, 0.025, o)); }, true],
  trombone: [3.9, (c, o) => { const notes = [[196, 0, 0.55], [185, 0.6, 0.55], [174.6, 1.2, 0.55], [164.8, 1.8, 1.9]];
    for (const [f, t, d] of notes) { const lp = filt(c, 'lowpass', 350, 6, env(c, o, t, 0.05, 0.35, d, 0.2)); lp.frequency.setValueAtTime(350, t); lp.frequency.exponentialRampToValueAtTime(1500, t + d * 0.35); lp.frequency.exponentialRampToValueAtTime(380, t + d);
      const a = osc(c, 'sawtooth', f, t, t + d + 0.1, lp), b = osc(c, 'sawtooth', f, t, t + d + 0.1, lp); b.detune.value = 9;
      if (d > 1) { const v = osc(c, 'sine', 5.5, t + 0.3, t + d, gain(c, f * 0.03, a.frequency)); v.connect(gain(c, f * 0.03, b.frequency)); } } }],
  fanfare: [3.4, (c, o) => { const G4 = mtof(67), C5 = mtof(72), E5 = mtof(76), G5 = mtof(79);
    [0, 0.17, 0.34].forEach(t => brass(c, o, t, G4, 0.14, 0.16)); [C5, E5, G5].forEach(f => brass(c, o, 0.52, f, 2.6, 0.13)); brass(c, o, 0.52, mtof(48), 2.6, 0.12);
    noise(c, 0.52, 2.2, filt(c, 'highpass', 6500, 0.7, env(c, o, 0.52, 0.005, 0.08, 2))); }],
  steel: [60 / 110 * 8, (c, o) => { const b = 60 / 110 / 2;  // eighth notes, 2 bars, C major calypso
    const mel = [76, 0, 79, 76, 0, 74, 72, 74, 76, 0, 72, 69, 0, 72, 74, 0]; mel.forEach((m, i) => { if (m) steelNote(c, o, i * b, mtof(m), 0.28); });
    const ch = [[60, 64, 67], [60, 64, 67], [57, 60, 64], [55, 59, 62]]; ch.forEach((cd, i) => { [0.5, 1.5].forEach(off => cd.forEach(m => steelNote(c, o, (i * 4 + off * 2 + 1) * b, mtof(m), 0.08))); });
    [48, 48, 45, 43].forEach((m, i) => { osc(c, 'sine', mtof(m), i * 4 * b, i * 4 * b + 0.5, env(c, o, i * 4 * b, 0.01, 0.35, 0.45)); osc(c, 'sine', mtof(m + 7), (i * 4 + 2) * b, (i * 4 + 2) * b + 0.4, env(c, o, (i * 4 + 2) * b, 0.01, 0.25, 0.35)); });
    for (let i = 0; i < 16; i++) noise(c, i * b, 0.03, filt(c, 'highpass', 7000, 0.7, env(c, o, i * b, 0.001, i % 2 ? 0.05 : 0.09, 0.03)), i + 20); }, true],
  riser: [3, (c, o) => { const g = gain(c, 0.0001, o); g.gain.exponentialRampToValueAtTime(0.6, 2.95); g.gain.setValueAtTime(0.0001, 2.98);
    const bp = filt(c, 'bandpass', 200, 1.5, g); bp.frequency.exponentialRampToValueAtTime(7000, 2.95); noise(c, 0, 3, bp, 9);
    const s = osc(c, 'sawtooth', 110, 0, 3, filt(c, 'lowpass', 2400, 1, gain(c, 0.12, g))); s.frequency.exponentialRampToValueAtTime(880, 2.95); }],
  impact: [2.6, (c, o) => { const s = osc(c, 'sine', 70, 0, 2.5, env(c, shaper(c, 2, o), 0, 0.004, 1, 2.2)); s.frequency.exponentialRampToValueAtTime(32, 1.2);
    noise(c, 0, 0.2, filt(c, 'lowpass', 3200, 0.7, env(c, o, 0, 0.002, 0.8, 0.18)), 4); noise(c, 0.02, 2, filt(c, 'lowpass', 700, 0.7, env(c, o, 0.02, 0.01, 0.25, 1.8)), 6); }],
  flash: [0.7, (c, o) => { const w = osc(c, 'sine', 2200, 0, 0.3, env(c, o, 0, 0.2, 0.06, 0.08)); w.frequency.exponentialRampToValueAtTime(7200, 0.28);
    noise(c, 0.28, 0.05, filt(c, 'highpass', 1500, 0.7, env(c, o, 0.28, 0.001, 0.9, 0.06)), 12); noise(c, 0.3, 0.35, filt(c, 'bandpass', 4200, 2, env(c, o, 0.3, 0.005, 0.12, 0.3)), 13); }],
  crash: [2, (c, o) => { noise(c, 0, 1.9, filt(c, 'lowpass', 5000, 0.6, env(c, o, 0, 0.002, 0.8, 1.5)), 31);
    [1250, 2730, 4410, 6020].forEach((f, i) => noise(c, 0, 1.6, filt(c, 'bandpass', f, 18, env(c, o, 0, 0.002, 1.2, 1.4 - i * 0.2)), 40 + i));
    osc(c, 'sine', 90, 0, 0.4, env(c, o, 0, 0.003, 0.8, 0.35)); }],
  roar: [3.2, (c, o) => { const out = env(c, shaper(c, 3, gain(c, 0.9, o)), 0, 0.25, 1, 2.9, 0.001); const trem = gain(c, 0.6, out);
    const lfo = osc(c, 'sine', 11, 0, 3.2, gain(c, 0.35, trem.gain)); const lp = filt(c, 'lowpass', 900, 2, trem); lp.frequency.setValueAtTime(500, 0); lp.frequency.linearRampToValueAtTime(1300, 0.6); lp.frequency.linearRampToValueAtTime(400, 3);
    [55, 82, 61].forEach((f, i) => { const s = osc(c, 'sawtooth', f, 0, 3.2, gain(c, 0.35, lp)); s.frequency.setValueAtTime(f * 1.25, 0); s.frequency.linearRampToValueAtTime(f, 0.5); s.frequency.linearRampToValueAtTime(f * 0.8, 3);
      osc(c, 'sine', 23 + i * 7, 0, 3.2, gain(c, f * 0.3, s.frequency)); });
    noise(c, 0, 3.2, filt(c, 'bandpass', 420, 0.8, gain(c, 0.5, trem)), 77); }],
  piano: [8, (c, o) => { const ch = [[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]];
    ch.forEach((cd, i) => { const t = i * 2; pianoNote(c, o, t, mtof(cd[0] - 12), 0.16, 2.4); cd.forEach((m, j) => pianoNote(c, o, t + 0.25 + j * 0.3, mtof(m), 0.12, 1.8)); }); }, true],
  slam: [4.2, (c, o) => { SYNTH.impact[1](c, o); [60, 64, 67, 72].forEach(m => brass(c, o, 0.01, mtof(m), 3.2, 0.12)); brass(c, o, 0.01, mtof(36), 3.2, 0.14);
    noise(c, 0, 3.5, filt(c, 'highpass', 6000, 0.7, env(c, o, 0, 0.003, 0.25, 3.2)), 88); }],
  drone: [6, (c, o) => { const lp = filt(c, 'lowpass', 320, 0.8, gain(c, 0.3, o)); osc(c, 'sawtooth', 55, 0, 6, lp); osc(c, 'sawtooth', 55.5, 0, 6, lp); osc(c, 'sawtooth', 82.5, 0, 6, gain(c, 0.4, lp)); }, true],
  hero: [60 / 96 * 8, (c, o) => { const b = 60 / 96; const ch = [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]];   // heroic bed, 96 bpm
    ch.forEach((cd, i) => { cd.forEach(m => brass(c, o, i * 2 * b, mtof(m), 2 * b - 0.05, 0.06)); osc(c, 'sine', mtof(cd[0] - 12), i * 2 * b, (i + 1) * 2 * b, env(c, o, i * 2 * b, 0.02, 0.3, 2 * b - 0.1, 0.1)); });
    for (let i = 0; i < 8; i++) osc(c, 'sine', 55, i * b, i * b + 0.3, env(c, o, i * b, 0.003, 0.4, 0.25)); }, true],
};

export function createAudio(opts = {}) {
  const base = opts.base || 'assets/audio/';
  const buffers = {}, pending = {}, fileNames = {}, active = new Map();
  let ac = null, bus = null, music = null, stereoG = null, monoG = null, lp = null, master = null, memory = 1, volume = 0.8, status = 'not started (needs first click)', fileCount = 0;
  async function renderSynth(name) {
    const def = SYNTH[name]; if (!def) throw new Error('no sound ' + name);
    const oc = new OfflineAudioContext(2, Math.ceil(def[0] * SR), SR);
    const out = oc.createGain(); out.gain.value = 1; out.connect(oc.destination);
    def[1](oc, out, def[0]);
    const b = await oc.startRendering();
    let pk = 0; for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > pk) pk = v; } }
    if (pk > 0.9) for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch), k = 0.9 / pk; for (let i = 0; i < d.length; i++) d[i] *= k; }
    return b;
  }
  async function loadFile(name, file) {
    const r = await fetch(base + file); if (!r.ok) throw new Error(file + ' ' + r.status);
    const ab = await r.arrayBuffer();
    const oc = new OfflineAudioContext(2, 1, SR);
    return await oc.decodeAudioData(ab);
  }
  function getBuffer(name) {
    if (buffers[name]) return Promise.resolve(buffers[name]);
    if (pending[name]) return pending[name];
    const file = fileNames[name];
    pending[name] = (file ? loadFile(name, file).catch(() => renderSynth(name)) : renderSynth(name)).then(b => { buffers[name] = b; delete pending[name]; return b; });
    return pending[name];
  }
  function build() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { status = 'no WebAudio'; return false; }
    ac = new AC({ latencyHint: 'interactive' });
    master = ac.createGain(); master.gain.value = volume;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -6; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.15;
    lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5;
    bus = ac.createGain(); music = ac.createGain(); music.connect(bus);
    stereoG = ac.createGain(); monoG = ac.createGain();
    const mono = ac.createGain(); mono.channelCount = 1; mono.channelCountMode = 'explicit'; mono.channelInterpretation = 'speakers';
    bus.connect(stereoG); bus.connect(mono); mono.connect(monoG);
    stereoG.connect(lp); monoG.connect(lp); lp.connect(master); master.connect(lim); lim.connect(ac.destination);
    applyMemory(true);
    ac.onstatechange = () => { status = ac.state === 'running' ? `running (${fileCount} file${fileCount === 1 ? '' : 's'}, rest synth)` : ac.state; };
    return true;
  }
  function applyMemory(now) {
    if (!ac) return; const t = ac.currentTime, m = Math.max(0, Math.min(1, memory));
    const f = 1200 * Math.pow(20000 / 1200, m);
    if (now) { lp.frequency.value = f; stereoG.gain.value = m; monoG.gain.value = 1 - m; return; }
    lp.frequency.setTargetAtTime(f, t, 0.08); stereoG.gain.setTargetAtTime(m, t, 0.08); monoG.gain.setTargetAtTime(1 - m, t, 0.08);
  }
  const A = {
    SYNTH_NAMES: Object.keys(SYNTH),
    get status() { return status; },
    get volume() { return volume; },
    get context() { return ac; },
    async init() {
      try { const r = await fetch(base + 'files.json'); if (r.ok) { const list = await r.json();
        for (const f of list) { const stem = f.replace(/\.(mp3|wav|ogg|m4a)$/i, ''); const name = ALIASES[stem] || stem; if (SYNTH[name] || ALIASES[stem]) { fileNames[name] = f; fileCount++; } else fileNames[stem] = f; } } } catch (e) {}
      // pre-render all synths in the background (a few ms each) so the first play is instant
      for (const n of Object.keys(SYNTH)) { await getBuffer(n).catch(() => {}); await new Promise(r => setTimeout(r, 0)); }
      if (status.startsWith('not started')) status = `ready, waiting for first click (${fileCount} file${fileCount === 1 ? '' : 's'}, rest synth)`;
    },
    // returns true if sound is running (e.g. launched with --autoplay-policy=no-user-gesture-required)
    async resume() { if (!ac && !build()) return false; try { await ac.resume(); } catch (e) {} if (ac.state === 'running') status = `running (${fileCount} file${fileCount === 1 ? '' : 's'}, rest synth)`; return ac.state === 'running'; },
    setMemory(m) { memory = m; applyMemory(false); },
    setVolume(v) { volume = Math.max(0, Math.min(1.5, Math.round(v * 10) / 10)); if (master) master.gain.setTargetAtTime(volume, ac.currentTime, 0.03); },
    play(name, o = {}) {
      name = ALIASES[name] || name;
      const h = { name, src: null, g: null, stopped: false, stop(fade = 0.15) { h.stopped = true; if (h.g && ac) { h.g.gain.setTargetAtTime(0.0001, ac.currentTime, fade / 4); try { h.src.stop(ac.currentTime + fade + 0.05); } catch (e) {} } } };
      if (!ac || ac.state !== 'running') return h;     // before the first click: silently ignored
      const when = ac.currentTime + (o.delay || 0);
      getBuffer(name).then(buf => {
        if (h.stopped) return;
        const s = ac.createBufferSource(); s.buffer = buf; s.loop = !!o.loop;
        let rate = o.rate || 1; if (name === 'develop' && o.memory != null) rate *= 0.7 + 0.6 * o.memory;   // develop chime pitch rises with memory
        s.playbackRate.value = rate;
        const g = ac.createGain(); g.gain.value = o.vol ?? 1;
        let node = g; if (o.pan) { const p = ac.createStereoPanner(); p.pan.value = o.pan; g.connect(p); node = p; }
        node.connect(MUSIC.has(name) || o.music ? music : bus);
        s.connect(g); s.start(Math.max(when, ac.currentTime));
        h.src = s; h.g = g;
        s.onended = () => { if (active.get(name) === h) active.delete(name); };
      }).catch(e => { status = 'error ' + name + ': ' + e.message; });
      if (o.loop || MUSIC.has(name)) { const prev = active.get(name); if (prev && prev !== h) prev.stop(0.3); active.set(name, h); }
      return h;
    },
    loop(name, o = {}) { name = ALIASES[name] || name; const cur = active.get(name); if (cur && !cur.stopped) return cur; return A.play(name, { ...o, loop: true }); },
    stop(name, fade = 0.4) { name = ALIASES[name] || name; const h = active.get(name); if (h) { h.stop(fade); active.delete(name); } },
    stopLoopsExcept(keep = [], fade = 0.6) { for (const [n, h] of [...active.entries()]) if (!keep.includes(n)) { h.stop(fade); active.delete(n); } },
    stopAll(fade = 0.3) { for (const h of active.values()) h.stop(fade); active.clear(); },
    // duck the music bus (loops) to level for holdSec (or until duck(1))
    duck(level = 0.3, holdSec = 0) { if (!ac) return; const t = ac.currentTime; music.gain.setTargetAtTime(level, t, 0.06); if (holdSec) music.gain.setTargetAtTime(1, t + holdSec, 0.25); },
    names() { return Object.keys(SYNTH); },
    prerender: getBuffer,
    _render: renderSynth,
  };
  return A;
}
