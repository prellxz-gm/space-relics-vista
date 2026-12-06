// Aurel Vista — game data: the Aurel Reach, its systems, routes, motifs and story.
// All numbers here are the game's balance: 70 fuel, 14 days, 6 relics, 3 motif pairs.

export const CFG = {
  FUEL_START: 70,
  DAYS_START: 14,
  EMBER_BONUS: 25,
  WRONG_GLYPH_FUEL: 1,
  SLINGSHOT_FACTOR: 0.6,
  TRAVEL_MS: 1300,
  SCAN_MS: 1200,
};

// Map canvas is 880 x 572. Positions are chosen so no planet overlaps the title
// footnote, labels sit clear of the ship's orbit offset, and the chain winds
// left-to-right with the Maw near the centre-right.
export const SYSTEMS = [
  {
    id: 'helios', name: 'Helios Gate', key: 1, x: 82, y: 286, kind: 'gate',
    tag: 'START · REFUEL', motif: null,
    desc: 'A golden ring station turning slowly above a young star. Docking arms reach out like an open hand; this is the last safe harbour before the Reach.',
    flavour: 'Dock crews wave you off. The station refuels any ship to full — for a day of your time.',
  },
  {
    id: 'varn', name: 'Varn Hollow', key: 2, x: 212, y: 132, kind: 'cratered',
    tag: 'CRATERED WORLD', motif: 'SPIRAL',
    desc: 'A grey moon-world pocked with impact bowls, one of them perfectly round, far too round. Something under the dust hums at a low, patient frequency.',
    flavour: 'Dust devils draw slow spirals across the crater floor.',
    relicText: 'A spiral is etched into the crater glass — a fingerprint left by something that never had hands.',
  },
  {
    id: 'keth', name: "Keth's Tear", key: 3, x: 332, y: 338, kind: 'ice',
    tag: 'ICE WORLD', motif: 'EYE',
    desc: 'A frozen ocean world, its surface split by a single blue crevasse that runs pole to pole. From orbit the crack looks exactly like an eye, half-open.',
    flavour: 'The ice groans at night, a sound like a throat clearing.',
    relicText: 'Beneath the ice, a lens of black glass watches the sky. It has watched it for a very long time.',
  },
  {
    id: 'vault', name: 'Buried Vault', key: 4, x: 452, y: 142, kind: 'jungle',
    tag: 'JUNGLE WORLD', motif: 'SEED',
    desc: 'A green world swallowed by its own forest. Canopy breaks only once: a stone door, half-buried, overgrown with vines that grow in straight lines.',
    flavour: 'The vines grow in straight lines. Vines do not grow in straight lines.',
    relicText: 'Inside the vault, a seed of dark metal sleeps in a cradle of roots. It is warm to the touch.',
  },
  {
    id: 'maw', name: 'Maw of Aurel', key: 5, x: 566, y: 302, kind: 'blackhole',
    tag: 'BLACK HOLE', motif: 'SPIRAL',
    desc: 'The Maw eats light and gives back a thin, bright scream of radiation. Ships slingshot around it — the oldest trick in the Reach, and the most dangerous.',
    flavour: 'Your instruments insist the Maw is singing. Your instruments are not supposed to insist things.',
    relicText: 'At the edge of the accretion disc, a spiral of frozen light holds still against the pull. It was placed here. Nothing falls here by accident.',
  },
  {
    id: 'choir', name: 'Signal Choir', key: 6, x: 694, y: 128, kind: 'ringed',
    tag: 'RINGED GIANT', motif: 'EYE',
    desc: 'A banded gas giant wearing a thin bright ring. Its moons broadcast a chord — three notes, repeating, patient as a lighthouse. Someone tuned this place.',
    flavour: 'The chord resolves, finally, on a fourth note that was never broadcast.',
    relicText: 'One moon is hollow. Inside, a single great eye of glass and copper turns to follow your ship.',
  },
  {
    id: 'derelict', name: 'The Derelict', key: 7, x: 706, y: 388, kind: 'station',
    tag: 'DEAD STATION', motif: 'SEED',
    desc: 'A station the size of a city, dead for a century, its docking lights still blinking in a slow, deliberate pattern. No crew. No logs. One warm room.',
    flavour: 'The blinking lights spell nothing. The blinking lights spell nothing. The blinking lights —',
    relicText: 'In the one warm room, a seed rests in a glass case, labelled in a language that has not been invented yet.',
  },
  {
    id: 'ember', name: 'Ember Reach', key: 8, x: 566, y: 478, kind: 'ember',
    tag: 'FUEL CACHE', motif: null,
    desc: 'A scorched refinery moon, its tanks still a quarter full of refined drive plasma. Free for the taking — once. The pumps remember every ship that ever drank here.',
    flavour: 'The old pumps cough, then sing. +25 fuel, once per visit.',
  },
  {
    id: 'throne', name: 'The Silent Throne', key: 9, x: 800, y: 292, kind: 'throne',
    tag: 'SEALED', motif: null,
    desc: 'A structure of black stone and gold, floating at the edge of the Reach, saying nothing. Its door is a single seam of light. It opens for the whole truth, and nothing less.',
    flavour: 'Three links. Six fragments. Then the seam of light becomes a door.',
  },
];

