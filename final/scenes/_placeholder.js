// _placeholder.js: the generic scene the engine plays when a scene file is missing, fails to load, or throws.
// Big scene id + title + the cue's trigger line, in the palette. Drawn on ctx.get2D() so MemoryFX applies to it.
// It must never throw: everything is guarded.
export default {
  id: '_placeholder', title: 'Placeholder', duration: 4,
  setup(ctx) {},
  update(t, ctx) {
    const g = ctx.get2D(); if (!g) return;
    const { W, H, PAL, FONT } = ctx, cue = ctx.cue || {}, why = ctx.placeholderReason || '';
    const m = ctx.fx ? ctx.fx.memory : 1;
    // background: ink with a soft warm/teal glow that drifts (so fps / FX changes are visible)
    g.clearRect(0, 0, W, H);
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#16181c'); bg.addColorStop(1, PAL.ink);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const gx = W * (0.35 + 0.08 * Math.sin(t * 0.7)), gy = H * (0.45 + 0.05 * Math.cos(t * 0.5));
    const glow = g.createRadialGradient(gx, gy, 20, gx, gy, 900);
    glow.addColorStop(0, 'rgba(244,182,61,0.30)'); glow.addColorStop(0.5, 'rgba(27,111,122,0.18)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    // colour bars along the top (make saturation / resolution changes obvious)
    const bars = [PAL.red, PAL.gold, PAL.peach, PAL.magenta, PAL.teal, PAL.green, PAL.polaroid];
    bars.forEach((c, i) => { g.fillStyle = c; g.fillRect(120 + i * 150, 96, 150, 26); });
    // big id
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = PAL.gold; g.font = `400 300px ${FONT.head}`;
    g.fillText(cue.id || '?', 112, 460);
    // title
    g.fillStyle = PAL.polaroid; g.font = `400 120px ${FONT.head}`;
    g.fillText((cue.title || '').toUpperCase(), 120, 610);
    // trigger line in marker
    g.fillStyle = 'rgba(246,241,230,0.85)'; g.font = `700 60px ${FONT.hand}`;
    wrap(g, cue.trigger || '', 124, 712, 1200, 66);
    // footer: cue number, memory, timer bar
    g.font = `700 40px ${FONT.mono}`; g.fillStyle = 'rgba(246,241,230,0.6)';
    g.fillText(`CUE ${String(cue.cue ?? '-').padStart(2, '0')}  ·  M ${Math.round(m * 100)}%  ·  ${why ? why.toUpperCase() : 'PLACEHOLDER'}`, 124, 920);
    const dur = cue.duration || 6, k = Math.min(1, t / dur);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(124, 960, 1180, 14);
    g.fillStyle = PAL.red; g.fillRect(124, 960, 1180 * k, 14);
    // a moving marker so motion and the fps ladder are visible
    const x = 124 + ((t * 260) % 1180);
    g.fillStyle = PAL.polaroid; g.beginPath(); g.arc(x, 1010, 14, 0, Math.PI * 2); g.fill();
  },
  dispose(ctx) {},
};
function wrap(g, text, x, y, maxW, lh) {
  const words = String(text).split(/\s+/); let line = '', n = 0;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y + n * lh); line = w; n++; if (n > 2) return; }
    else line = test;
  }
  if (line) g.fillText(line, x, y + n * lh);
}
