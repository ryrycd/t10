// hud.js: the Polaroid wall (3 x 4) + MEMORY meter. A DOM overlay above the WebGL canvas, so MemoryFX never touches it.
// Scenes only use: develop, blank, blankAll, fillAll, setMemory, expand, hide, show, setPhoto, setPhotoCanvas, setSlotsFromManifest.
// All animations are Web Animations with explicit currentTime, so a screenshot at time t shows the exact frame (deterministic).
import { SLOTS } from './manifest.js';
import { PAL, FONT } from './tokens.js';

const DEV_MS = 1800;
const CSS = `
#hud{position:absolute;right:40px;bottom:26px;width:416px;pointer-events:none;transition:opacity .45s ease;z-index:20}
#hud.hidden{opacity:0}
#hud .wall{display:grid;grid-template-columns:repeat(3,128px);grid-auto-rows:150px;gap:12px 16px;transform-origin:50% 50%;
  transition:transform .9s cubic-bezier(.65,0,.35,1)}
#hud .pf{position:relative;width:128px;height:150px;background:${PAL.polaroid};border-radius:3px;
  box-shadow:0 6px 14px rgba(0,0,0,.45),0 1px 2px rgba(0,0,0,.5);will-change:transform}
#hud .ph{position:absolute;left:8px;top:8px;width:112px;height:112px;overflow:hidden;background:#2a2d2e}
#hud .ph img{width:100%;height:100%;object-fit:cover;display:block}
#hud .ph.missing img{display:none}
#hud .ph.missing{background:linear-gradient(135deg,#6d706f,#4b4e4f)}
#hud .ph.missing::after{content:attr(data-cap);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;
  font:700 15px/1.05 ${FONT.mono};color:rgba(255,255,255,.55);padding:6px;box-sizing:border-box;letter-spacing:.04em}
#hud .milk{position:absolute;left:8px;top:8px;width:112px;height:112px;
  background:radial-gradient(120% 120% at 35% 30%,#b9c8c5 0%,${PAL.milk} 45%,#7f9491 100%);opacity:1}
#hud .flash{position:absolute;inset:-6px;background:#fff;opacity:0;border-radius:4px;box-shadow:0 0 40px 18px rgba(255,255,255,.9)}
#hud .cap{position:absolute;left:4px;right:4px;bottom:3px;height:27px;text-align:center;font:700 22px/27px ${FONT.hand};color:#24262a;
  white-space:nowrap;overflow:hidden;opacity:0}
#hud .meter{margin-top:14px;display:grid;grid-template-columns:auto 1fr;align-items:end;column-gap:14px;transition:opacity .5s ease}
#hud .meter .lbl{font:400 30px/1 ${FONT.head};letter-spacing:.14em;color:${PAL.polaroid};text-shadow:0 2px 6px rgba(0,0,0,.6)}
#hud .meter .num{justify-self:end;font:700 64px/0.9 ${FONT.mono};font-variant-numeric:tabular-nums;color:#fff;text-shadow:0 3px 10px rgba(0,0,0,.6)}
#hud .meter .bar{grid-column:1 / span 2;margin-top:10px;height:16px;border-radius:8px;background:rgba(255,255,255,.14);overflow:hidden;
  box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
#hud .meter .bar i{display:block;height:100%;width:0;border-radius:8px;background:linear-gradient(90deg,${PAL.red},#F07A34 50%,${PAL.gold})}
#hud.expanded .meter{opacity:0}
`;

function seeded(i) { let s = (i * 2654435761) >>> 0; s = Math.imul(s ^ (s >>> 15), 2246822519) >>> 0; return (s >>> 0) / 4294967296; }

