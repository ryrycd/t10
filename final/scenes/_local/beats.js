// beats.js: extra clicks INSIDE one cue, without touching engine/ (team feedback Dec 9: potato, 0.0%, 100%, timer).
// While the scene is on screen it catches the next N "advance" key presses (space / right / page-down / down, the clicker keys) before
// core.js sees them, and records the cue time of each. After N beats the keys go back to the engine and advance the cue as usual.
//  - selftest (?selftest=1): never catches keys, so the 21-cue step-through is unchanged.
//  - shot mode (?shot=ID): the beats fire at the scene's default QA times, so `tools/shot.mjs` can photograph the after-click state.
//  - going BACK to a cue (shown at its hold frame) counts every beat as already clicked.
//  - if the cue changes without dispose (engine error), the listener removes itself and lets the key through.
const ADV = [' ', 'ArrowRight', 'PageDown', 'ArrowDown'];
const QS = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams('');

export function useBeats(ctx, n, qaTimes = []) {
  const id = ctx.cue && ctx.cue.id, st = { times: [], n, last: 0, off() {} };
  if (QS.get('selftest') || QS.get('shot')) { st.times = qaTimes.slice(0, n); return st; }   // automatic at the QA times, no keys caught
  if ((ctx.t || 0) > 60) { st.times = Array(n).fill(0); return st; }      // back() shows the hold frame: everything already clicked
  const h = e => {
    if (!ADV.includes(e.key)) return;
    if (!ctx.cue || ctx.cue.id !== id) { removeEventListener('keydown', h, true); return; }
    if (st.times.length >= n) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const now = performance.now(); if (now - st.last < 220) return; st.last = now;      // same debounce as the engine
    st.times.push(ctx.t || 0);
  };
  addEventListener('keydown', h, true);
  st.off = () => removeEventListener('keydown', h, true);
  return st;
}
// seconds since beat i was clicked (negative = not yet)
export const beatK = (st, i, t) => (st && st.times.length > i ? t - st.times[i] : -1);
