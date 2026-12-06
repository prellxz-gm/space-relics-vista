// Aurel Vista — bootstrap, input, travel + scan animation, render loop.
// The game object is the one shared handle every module works through.

import { CFG, SYSTEMS, systemById } from './config.js';
import {
  applyTravel, checkEnd, legSaving, newRun, refuelHelios, scan,
  takeEmberBonus, travelCheck,
} from './state.js';
import { createUI } from './ui.js';
import { drawMap } from './mapview.js';
import { drawVista } from './vista.js';
import { closeDecode, decodeKey, isDecodeOpen, openDecode } from './decode.js';
import { openBoard, openCodex } from './board.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

const game = {
  state: newRun(),
  ui: null,
  travelAnim: null,
  scanAnim: null,
};
game.ui = createUI(game);
const ui = game.ui;

let restartArmedAt = 0;

function beginRun() {
  game.state = newRun();
  game.travelAnim = null;
  game.scanAnim = null;
  closeDecode();
  ui.closeAllModals();
  ui.setScanTag(false);
  ui.clearRestartHint();
  game.state.view = 'map';
  ui.setViewTag('GALAXY MAP');
  ui.updateAll();
  ui.log('Expedition begins at <b>Helios Gate</b> — 70 fuel, 14 days, six fragments to find.');
  ui.log('The map hides what it has not seen. Fly somewhere and scan it.');
}

function endGame(kind) {
  const s = game.state;
  sfx[kind === 'win' ? 'win' : 'lose']();
  ui.showEnd(kind === 'win', s);
  ui.updateAll();
}

game.checkEndAfterGlyph = function checkEndAfterGlyph() {
  const end = checkEnd(game.state);
  if (end) endGame(end);
};

function arriveScan() {
  const s = game.state;
  if (s.scanned.has(s.current)) {
    ui.log(`Back at <b>${systemById(s.current).name}</b>.`);
    ui.updateAll();
    return;
  }
  game.scanAnim = { progress: 0, started: performance.now() };
  ui.setScanTag(true);
  sfx.blip();
}

function finishScan() {
  const s = game.state;
  game.scanAnim = null;
  ui.setScanTag(false);
  const res = scan(s, s.current);
  if (!res) return;
  if (res.hasRelic) {
    ui.log(`Scan of <b>${systemById(s.current).name}</b>: relic present — motif <b>${res.motif}</b>. ${res.text}`);
  } else {
    ui.log(`Scan of <b>${systemById(s.current).name}</b>: ${res.text}`);
  }
  ui.updateAll();
}

function startTravel(dest) {
  const s = game.state;
  if (game.travelAnim || game.scanAnim || s.over) return;
  const check = travelCheck(s, dest);
  if (!check.ok) {
    ui.log(check.reason);
    sfx.wrong();
    ui.updatePanel();
    return;
  }
  const saving = legSaving(s, s.current, dest);
  game.travelAnim = {
    from: s.current, to: dest, progress: 0,
    started: performance.now(), cost: check.cost, saving,
  };
  s.view = 'map';
  ui.setViewTag('GALAXY MAP');
  ui.closeAllModals();
  sfx.travel();
  if (saving > 0) sfx.sling();
}

function finishTravel() {
  const s = game.state;
  const an = game.travelAnim;
  game.travelAnim = null;
  const res = applyTravel(s, an.to);
  if (!res.ok) {
    ui.log(res.reason || 'Travel failed.');
    ui.updateAll();
    return;
  }
  const dest = systemById(an.to);
  ui.log(`Arrived at <b>${dest.name}</b> — <b>−${res.cost} fuel</b>, 1 day.`);
  if (res.saving > 0) ui.log(`Slingshot around the Maw saved <b>${res.saving} fuel</b>.`);
  if (an.to === 'ember') {
    const gain = takeEmberBonus(s);
    if (gain > 0) ui.log(`Ember cache tapped: <b>+${gain} fuel</b>.`);
  }
  if (res.onFumes) ui.log('Arrived on fumes — refuel here before flying on.');
  const end = checkEnd(s);
  if (end) {
    ui.updateAll();
    endGame(end);
    return;
  }
  s.view = 'vista';
  ui.setViewTag(`SYSTEM VISTA — ${dest.name.toUpperCase()}`);
  arriveScan();
  ui.updateAll();
}

function selectSystem(id) {
  const s = game.state;
  if (s.over || game.travelAnim) return;
  s.selected = id;
  if (s.view === 'vista') {
    s.view = 'map';
    ui.setViewTag('GALAXY MAP');
  }
  sfx.select();
  ui.updatePanel();
}

function toggleMapVista() {
  const s = game.state;
  if (s.over || game.travelAnim || game.scanAnim) return;
  if (s.view === 'map') {
    s.view = 'vista';
    s.selected = s.current;
    ui.setViewTag(`SYSTEM VISTA — ${systemById(s.current).name.toUpperCase()}`);
  } else {
    s.view = 'map';
    ui.setViewTag('GALAXY MAP');
  }
  sfx.blip();
  ui.updatePanel();
}

function armRestart() {
  const now = Date.now();
  if (now - restartArmedAt < 3000) {
    restartArmedAt = 0;
    ui.clearRestartHint();
    beginRun();
    return;
  }
  restartArmedAt = now;
  ui.showRestartHint();
}