export function createHud(root, opts = {}) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'hud';
  el.innerHTML = `<div class="wall"></div><div class="meter"><div class="lbl">MEMORY</div><div class="num">0%</div><div class="bar"><i></i></div></div>`;
  root.appendChild(el);
  const wallEl = el.querySelector('.wall'), numEl = el.querySelector('.num'), barEl = el.querySelector('.bar i');
  const listeners = { develop: [], blank: [] };
  let rate = opts.rate || 1, frozen = false;   // frozen: shot mode, animations are paused at their exact time
  const frames = SLOTS.map((s, i) => {
    const f = document.createElement('div'); f.className = 'pf'; f.dataset.slot = s.slot;
    f.innerHTML = `<div class="ph"><img alt="" decoding="async"></div><div class="milk"></div><div class="cap"></div><div class="flash"></div>`;
    wallEl.appendChild(f);
    const tilt = (seeded(i + 3) - 0.5) * 7;
    f.style.transform = `rotate(${tilt.toFixed(2)}deg)`;
    const o = { def: s, el: f, tilt, ph: f.querySelector('.ph'), img: f.querySelector('img'), milk: f.querySelector('.milk'),
      cap: f.querySelector('.cap'), flash: f.querySelector('.flash'), filled: false, anims: [], url: null, ok: false };
    o.img.addEventListener('error', () => { o.ok = false; o.ph.classList.add('missing'); });
    o.img.addEventListener('load', () => { o.ok = true; o.ph.classList.remove('missing'); });
    return o;
  });
  const bySlot = Object.fromEntries(frames.map(f => [f.def.slot, f]));
  const get = slot => typeof slot === 'number' ? frames[slot] : bySlot[slot];

  function setPhoto(slot, url, caption) {
    const f = get(slot); if (!f) return;
    f.url = url || null; f.ok = false;
    if (caption != null) f.captionText = caption;
    f.cap.textContent = f.captionText ?? f.def.caption;
    f.cap.style.fontSize = Math.min(22, Math.floor(232 / Math.max(1, f.cap.textContent.length))) + 'px';
    f.ph.dataset.cap = f.captionText ?? f.def.caption;
    if (!url) { f.ph.classList.add('missing'); f.img.removeAttribute('src'); return; }
    f.ph.classList.remove('missing');
    f.img.style.objectPosition = f.def.crop || '50% 40%';
    f.img.src = url;
  }
  function setPhotoCanvas(slot, canvas) {
    let url = null;
    try { url = canvas && canvas.toDataURL('image/jpeg', 0.9); } catch (e) { url = null; }
    setPhoto(slot, url);
  }
  function setSlotsFromManifest() {
    for (const f of frames) { f.captionText = null; setPhoto(f.def.slot, f.def.photo ? 'assets/photos/' + f.def.photo : null); }
  }

  function stopAnims(f) { for (const a of f.anims) { try { a.cancel(); } catch (e) {} } f.anims = []; }
  function track(f, a, atMs) { a.playbackRate = frozen ? 1 : rate; a.currentTime = Math.max(0, atMs); if (frozen) a.pause(); f.anims.push(a); return a; }
  function setStatic(f, filled) {
    stopAnims(f); f.filled = filled;
    f.milk.style.opacity = filled ? 0 : 1; f.cap.style.opacity = filled ? 1 : 0; f.flash.style.opacity = 0;
    f.img.style.filter = 'none'; f.el.style.transform = `rotate(${f.tilt.toFixed(2)}deg)`;
  }
  const ease = 'cubic-bezier(.45,0,.25,1)';
  // develop(slot, {at}) : at = seconds already elapsed in the animation (for jumps and screenshots).
  function develop(slot, o = {}) {
    const f = get(slot); if (!f) return;
    const at = (o.at || 0) * 1000;
    stopAnims(f); f.filled = true;
    f.milk.style.opacity = 0; f.cap.style.opacity = 1; f.flash.style.opacity = 0;
    const d = { duration: DEV_MS, fill: 'both', easing: 'linear' };
    track(f, f.flash.animate([{ opacity: 0.95 }, { opacity: 0, offset: 0.16 }, { opacity: 0 }], d), at);
    track(f, f.milk.animate([{ opacity: 1 }, { opacity: 1, offset: 0.12 }, { opacity: 0.55, offset: 0.5, easing: ease }, { opacity: 0 }], d), at);
    track(f, f.img.animate([{ filter: 'blur(7px) grayscale(1) brightness(1.35)' }, { filter: 'blur(7px) grayscale(1) brightness(1.35)', offset: 0.15 },
      { filter: 'blur(2px) grayscale(.5) brightness(1.1)', offset: 0.6 }, { filter: 'blur(0px) grayscale(0) brightness(1)' }], d), at);
    track(f, f.cap.animate([{ opacity: 0 }, { opacity: 0, offset: 0.55 }, { opacity: 1 }], d), at);
    const r = f.tilt, k = [0, 3.5, -3, 2.6, -2, 1.2, -0.6, 0];
    track(f, f.el.animate(k.map((v, i) => ({ transform: `translate(${(i % 2 ? -1 : 1) * Math.abs(v) * 1.1}px,${v * 0.6}px) rotate(${(r + v).toFixed(2)}deg)`,
      offset: i / (k.length - 1) * 0.7 })).concat([{ transform: `rotate(${r.toFixed(2)}deg)`, offset: 1 }]), d), at);
    if (!o.silent && at < 60) listeners.develop.forEach(fn => { try { fn(f.def.slot); } catch (e) {} });
  }
  function blank(slot, o = {}) {
    const f = get(slot); if (!f) return;
    const at = (o.at || 0) * 1000;
    stopAnims(f); f.filled = false;
    f.milk.style.opacity = 1; f.cap.style.opacity = 0;
    const d = { duration: 500, fill: 'both', easing: 'linear' };
    track(f, f.flash.animate([{ opacity: 1 }, { opacity: 0 }], d), at);
    track(f, f.milk.animate([{ opacity: 0 }, { opacity: 0, offset: 0.25 }, { opacity: 1 }], d), at);
    track(f, f.cap.animate([{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], d), at);
    if (!o.silent && at < 60) listeners.blank.forEach(fn => { try { fn(f.def.slot); } catch (e) {} });
  }
  // Waves: one by one. at = seconds since the wave started.
  function blankAll(o = {}) {
    const stagger = o.stagger ?? 0.16, at = o.at || 0;
    frames.forEach((f, i) => { const local = at - i * stagger;
      if (o.instant) setStatic(f, false);
      else if (local >= 0) blank(i, { at: local, silent: o.silent || local > 0.06 });
      else { setStatic(f, true); f.pending = setTimeout(() => blank(i, { silent: o.silent }), -local * 1000 / rate); } });
  }
  function fillAll(o = {}) {
    const stagger = o.stagger ?? 0.12, at = o.at || 0; let n = 0;
    frames.forEach((f, i) => {
      if (f.filled && !o.all) return;
      const local = at - (n++) * stagger;
      if (o.instant) setStatic(f, true);
      else if (local >= 0) develop(i, { at: local, silent: o.silent || local > 0.06 });
      else { setStatic(f, false); if (!frozen) f.pending = setTimeout(() => develop(i, { silent: o.silent }), -local * 1000 / rate); }
    });
  }
  function clearPending() { frames.forEach(f => { clearTimeout(f.pending); f.pending = 0; }); }
  // setState(['P01','P02']) or setState('all'|'none'): instant, no animation (cue jumps)
  function setState(list) {
    clearPending();
    const set = list === 'all' ? null : new Set(list === 'none' ? [] : list);
    frames.forEach(f => setStatic(f, set ? set.has(f.def.slot) : true));
  }

  let memShown = -1, memTarget = 0, memFrom = 0, memT0 = 0, memDur = 0;
  function renderMem(p) {
    const v = Math.max(0, Math.min(100, Math.round(p)));
    if (v === memShown) return; memShown = v;
    numEl.textContent = v + '%'; barEl.style.width = v + '%';
    numEl.style.color = v >= 100 ? PAL.gold : '#fff';
  }
  // setMemory(pct 0..100, {ease:true, dur:1.2}) ; the engine also calls it every frame from fx memory unless a scene took over.
  function setMemory(pct, o = {}) {
    if (o.ease === false || !o.dur && o.ease == null) { memTarget = memFrom = pct; memDur = 0; renderMem(pct); return; }
    memFrom = memShown < 0 ? pct : memShown; memTarget = pct; memDur = (o.dur || 1.2) * 1000; memT0 = performance.now();
  }
  function tick(now) {
    if (memDur > 0) { const k = Math.min(1, (now - memT0) / memDur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      renderMem(memFrom + (memTarget - memFrom) * e); if (k >= 1) memDur = 0; }
  }
  function expand(on) {
    el.classList.toggle('expanded', !!on);
    // wall center -> stage center, scaled up. Wall box: 416 x 636 at right:40 bottom:(26+meter)
    if (on) { const r = el.getBoundingClientRect(), wr = wallEl.getBoundingClientRect(), sc = opts.stageScale ? opts.stageScale() : 1;
      const cx = (wr.left + wr.width / 2 - root.getBoundingClientRect().left) / sc, cy = (wr.top + wr.height / 2 - root.getBoundingClientRect().top) / sc;
      wallEl.style.transform = `translate(${960 - cx}px,${540 - cy}px) scale(1.52)`; }
    else wallEl.style.transform = '';
  }
  const api = {
    el, frames, develop, blank, blankAll, fillAll, setState, setMemory, expand, setPhoto, setPhotoCanvas, setSlotsFromManifest, tick,
    hide() { el.classList.add('hidden'); }, show() { el.classList.remove('hidden'); },
    get visible() { return !el.classList.contains('hidden'); },
    get expanded() { return el.classList.contains('expanded'); },
    filled() { return frames.filter(f => f.filled).map(f => f.def.slot); },
    loaded() { return frames.map(f => ({ slot: f.def.slot, ok: f.ok, url: f.url })); },
    on(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
    setRate(r) { rate = r; }, setFrozen(v) { frozen = v; },
    resetCue() { clearPending(); },
    get memoryShown() { return memShown; },
    snapSlot: get,
  };
  return api;
}
