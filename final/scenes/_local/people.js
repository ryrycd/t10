// people.js: the hand-checked picks from Ryan's face library (assets/people/, INDEX.md) for Polaroid faces, reactions and crowds.
// Every number below was checked by eye on a 300 px sheet (Dec 9): only that person's own folder, no beer/cans or beer-logo shirts,
// no readable private info (Ryan #6 has a tax-ID whiteboard: never used), no swimwear, no Omar smirk/Nov-25 shots, no bar neon.
// The approved main characters stay assets/avatars/*_sticker.png (face() in paper.js); these are only for variety.
import { img, loadImg, polaroidCard, cached } from './paper.js';

export const PICKS = {
  ryan:    { smile: [3, 11, 21, 30], funny: [1, 36, 40, 38] },
  jeda:    { smile: [1, 5, 8, 32],   funny: [40, 37, 33, 21] },
  omar:    { smile: [1, 4, 9, 24],   funny: [12, 38, 13, 40] },
  aj:      { smile: [1, 3, 10, 22],  funny: [28, 14, 17] },
  jilles:  { smile: [3, 8, 18, 19],  funny: [21, 37, 40, 13] },
  kayee:   { smile: [9, 17, 24, 38], funny: [6, 1, 13, 16] },
  michael: { smile: [9, 16, 22, 26], funny: [37, 4, 31, 2] },
};
// shocked / screaming faces for "oh no" reactions (all from the lists above)
export const SHOCKED = [['ryan', 36], ['omar', 38], ['jilles', 21], ['kayee', 16], ['ryan', 1], ['michael', 37], ['omar', 12]];
// joy faces for "we did it" reactions
export const JOY = [['jeda', 40], ['kayee', 6], ['aj', 28], ['omar', 40], ['ryan', 40], ['jilles', 13], ['michael', 4]];

const pad2 = n => String(n).padStart(2, '0');
export const headUrl = (name, n) => `assets/people/${name}/${pad2(n)}_head.jpg`;
export const allPicks = (name, kind) => kind ? PICKS[name][kind].map(n => [name, n]) : [...PICKS[name].smile, ...PICKS[name].funny].map(n => [name, n]);
// preload a list of [name, n] pairs (downsized: these are only ever shown as Polaroids <= ~360 px)
export function preloadPeople(list, maxDim = 420) { return Promise.all(list.map(([name, n]) => loadImg(headUrl(name, n), maxDim))); }
export const headImg = (name, n) => img(headUrl(name, n));
// a baked Polaroid of one head (null-safe: a missing file gives a blank grey Polaroid, never a crash)
export function personCard(name, n, w = 190) { return polaroidCard(headImg(name, n), w, { key: `pp-${name}-${n}-${w}`, fy: 0.42 }); }
export function preloadCards(list, w = 190, maxDim = 420) { return preloadPeople(list, maxDim).then(() => list.map(([name, n]) => personCard(name, n, w))); }
export { cached };
