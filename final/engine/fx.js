// fx.js: MemoryFX (MASTER_PROMPT section 4). The Three scene renders into a render target at a memory-dependent scale
// (nearest-neighbour pixelation), then one fullscreen-quad shader composites it with saturation, scanlines, VHS tracking
// noise + tearing, CRT curvature + vignette, grain, roll (vertical hold), shake, flash, and optional bloom / tilt-shift DOF.
// The DOM (HUD, scene DOM layer) sits above the canvas and is never affected.
//
// Everything is a function of the CUE CLOCK (seconds since the cue fired), so screenshots at time t are exact.
// Triggers called with {start: s} are idempotent (call them every frame from update(t) if you like).
import * as THREE from './vendor/three.module.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const eio = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
// piecewise-linear lookup: pts = [[m, v], ...]
const pw = (pts, m) => { if (m <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) { const [m1, v1] = pts[i], [m0, v0] = pts[i - 1];
  if (m <= m1) return lerp(v0, v1, (m - m0) / (m1 - m0)); } return pts[pts.length - 1][1]; };

// The ladder. Tweak here, nowhere else.
export const LADDER = {
  sat:   [[0, 0], [0.08, 0.1], [0.5, 0.6], [0.6, 0.9], [1, 1]],
  scale: [[0, 0.15], [0.08, 0.15], [0.5, 0.7], [0.6, 1], [1, 1]],
  fps:   [[0, 12], [0.5, 24], [0.6, 30], [0.85, 48], [1, 60]],
  scan:  [[0, 1], [0.5, 0.25], [0.6, 0], [1, 0]],
  noise: [[0, 1], [0.08, 0.8], [0.5, 0.22], [0.6, 0], [1, 0]],
  curve: [[0, 1], [0.5, 0.35], [0.6, 0], [1, 0]],
  vig:   [[0, 1], [0.5, 0.6], [0.6, 0.35], [1, 0.28]],
  grain: [[0, 0.22], [0.5, 0.1], [0.6, 0.045], [1, 0.03]],
};

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const FRAG = `
precision highp float;
uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tPrev; uniform float uPrevMix;
uniform vec2 uRes; uniform float uTone, uExposure, uTime, uSat, uScan, uNoise, uCurve, uVig, uGrain, uRoll, uTear, uBloom, uFade, uLines;
uniform vec2 uShake; uniform vec4 uFlash; uniform vec3 uDof;
varying vec2 vUv;
float h1(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 samp(vec2 uv){ return texture2D(tScene, uv).rgb; }
void main(){
  vec2 uv = vUv;
  // CRT barrel curvature
  vec2 cc = uv - 0.5; float r2 = dot(cc, cc);
  uv = 0.5 + cc * (1.0 + uCurve * 0.18 * r2);
  float outside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  uv += uShake;
  // vertical hold roll
  float seam = 0.0;
  if (uRoll > 0.0) { uv.y = fract(uv.y + uRoll); seam = 1.0 - smoothstep(0.0, 0.035, abs(vUv.y - (1.0 - fract(uRoll)))); }
  // tearing + tracking noise (horizontal offsets per row)
  float row = floor(vUv.y * 180.0);
  float tf = floor(uTime * 24.0);
  float tearOff = (h1(row + tf * 7.0) - 0.5) * step(0.55, h1(row * 1.7 + tf)) * 0.08 * uTear + sin(vUv.y * 22.0 + uTime * 37.0) * 0.012 * uTear;
  float bandY = fract(uTime * 0.11 + 0.3);
  float band = 1.0 - smoothstep(0.0, 0.05, abs(vUv.y - bandY));
  float jitter = (h1(row + tf * 3.1) - 0.5) * 0.0035 * uNoise + band * (h1(row + tf) - 0.5) * 0.03 * uNoise;
  uv.x += tearOff + jitter;
  // chromatic offset grows with damage
  float ca = 0.0018 * uNoise + 0.012 * uTear;
  vec3 c;
  if (uDof.z > 0.0) {
    float rad = uDof.z * smoothstep(0.0, uDof.y, abs(vUv.y - uDof.x)) * 0.0055;
    c = samp(uv) * 0.2;
    c += samp(uv + vec2( rad, 0.0)) * 0.1; c += samp(uv + vec2(-rad, 0.0)) * 0.1;
    c += samp(uv + vec2(0.0,  rad * 1.7)) * 0.1; c += samp(uv + vec2(0.0, -rad * 1.7)) * 0.1;
    c += samp(uv + vec2( rad,  rad) * 0.7) * 0.1; c += samp(uv + vec2(-rad, -rad) * 0.7) * 0.1;
    c += samp(uv + vec2( rad, -rad) * 0.7) * 0.1; c += samp(uv + vec2(-rad,  rad) * 0.7) * 0.1;
  } else if (ca > 0.0001) {
    c = vec3(samp(uv + vec2(ca, 0.0)).r, samp(uv).g, samp(uv - vec2(ca, 0.0)).b);
  } else c = samp(uv);
  if (uBloom > 0.0) c += texture2D(tBloom, uv).rgb * uBloom;
  if (uPrevMix > 0.0) c = mix(c, texture2D(tPrev, uv).rgb, uPrevMix);   // last frame of the previous cue (cross-fades, S12 fade)
  // scene is linear (HalfFloat target): optional ACES tone map, then encode to sRGB for grading + display
  if (uTone > 0.5) { c *= uExposure; c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); }
  c = clamp(c, 0.0, 1.0);
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  // saturation (and a slight cheap-VHS green-grey cast at low memory)
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, uSat);
  c *= mix(vec3(1.0), vec3(0.93, 1.0, 0.96), uNoise * 0.6);
  // scanlines
  float s = 0.5 + 0.5 * sin(vUv.y * uLines * 6.28318);
  c *= 1.0 - uScan * 0.42 * (1.0 - s);
  // tracking band: white noise streak
  c = mix(c, vec3(h2(vec2(vUv.x * 300.0, row + tf))), band * uNoise * 0.45 * step(0.4, h2(vec2(row, tf))));
  // grain
  c += (h2(vUv * uRes + fract(uTime * 13.7) * 100.0) - 0.5) * uGrain;
  // vignette (CRT at low memory, gentle lens at high)
  float v = smoothstep(0.25, 0.95, length((vUv - 0.5) * vec2(1.0, 0.82)) * 1.45);
  c *= 1.0 - uVig * 0.75 * v;
  c *= (1.0 - seam * 0.92);
  c *= outside;
  c = mix(c, uFlash.rgb, uFlash.a);
  c *= 1.0 - uFade;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;
// bloom prepass: threshold + wide blur at quarter res, one pass
const BLOOM_FRAG = `
precision highp float; uniform sampler2D tScene; uniform vec2 uTexel; uniform float uThresh; varying vec2 vUv;
vec3 pick(vec2 o){ vec3 c = texture2D(tScene, vUv + o * uTexel).rgb; float l = max(c.r, max(c.g, c.b)); return c * smoothstep(uThresh, uThresh + 0.25, l); }
void main(){ vec3 a = vec3(0.0); float w = 0.0;
  for (int i = -3; i <= 3; i++) for (int j = -3; j <= 3; j++) { float k = exp(-float(i*i + j*j) / 6.0); a += pick(vec2(float(i), float(j)) * 3.0) * k; w += k; }
  gl_FragColor = vec4(a / w, 1.0); }`;

export function createFX(renderer, opts = {}) {
  const W = opts.W || 1920, H = opts.H || 1080;
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false,
    uniforms: { tScene: { value: null }, tBloom: { value: null }, tPrev: { value: null }, uPrevMix: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) }, uTime: { value: 0 },
      uSat: { value: 1 }, uScan: { value: 0 }, uNoise: { value: 0 }, uCurve: { value: 0 }, uVig: { value: 0 }, uGrain: { value: 0 },
      uRoll: { value: 0 }, uTear: { value: 0 }, uBloom: { value: 0 }, uFade: { value: 0 }, uLines: { value: 270 }, uTone: { value: 0 }, uExposure: { value: 1 },
      uShake: { value: new THREE.Vector2() }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uDof: { value: new THREE.Vector3(0.5, 0.3, 0) } } });
  const quad = new THREE.Mesh(quadGeo, mat); quad.frustumCulled = false;
  const qScene = new THREE.Scene(); qScene.add(quad);
  const qCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const bMat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: BLOOM_FRAG, depthTest: false, depthWrite: false,
    uniforms: { tScene: { value: null }, uTexel: { value: new THREE.Vector2(1 / W, 1 / H) }, uThresh: { value: 0.72 } } });
  const bQuad = new THREE.Mesh(quadGeo, bMat); bQuad.frustumCulled = false; const bScene = new THREE.Scene(); bScene.add(bQuad);
  const rtB = new THREE.WebGLRenderTarget(W / 4, H / 4, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType });

  let rt = null, rtScale = 0;
  // copy of the previous cue's last frame (taken at the cue change, before the old scene is disposed)
  const rtPrev = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType, depthBuffer: false });
  const cMat = new THREE.MeshBasicMaterial({ map: null, depthTest: false, depthWrite: false, toneMapped: false });
  const cQuad = new THREE.Mesh(quadGeo, cMat); cQuad.frustumCulled = false; const cScene = new THREE.Scene(); cScene.add(cQuad);
  let hasPrev = false;
  function ensureRT(scale) {
    const q = Math.max(0.1, Math.round(scale * 20) / 20);
    if (rt && q === rtScale) return rt;
    if (rt) rt.dispose();
    rtScale = q;
    const filt = q >= 0.999 ? THREE.LinearFilter : THREE.NearestFilter;
    rt = new THREE.WebGLRenderTarget(Math.round(W * q), Math.round(H * q), { minFilter: filt, magFilter: filt, depthBuffer: true,
      type: THREE.HalfFloatType, samples: 0 });
    return rt;
  }

  // ---- state ----
  let memory = 1, manual = false, trans = null;   // trans: {from,to,start,dur,ease}
  let now = 0;                                    // cue clock (s), set by the engine each frame
  const ev = {};                                  // active triggers by type
  const fx = {
    LADDER,
    bloom: 0,              // optional passes, OFF by default. Scenes may set fx.bloom = 0.4..1 (only when fx.lit is sensible)
    bloomThreshold: 0.72,
    dof: null,             // {focus: 0.5 (screen y 0..1), range: 0.3, amount: 1}: cheap tilt-shift blur
    fade: 0,               // 0..1 fade to black
    prevMix: 0,            // 0..1 show the previous cue's last frame (engine sets it for transitionIn; S12 uses it to fade the old picture out)
    get hasPrev() { return hasPrev; },
    capturePrev() { if (!rt) return; cMat.map = rt.texture; cMat.needsUpdate = true; renderer.setRenderTarget(rtPrev); renderer.clear(); renderer.render(cScene, qCam); renderer.setRenderTarget(null); hasPrev = true; },
    tone: false,           // true = ACES filmic tone mapping in the composite (renderer.toneMapping is ignored for render targets)
    exposure: 1,
    overrides: {},         // e.g. fx.overrides.sat = 0.2 to force one parameter
    get memory() { return memory; },
    get lit() { return memory >= 0.6 - 1e-6; },
    get manual() { return manual; },
    // setMemory(m) instant; setMemory(m, {dur: 1.5, ease: 'inout'|'linear'|'out'}) transition on the cue clock.
    setMemory(m, o = {}) { manual = true; setMem(m, o); },
    _auto(m) { if (!manual && !trans) memory = clamp(m); },
    _resetCue() { manual = false; trans = null; for (const k in ev) delete ev[k]; fx.fade = 0; fx.prevMix = 0; fx.bloom = 0; fx.dof = null; fx.tone = false; fx.exposure = 1; fx.overrides = {}; },
    _setNow(t) { now = t; },
    // fps feel: quantise the scene clock. 12 fps at 0 -> 60 at 1.
    fps() { return fx.overrides.fps ?? pw(LADDER.fps, memory); },
    quantize(t) { const f = fx.fps(); return f >= 59.5 ? t : Math.floor(t * f + 1e-6) / f; },
    shake(amount = 24, dur = 0.5, o = {}) { trig('shake', { amount, dur }, o); },
    roll(dur = 0.8, o = {}) { trig('roll', { dur }, o); },
    tear(amount = 1, dur = 0.6, o = {}) { trig('tear', { amount, dur }, o); },
    flash(color = '#ffffff', dur = 0.45, o = {}) { trig('flash', { color: new THREE.Color(color), dur }, o); },
    // The S6B hinge: roll + tear + shake (0.6 s), then jump to lit full quality (memory >= 0.6) with a small white flash.
    snap(o = {}) { const to = o.to ?? 0.6; trig('snap', { dur: 0.6, to }, o); },
    params() { return { ...cur }; },
  };
  function setMem(m, o) {
    m = clamp(m);
    if (o.dur) trans = { from: memory, to: m, start: o.start ?? now, dur: o.dur, ease: o.ease || 'inout' };
    else { trans = null; memory = m; }
  }
  function trig(type, data, o) {
    const start = o.start ?? now;
    if (ev[type] && Math.abs(ev[type].start - start) < 1e-4) return;   // idempotent
    ev[type] = { ...data, start };
  }
  const cur = {};
  function compute(t) {
    now = t;
    if (trans) { const k = clamp((t - trans.start) / trans.dur), e = trans.ease === 'linear' ? k : trans.ease === 'out' ? 1 - Math.pow(1 - k, 3) : eio(k);
      memory = lerp(trans.from, trans.to, e); if (k >= 1 && t >= trans.start) { memory = trans.to; trans = null; } }
    let shake = 0, roll = 0, tear = 0, flashA = 0, flashC = null;
    const s = ev.snap;
    if (s) { const e = t - s.start;
      if (e >= 0 && e < s.dur) { const k = e / s.dur; roll = 1 - Math.pow(1 - k, 2); tear = Math.sin(k * Math.PI) * 1.2 + 0.3; shake = 30 * (1 - k); }
      if (e >= s.dur) { if (memory < s.to) { memory = s.to; trans = null; } const fe = e - s.dur; if (fe < 0.35) { flashA = Math.max(flashA, 0.85 * (1 - fe / 0.35)); flashC = new THREE.Color(1, 1, 1); } } }
    if (ev.shake) { const e = t - ev.shake.start; if (e >= 0 && e < ev.shake.dur) shake = Math.max(shake, ev.shake.amount * Math.pow(1 - e / ev.shake.dur, 1.6)); }
    if (ev.roll) { const e = t - ev.roll.start; if (e >= 0 && e < ev.roll.dur) roll = eio(e / ev.roll.dur); }
    if (ev.tear) { const e = t - ev.tear.start; if (e >= 0 && e < ev.tear.dur) tear = Math.max(tear, ev.tear.amount * Math.sin(Math.PI * e / ev.tear.dur)); }
    if (ev.flash) { const e = t - ev.flash.start; if (e >= 0 && e < ev.flash.dur) { const a = Math.pow(1 - e / ev.flash.dur, 2); if (a > flashA) { flashA = a; flashC = ev.flash.color; } } }
    const m = memory, O = fx.overrides;
    Object.assign(cur, { memory: m, sat: O.sat ?? pw(LADDER.sat, m), scale: O.scale ?? pw(LADDER.scale, m), fps: fx.fps(), scan: O.scan ?? pw(LADDER.scan, m),
      noise: O.noise ?? pw(LADDER.noise, m), curve: O.curve ?? pw(LADDER.curve, m), vig: O.vig ?? pw(LADDER.vig, m), grain: O.grain ?? pw(LADDER.grain, m),
      shake, roll, tear, flashA, flashC, lit: fx.lit });
    return cur;
  }
  fx.render = function (scene, camera, overlay, t) {
    const p = compute(t);
    const target = ensureRT(p.scale);
    const tq = fx.quantize(t);                  // noise also steps at the fps feel
    const U = mat.uniforms;
    renderer.setRenderTarget(target); renderer.clear(true, true, true);
    if (scene && camera) renderer.render(scene, camera);
    if (overlay) { renderer.clearDepth(); renderer.render(overlay.scene, overlay.camera); }
    let bloom = fx.bloom;
    if (bloom > 0) { bMat.uniforms.tScene.value = target.texture; bMat.uniforms.uThresh.value = fx.bloomThreshold;
      bMat.uniforms.uTexel.value.set(1 / target.width, 1 / target.height);
      renderer.setRenderTarget(rtB); renderer.clear(); renderer.render(bScene, qCam); U.tBloom.value = rtB.texture; }
    renderer.setRenderTarget(null); renderer.clear();
    U.tScene.value = target.texture; U.uTime.value = tq; U.uSat.value = p.sat; U.uScan.value = p.scan; U.uNoise.value = p.noise; U.uCurve.value = p.curve;
    U.uVig.value = p.vig; U.uGrain.value = p.grain; U.uRoll.value = p.roll; U.uTear.value = p.tear; U.uBloom.value = bloom; U.uFade.value = clamp(fx.fade); U.tPrev.value = rtPrev.texture; U.uPrevMix.value = hasPrev ? clamp(fx.prevMix) : 0; U.uTone.value = fx.tone ? 1 : 0; U.uExposure.value = fx.exposure;
    U.uLines.value = lerp(200, 300, smooth(p.memory * 2));
    const sh = p.shake; U.uShake.value.set(sh ? (Math.sin(tq * 71.3) * 0.6 + Math.sin(tq * 23.1) * 0.4) * sh / W : 0, sh ? Math.cos(tq * 57.7) * sh * 0.7 / H : 0);
    if (p.flashC) U.uFlash.value.set(p.flashC.r, p.flashC.g, p.flashC.b, p.flashA); else U.uFlash.value.w = 0;
    const d = fx.dof; if (d && d.amount > 0) U.uDof.value.set(d.focus ?? 0.5, d.range ?? 0.3, d.amount); else U.uDof.value.z = 0;
    renderer.render(qScene, qCam);
    return p;
  };
  return fx;
}