// Undirected routes. `sling` routes cost 40% less with the slingshot assist on.
// The chain (first 8) is the main tour; the last 6 are shortcuts and lanes —
// including the long-range lane Helios→Vault, the careless traveller's friend.
export const ROUTES = [
  { a: 'helios', b: 'varn', cost: 12, sling: false },
  { a: 'varn', b: 'keth', cost: 11, sling: false },
  { a: 'keth', b: 'vault', cost: 12, sling: true },
  { a: 'vault', b: 'maw', cost: 12, sling: true },
  { a: 'maw', b: 'choir', cost: 11, sling: true },
  { a: 'choir', b: 'derelict', cost: 11, sling: true },
  { a: 'derelict', b: 'ember', cost: 13, sling: false },
  { a: 'ember', b: 'throne', cost: 13, sling: false },
  { a: 'helios', b: 'vault', cost: 20, sling: false, lane: true },
  { a: 'varn', b: 'vault', cost: 18, sling: false },
  { a: 'keth', b: 'maw', cost: 16, sling: false },
  { a: 'vault', b: 'choir', cost: 19, sling: false },
  { a: 'maw', b: 'derelict', cost: 17, sling: true },
  { a: 'choir', b: 'ember', cost: 20, sling: false },
];

// Exactly three motifs, each shared by exactly two relics — the board rule is true.
export const MOTIFS = {
  SPIRAL: { pair: ['varn', 'maw'], color: '#9fe8ff' },
  EYE: { pair: ['keth', 'choir'], color: '#ffd97a' },
  SEED: { pair: ['vault', 'derelict'], color: '#a8e6a1' },
};

export const BEATS = {
  SPIRAL: 'THE FIRST BEAT — The Builders did not flee the Maw. They fed it: a spiral of frozen light, set spinning at the edge of the dark, so the dark would have something to look at besides them.',
  EYE: 'THE SECOND BEAT — The eye was never a weapon. It was a lighthouse keeper, built to watch the road between the stars and to remember every ship that passed — including yours, now.',
  SEED: 'THE THIRD BEAT — The Builders locked their truth in the vault and hid the key inside a seed, then fed the seed to the black hole, and kept a second seed in the dark station, in case the dark ever gave the first one back.',
};

// Six glyphs, one per key 1–6 during decode.
export const GLYPHS = [
  { symbol: '✦', name: 'STAR' },
  { symbol: '▲', name: 'TRI' },
  { symbol: '●', name: 'ORB' },
  { symbol: '◆', name: 'DIA' },
  { symbol: '◐', name: 'MOON' },
  { symbol: '⬢', name: 'HEX' },
];

// Decode difficulty escalates with decode order: relics 1–2 flash 4 glyphs,
// relics 3–4 flash 5, relics 5–6 flash 6 — and the flashing quickens.
export function decodeSpec(decodedSoFar) {
  if (decodedSoFar < 2) return { length: 4, interval: 650 };
  if (decodedSoFar < 4) return { length: 5, interval: 550 };
  return { length: 6, interval: 480 };
}

export function systemById(id) {
  return SYSTEMS.find((s) => s.id === id) || null;
}

export function routeBetween(a, b) {
  return ROUTES.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a)) || null;
}

export function neighborsOf(id) {
  return ROUTES.filter((r) => r.a === id || r.b === id).map((r) => ({
    id: r.a === id ? r.b : r.a,
    route: r,
  }));
}