// ---- wiring: buttons ----
document.getElementById('btnStart').addEventListener('click', () => {
  sfx.good();
  beginRun();
});
document.getElementById('btnMap').addEventListener('click', () => {
  if (game.state.view !== 'map') toggleMapVista();
});
document.getElementById('btnBoard').addEventListener('click', () => openBoard(game));
document.getElementById('btnCodex').addEventListener('click', () => openCodex(game));
document.getElementById('btnHelp').addEventListener('click', () => ui.openModal('modalHelp'));
document.getElementById('btnHelpClose').addEventListener('click', () => ui.closeModal('modalHelp'));
document.getElementById('btnBoardClose').addEventListener('click', () => ui.closeModal('modalBoard'));
document.getElementById('btnCodexClose').addEventListener('click', () => ui.closeModal('modalCodex'));
document.getElementById('btnAgain').addEventListener('click', () => beginRun());
document.getElementById('btnSound').addEventListener('click', (e) => {
  const s = game.state;
  s.muted = !s.muted;
  sfx.setMuted(s.muted);
  e.currentTarget.textContent = s.muted ? 'MUTED' : 'SOUND';
});
document.getElementById('btnRestart').addEventListener('click', armRestart);
document.getElementById('chkSling').addEventListener('change', (e) => {
  game.state.slingshot = e.currentTarget.checked;
  sfx.blip();
  ui.updatePanel();
  ui.log(e.currentTarget.checked
    ? 'Slingshot assist ON — routes near the Maw cost 40% less fuel.'
    : 'Slingshot assist OFF — routes near the Maw cost full fuel.');
});
document.getElementById('btnTravel').addEventListener('click', () => startTravel(game.state.selected));
document.getElementById('btnRefuel').addEventListener('click', () => {
  const s = game.state;
  if (refuelHelios(s)) {
    sfx.good();
    ui.log('Refuelled to full at <b>Helios Gate</b> (+1 day).');
    ui.updateAll();
  }
});
document.getElementById('btnScan').addEventListener('click', () => {
  const s = game.state;
  if (game.scanAnim || s.over) return;
  if (!s.scanned.has(s.current)) {
    arriveScan();
    return;
  }
  // Manual re-scan: replay the sweep, then re-report the same survey.
  game.scanAnim = { progress: 0, started: performance.now(), rescan: true };
  ui.setScanTag(true);
});
document.getElementById('btnInvestigate').addEventListener('click', () => {
  const s = game.state;
  if (s.over || game.travelAnim || game.scanAnim) return;
  const sys = systemById(s.current);
  if (sys.motif && s.scanned.has(sys.id) && !s.decoded.has(sys.id)) openDecode(game, sys.id);
});
document.getElementById('btnOpenMap').addEventListener('click', toggleMapVista);
document.getElementById('btnDecodeReplay').addEventListener('click', () => {
  if (isDecodeOpen()) openDecode(game, game.state.current);
});
document.getElementById('btnDecodeClose').addEventListener('click', () => {
  closeDecode();
  ui.closeModal('modalDecode');
});

// ---- wiring: canvas clicks (map node selection) ----
canvas.addEventListener('click', (e) => {
  const s = game.state;
  if (s.view !== 'map' || s.over || game.travelAnim) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * 880;
  const y = ((e.clientY - rect.top) / rect.height) * 572;
  let best = null;
  let bestD = 30;
  for (const sys of SYSTEMS) {
    const d = Math.hypot(sys.x - x, sys.y - y);
    if (d < bestD) {
      bestD = d;
      best = sys;
    }
  }
  if (best) selectSystem(best.id);
});

// ---- wiring: keyboard ----
document.addEventListener('keydown', (e) => {
  const s = game.state;
  if (e.key === 'Escape') {
    if (isDecodeOpen()) {
      closeDecode();
      ui.closeModal('modalDecode');
      return;
    }
    ui.closeAllModals();
    return;
  }
  if (isDecodeOpen()) {
    if (/^[1-6]$/.test(e.key)) decodeKey(Number(e.key));
    return;
  }
  if (s.view === 'title' || s.over) {
    if (e.key === 'Enter' && s.view === 'title') beginRun();
    return;
  }
  if (e.key >= '1' && e.key <= '9') {
    const sys = SYSTEMS.find((x) => x.key === Number(e.key));
    if (sys) selectSystem(sys.id);
    return;
  }
  switch (e.key.toLowerCase()) {
    case 'm': toggleMapVista(); break;
    case 'b': openBoard(game); break;
    case 'j': openCodex(game); break;
    case 'h': ui.openModal('modalHelp'); break;
    case 'r': armRestart(); break;
    case 'enter':
      if (s.view === 'map') startTravel(s.selected);
      break;
    default: break;
  }
});

// ---- render loop ----
function tick(now) {
  if (game.travelAnim) {
    const an = game.travelAnim;
    an.progress = Math.min(1, (now - an.started) / CFG.TRAVEL_MS);
    if (an.progress >= 1) finishTravel();
  }
  if (game.scanAnim) {
    const an = game.scanAnim;
    an.progress = Math.min(1, (now - an.started) / CFG.SCAN_MS);
    if (an.progress >= 1) {
      if (an.rescan) {
        game.scanAnim = null;
        ui.setScanTag(false);
        const res = scan(game.state, game.state.current);
        if (res) ui.log(`Re-scan of <b>${systemById(game.state.current).name}</b>: ${res.hasRelic ? `relic present — motif ${res.motif}` : res.text}`);
        ui.updateAll();
      } else {
        finishScan();
      }
    }
  }
  const s = game.state;
  if (s.view === 'vista') drawVista(ctx, game, now);
  else drawMap(ctx, game, now);
  requestAnimationFrame(tick);
}

// Boot: title screen over the map, ship at Helios Gate.
ui.updateAll();
ui.log('Welcome to the Aurel Reach. Press BEGIN EXPEDITION when ready.');
requestAnimationFrame(tick);

export { game };
