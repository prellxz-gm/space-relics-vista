// Mystery board + codex. The board shows the six relic cards with their motif
// printed on every card; linking two cards that share a motif reveals a story
// beat. The codex keeps every uncovered beat and decoded relic for the run,
// so the story can always be re-read.

import { BEATS, MOTIFS, SYSTEMS, systemById } from './config.js';
import { decodedCount, linksCount, tryLink } from './state.js';
import { sfx } from './audio.js';

let selectedCard = null;
let game = null;

const MOTIF_COLORS = { SPIRAL: '#9fe8ff', EYE: '#ffd97a', SEED: '#a8e6a1' };

export function openBoard(g) {
  game = g;
  selectedCard = null;
  renderBoard();
  game.ui.openModal('modalBoard');
}

function renderBoard() {
  const state = game.state;
  const grid = document.getElementById('boardGrid');
  grid.innerHTML = '';
  for (const sys of SYSTEMS.filter((s) => s.motif)) {
    const card = document.createElement('div');
    const decoded = state.decoded.has(sys.id);
    const linked = state.links.includes(sys.motif);
    card.className = 'relic-card' + (decoded ? '' : ' locked') + (selectedCard === sys.id ? ' sel' : '');
    if (decoded) {
      card.innerHTML = `
        <div class="motif" style="color:${MOTIF_COLORS[sys.motif]}">◆ ${sys.motif}</div>
        <div class="rname">${sys.name}</div>
        <div class="rtext">${sys.relicText}</div>
        ${linked ? '<div class="linked">✓ LINKED</div>' : ''}`;
      card.addEventListener('click', () => clickCard(sys.id));
    } else {
      card.innerHTML = `
        <div class="motif" style="color:#5a6a94">? ? ?</div>
        <div class="rname">Undiscovered fragment</div>
        <div class="rtext">Scan a system and decode its relic to reveal this fragment. Its motif will be printed here.</div>`;
    }
    grid.appendChild(card);
  }
  const beats = document.getElementById('boardBeats');
  beats.innerHTML = '';
  if (state.beats.length === 0) {
    beats.innerHTML = '<p style="border-left-color:#2c3a66; color:#8fa3d4;">No story beats uncovered yet. Link a matching pair to reveal one.</p>';
  } else {
    for (const m of state.beats) {
      const p = document.createElement('p');
      p.innerHTML = `<b>${m}</b> — ${BEATS[m]}`;
      beats.appendChild(p);
    }
  }
  document.getElementById('boardMsg').textContent =
    `Decoded ${decodedCount(state)}/6 · Links ${linksCount(state)}/3 — link fragments that share a motif.`;
}

function clickCard(id) {
  const state = game.state;
  if (selectedCard === null) {
    selectedCard = id;
    sfx.select();
    renderBoard();
    document.getElementById('boardMsg').textContent = `Selected ${systemById(id).name} — now pick another fragment with the same motif.`;
    return;
  }
  if (selectedCard === id) {
    selectedCard = null;
    renderBoard();
    return;
  }
  const first = selectedCard;
  selectedCard = null;
  const res = tryLink(state, first, id);
  const msg = document.getElementById('boardMsg');
  if (res.ok) {
    sfx.link();
    game.ui.log(`Board link complete: <b>${res.motif}</b> — a story beat is uncovered.`);
    game.ui.updateAll();
    renderBoard();
    msg.textContent = `Linked! ${res.motif} — the ${['first', 'second', 'third'][state.links.length - 1]} beat is uncovered.`;
    if (state.links.length === 3) {
      msg.textContent = 'All three links complete — THE SILENT THRONE IS OPEN.';
      game.ui.log('<b>The Silent Throne is open.</b> Fly there to end the expedition.');
    }
  } else {
    sfx.wrong();
    renderBoard();
    msg.textContent = res.reason;
    game.ui.log(`Board: ${res.reason}`);
  }
}

export function openCodex(g) {
  game = g;
  const state = game.state;
  const list = document.getElementById('codexList');
  list.innerHTML = '';
  if (state.beats.length === 0 && state.decoded.size === 0) {
    list.innerHTML = '<p style="border-left-color:#2c3a66; color:#8fa3d4;">Nothing uncovered yet. Scan systems, decode relics, link matching motifs — everything you find is written here.</p>';
  }
  for (const m of state.beats) {
    const p = document.createElement('p');
    p.innerHTML = `<b>STORY — ${m}</b><br>${BEATS[m]}`;
    list.appendChild(p);
  }
  for (const id of state.decoded) {
    const sys = systemById(id);
    const p = document.createElement('p');
    p.innerHTML = `<b>RELIC — ${sys.name} · ${sys.motif}</b><br>${sys.relicText}`;
    list.appendChild(p);
  }
  game.ui.openModal('modalCodex');
}

export { MOTIFS };
