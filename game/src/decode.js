// Decode modal: the glyph memory puzzle. Watch the sequence flash, then repeat
// it — by click or by keys 1–6. A wrong glyph costs 1 fuel and restarts the
// entry. Difficulty escalates with decode order (4→5→6 glyphs, faster).

import { GLYPHS, systemById } from './config.js';
import { decodeSequence, markDecoded } from './state.js';
import { sfx } from './audio.js';

let open = false;
let seq = [];
let interval = 650;
let phase = 'watch'; // 'watch' | 'entry'
let entry = [];
let sysId = null;
let timers = [];
let game = null;

function clearTimers() {
  for (const id of timers) clearTimeout(id);
  timers = [];
}

function glyphButtons() {
  return Array.from(document.querySelectorAll('#decodeGlyphs .glyph'));
}

function setStatus(text) {
  document.getElementById('decodeStatus').textContent = text;
}

function setProgress(text) {
  document.getElementById('decodeProgress').textContent = text;
}

function flashGlyph(i) {
  const btns = glyphButtons();
  const b = btns[i];
  if (!b) return;
  b.classList.add('flash');
  sfx.glyph(i);
  timers.push(setTimeout(() => b.classList.remove('flash'), Math.min(420, interval - 120)));
}

function playSequence() {
  clearTimers();
  phase = 'watch';
  entry = [];
  setStatus('Watch carefully…');
  setProgress('');
  glyphButtons().forEach((b) => {
    b.classList.remove('picked');
    b.disabled = true;
  });
  seq.forEach((g, i) => {
    timers.push(setTimeout(() => flashGlyph(g), 500 + i * interval));
  });
  timers.push(setTimeout(() => {
    phase = 'entry';
    setStatus('Your turn — repeat the sequence.');
    setProgress(`0 / ${seq.length}`);
    glyphButtons().forEach((b) => { b.disabled = false; });
  }, 500 + seq.length * interval + 250));
}

function wrongGlyph() {
  const state = game.state;
  state.fuel = Math.max(0, state.fuel - 1);
  sfx.wrong();
  setStatus(`Wrong glyph — 1 fuel lost (${state.fuel} left). Watch again.`);
  game.ui.updateHUD();
  game.ui.log(`Wrong glyph at ${systemById(sysId).name} — <b>−1 fuel</b>.`);
  if (state.fuel <= 0) {
    // A wrong glyph can strand the run; check the ending right away.
    game.checkEndAfterGlyph();
    return;
  }
  playSequence();
}

function pickGlyph(i) {
  if (!open || phase !== 'entry') return;
  const btns = glyphButtons();
  const b = btns[i];
  if (!b || b.disabled) return;
  sfx.glyph(i);
  b.classList.add('picked');
  timers.push(setTimeout(() => b.classList.remove('picked'), 220));
  entry.push(i);
  setProgress(`${entry.length} / ${seq.length}`);
  if (i !== seq[entry.length - 1]) {
    wrongGlyph();
    return;
  }
  if (entry.length === seq.length) {
    // Solved.
    open = false;
    clearTimers();
    const state = game.state;
    markDecoded(state, sysId);
    sfx.good();
    game.ui.closeModal('modalDecode');
    game.ui.log(`Decoded the <b>${systemById(sysId).name}</b> fragment — motif <b>${systemById(sysId).motif}</b>.`);
    game.ui.updateAll();
    game.ui.showDecoded(sysId);
  }
}

export function openDecode(g, id) {
  game = g;
  sysId = id;
  const state = game.state;
  const sys = systemById(id);
  const spec = decodeSequence(state, id);
  seq = spec.sequence;
  interval = spec.interval;
  open = true;
  document.getElementById('decodeTitle').textContent = `Decode — ${sys.name} (${spec.length} glyphs)`;
  const wrap = document.getElementById('decodeGlyphs');
  wrap.innerHTML = '';
  GLYPHS.forEach((gl, i) => {
    const b = document.createElement('button');
    b.className = 'glyph';
    b.type = 'button';
    b.innerHTML = `${gl.symbol}<small>${i + 1}</small>`;
    b.title = `${gl.name} (key ${i + 1})`;
    b.addEventListener('click', () => pickGlyph(i));
    wrap.appendChild(b);
  });
  game.ui.openModal('modalDecode');
  playSequence();
}

export function closeDecode() {
  open = false;
  clearTimers();
}

export function decodeKey(n) {
  if (open && phase === 'entry' && n >= 1 && n <= 6) pickGlyph(n - 1);
}

export function isDecodeOpen() {
  return open;
}
