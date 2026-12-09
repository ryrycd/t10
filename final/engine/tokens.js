// tokens.js: palette + type tokens (MASTER_PROMPT section 2). Import these; never hard-code hex in scenes.
export const PAL = {
  ink: '#0E0E10',        // backgrounds, black
  polaroid: '#F6F1E6',   // frames
  red: '#E5322D',        // heist red: clock, MEMORY meter, alarms, Team 9
  gold: '#F4B63D',       // team gold: Team 10, highlights, winner glow
  teal: '#1B6F7A',       // bay teal: Sarasota water
  peach: '#FF9E6D',      // sunset peach
  magenta: '#D6457F',    // sunset magenta
  green: '#0B5D3B',      // Babson green: Len / Babson touches only
  milk: '#9FB3B0',       // undeveloped Polaroid (milky teal-grey)
  grey: '#8A8A86',
  white: '#FFFFFF',
};
// Font stacks. Families are registered by engine/fonts.js (embedded base64, no network).
export const FONT = {
  head: '"Anton", "Bebas Neue", Impact, "Arial Narrow Bold", sans-serif',   // condensed heavy headline
  hand: '"Caveat", "Ink Free", "Segoe Print", "Comic Sans MS", cursive',     // Polaroid captions
  mono: '"JetBrains Mono", Consolas, "Courier New", monospace',             // numbers (tabular)
};
export const W = 1920, H = 1080;
export const MIN_TEXT_PX = 48; // nothing important smaller than this at 1920x1080
