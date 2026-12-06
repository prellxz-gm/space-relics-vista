// Aurel Vista — run state and the rules that move it: travel, fuel, days, scan,
// decode, board links, refuelling, winning and losing. Pure logic, no DOM here.

import { CFG, SYSTEMS, decodeSpec, neighborsOf, routeBetween, systemById } from './config.js';
import { hashSeed, mulberry32 } from './random.js';

export function newRun() {
  const seed = `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
  return {
    seed,
    fuel: CFG.FUEL_START,
    maxFuel: CFG.FUEL_START,
    daysLeft: CFG.DAYS_START,
    daysTotal: CFG.DAYS_START,
    current: 'helios',
    selected: 'helios',
    view: 'title',
    scanned: new Set(['helios']),
    visited: new Set(['helios']),
    decoded: new Set(),
    links: [], // array of motif keys, in the order completed
    beats: [], // motif keys whose story beat is uncovered
    emberTaken: false, // +25 cache, once per visit to Ember
    slingshot: true,
    muted: false,
    routeTaken: ['helios'],
    over: null, // null | 'win' | 'lose'
    loseReason: '',
    startedAt: Date.now(),
  };
}

export function decodedCount(state) {
  return state.decoded.size;
}

export function linksCount(state) {
  return state.links.length;
}

export function throneOpen(state) {
  return decodedCount(state) === 6 && linksCount(state) === 3;
}

// Fuel for one leg, with the slingshot discount applied where it qualifies.
export function legCost(state, a, b) {
  const route = routeBetween(a, b);
  if (!route) return null;
  if (state.slingshot && route.sling) {
    return Math.max(3, Math.round(route.cost * CFG.SLINGSHOT_FACTOR));
  }
  return route.cost;
}

export function legSaving(state, a, b) {
  const route = routeBetween(a, b);
  if (!route || !state.slingshot || !route.sling) return 0;
  return route.cost - legCost(state, a, b);
}

export function isRefuelSystem(id) {
  return id === 'helios' || id === 'ember';
}

// What happens if the player tries to travel to `dest` right now.
export function travelCheck(state, dest) {
  if (state.over) return { ok: false, reason: 'The expedition is over.' };
  if (dest === state.current) return { ok: false, reason: 'You are already here.' };
  const route = routeBetween(state.current, dest);
  if (!route) return { ok: false, reason: 'No direct route — travel via a neighbouring system.' };
  if (dest === 'throne' && !throneOpen(state)) {
    return { ok: false, reason: 'The Silent Throne is sealed — decode all 6 relics and complete all 3 board links first.' };
  }
  const cost = legCost(state, state.current, dest);
  if (state.daysLeft < 1) return { ok: false, reason: 'No days left.' };
  if (state.fuel < cost) {
    if (isRefuelSystem(dest) && state.fuel > 0) {
      // Arriving at a refuel system on fumes survives — the tanks are right there.
      return { ok: true, cost, onFumes: true };
    }
    return { ok: false, reason: `Not enough fuel — this leg needs ${cost}, you have ${state.fuel}.` };
  }
  return { ok: true, cost, onFumes: false };
}

// Apply one leg. Returns what the flight cost, so the caller can animate + log it.
// The caller owns the lose checks (fuel 0 mid-route, days out) via checkEnd().
export function applyTravel(state, dest) {
  const check = travelCheck(state, dest);
  if (!check.ok) return check;
  const cost = check.cost;
  state.fuel = Math.max(0, state.fuel - cost);
  state.daysLeft -= 1;
  state.current = dest;
  state.selected = dest;
  state.routeTaken.push(dest);
  state.visited.add(dest);
  if (dest === 'ember') state.emberTaken = false;
  return { ok: true, cost, saving: legSaving(state, state.routeTaken[state.routeTaken.length - 2], dest), onFumes: check.onFumes };
}

// After a leg (or a wrong glyph), has the run ended?
export function checkEnd(state) {
  if (state.over) return state.over;
  if (state.current === 'throne' && throneOpen(state)) {
    state.over = 'win';
    return 'win';
  }
  if (state.fuel <= 0) {
    if (isRefuelSystem(state.current)) return null; // arrived on fumes — refuel saves you
    state.over = 'lose';
    state.loseReason = 'Fuel hit 0 mid-route. The ship drifts, cold and dark, between the stars.';
    return 'lose';
  }
  if (state.daysLeft <= 0) {
    state.over = 'lose';
    state.loseReason = 'The fourteen days are gone. The Reach keeps its secrets, and the Throne stays silent.';
    return 'lose';
  }
  return null;
}

export function refuelHelios(state) {
  if (state.current !== 'helios' || state.over) return false;
  if (state.fuel >= state.maxFuel) return false;
  if (state.daysLeft < 1) return false;
  state.fuel = state.maxFuel;
  state.daysLeft -= 1;
  return true;
}

export function takeEmberBonus(state) {
  if (state.current !== 'ember' || state.emberTaken || state.over) return 0;
  state.emberTaken = true;
  const room = state.maxFuel - state.fuel;
  const gain = Math.min(CFG.EMBER_BONUS, room);
  state.fuel += gain;
  return gain;
}

// Scanning reveals what a system holds. Never called for an unscanned system
// by the map — the map only ever shows UNSCANNED until this runs.
export function scan(state, id) {
  const sys = systemById(id);
  if (!sys) return null;
  state.scanned.add(id);
  if (sys.motif) return { hasRelic: true, motif: sys.motif, text: sys.flavour };
  if (id === 'ember') return { hasRelic: false, motif: null, text: 'Fuel cache confirmed: +25 fuel, once per visit.' };
  if (id === 'helios') return { hasRelic: false, motif: null, text: 'Home station. Refuel to full here for 1 extra day.' };
  if (id === 'throne') return { hasRelic: false, motif: null, text: throneOpen(state) ? 'The seam of light is open. The Throne waits.' : 'Sealed. It opens for the whole truth: 6 relics, 3 links.' };
  return { hasRelic: false, motif: null, text: sys.flavour };
}

// The decode sequence for a system: seeded by run + system id, length and speed
// escalate with how many relics are already decoded.
export function decodeSequence(state, sysId) {
  const spec = decodeSpec(decodedCount(state));
  const rnd = mulberry32(hashSeed(`${state.seed}:${sysId}`));
  const seq = [];
  let prev = -1;
  for (let i = 0; i < spec.length; i++) {
    let g = Math.floor(rnd() * 6);
    if (g === prev) g = (g + 1) % 6; // never the same glyph twice in a row
    seq.push(g);
    prev = g;
  }
  return { sequence: seq, interval: spec.interval, length: spec.length };
}

export function markDecoded(state, id) {
  state.decoded.add(id);
}

// Link two decoded relics. Succeeds only when they share a motif — the rule
// the help, the board and the cards all state, and now it is actually true.
export function tryLink(state, a, b) {
  if (a === b) return { ok: false, reason: 'Pick two different fragments.' };
  if (!state.decoded.has(a) || !state.decoded.has(b)) {
    return { ok: false, reason: 'Both fragments must be decoded first.' };
  }
  const sa = systemById(a);
  const sb = systemById(b);
  if (!sa || !sb || !sa.motif || sa.motif !== sb.motif) {
    return { ok: false, reason: 'No shared motif — those fragments do not belong together.' };
  }
  if (state.links.includes(sa.motif)) {
    return { ok: false, reason: 'That pair is already linked.' };
  }
  state.links.push(sa.motif);
  state.beats.push(sa.motif);
  return { ok: true, motif: sa.motif };
}

export function score(state) {
  return 1000 + state.fuel * 10 + state.daysLeft * 20 + linksCount(state) * 100;
}

export function systemStatus(state, id) {
  const sys = systemById(id);
  if (!sys) return '';
  if (id === 'throne') return throneOpen(state) ? 'OPEN — fly here to win' : 'SEALED';
  if (!state.scanned.has(id)) return 'UNSCANNED';
  if (sys.motif) {
    return state.decoded.has(id) ? `RELIC DECODED · ${sys.motif}` : `RELIC PRESENT · ${sys.motif}`;
  }
  if (id === 'ember') return state.emberTaken ? 'FUEL CACHE — tapped this visit' : 'FUEL CACHE — +25 fuel, once per visit';
  if (id === 'helios') return 'REFUEL — to full, +1 day';
  return 'SURVEYED — nothing here';
}

export { SYSTEMS, neighborsOf };
