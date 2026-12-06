// DOM shell: HUD, selected-system panel, expedition log, title / help / end
// screens, modal plumbing and the restart hint. All game numbers on screen
// come from state.js through here, so the HUD can never drift from the rules.

import { CFG, systemById, neighborsOf } from './config.js';
import { decodedCount, isRefuelSystem, legCost, legSaving, linksCount, systemStatus, throneOpen, travelCheck } from './state.js';

function el(id) {
  return document.getElementById(id);
}

export function createUI(game) {
  let hintTimer = null;

  function updateHUD() {
    const s = game.state;
    el('fuelFill').style.width = `${Math.max(0, (s.fuel / s.maxFuel) * 100)}%`;
    el('fuelText').textContent = `${s.fuel} / ${s.maxFuel}`;
    el('daysText').textContent = `${s.daysLeft} left`;
    el('relicText').textContent = `${decodedCount(s)} / 6`;
    el('linkText').textContent = `${linksCount(s)} / 3`;
    el('nowText').textContent = systemById(s.current).name;
  }

  function updatePanel() {
    const s = game.state;
    const inVista = s.view === 'vista';
    const shown = inVista ? systemById(s.current) : systemById(s.selected);
    el('sysName').textContent = shown.name;
    // The Throne's tag is live, not static: it must never read SEALED once open.
    el('sysTag').textContent = shown.id === 'throne'
      ? (throneOpen(s) ? 'OPEN' : 'SEALED')
      : shown.tag;
    el('sysDesc').textContent = shown.desc;
    el('sysStatus').textContent = systemStatus(s, shown.id);

    // Routes from the shown system.
    const routes = neighborsOf(shown.id).map(({ id, route }) => {
      const other = systemById(id);
      const cost = legCost(s, shown.id, id);
      const saving = legSaving(s, shown.id, id);
      const label = saving > 0 ? `${cost} fuel (slingshot −${saving})` : `${cost} fuel`;
      return `<b>→ ${other.name}</b> — ${label}${route.lane ? ' · long-range lane' : ''}`;
    });
    el('sysRoutes').innerHTML = routes.join('<br>');

    // Buttons: travel + refuel live on the map; scan + investigate in the vista.
    const travelBtn = el('btnTravel');
    const refuelBtn = el('btnRefuel');
    const scanBtn = el('btnScan');
    const invBtn = el('btnInvestigate');
    const mapBtn = el('btnOpenMap');
    travelBtn.style.display = inVista ? 'none' : 'block';
    refuelBtn.style.display = (!inVista && s.current === 'helios') || (inVista && s.current === 'helios') ? 'block' : 'none';
    scanBtn.style.display = inVista ? 'block' : 'none';
    invBtn.style.display = inVista ? 'block' : 'none';
    mapBtn.style.display = inVista ? 'block' : 'none';

    if (!inVista) {
      const check = travelCheck(s, s.selected);
      if (s.selected === s.current) {
        travelBtn.disabled = true;
        travelBtn.textContent = 'YOU ARE HERE';
      } else if (!check.ok && check.reason.includes('sealed')) {
        // Sealed Throne: DISABLED-dimmed, never enabled-gold, and says why.
        travelBtn.disabled = true;
        travelBtn.textContent = `TRAVEL — SEALED · ${systemById(s.selected).name}`;
        travelBtn.title = check.reason;
      } else if (!check.ok) {
        travelBtn.disabled = true;
        travelBtn.textContent = `TRAVEL → ${systemById(s.selected).name}`;
        travelBtn.title = check.reason;
      } else {
        travelBtn.disabled = false;
        const saving = legSaving(s, s.current, s.selected);
        travelBtn.textContent = saving > 0
          ? `TRAVEL → ${systemById(s.selected).name} (−${check.cost} fuel · slingshot saves ${saving})`
          : `TRAVEL → ${systemById(s.selected).name} (−${check.cost} fuel)`;
        travelBtn.title = '';
      }
      refuelBtn.disabled = !(s.current === 'helios' && s.fuel < s.maxFuel && s.daysLeft >= 1 && !s.over);
      refuelBtn.textContent = s.fuel >= s.maxFuel ? 'TANKS FULL' : 'REFUEL TO FULL (+1 day)';
    }

    if (inVista) {
      const sys = systemById(s.current);
      const scanned = s.scanned.has(sys.id);
      scanBtn.disabled = false;
      scanBtn.textContent = scanned ? 'RE-SCAN SYSTEM' : 'SCAN SYSTEM';
      const canDecode = scanned && !!sys.motif && !s.decoded.has(sys.id);
      invBtn.disabled = !canDecode;
      invBtn.textContent = s.decoded.has(sys.id)
        ? 'RELIC DECODED ✓'
        : sys.motif
          ? (scanned ? 'INVESTIGATE RELIC' : 'INVESTIGATE RELIC (scan first)')
          : 'NO RELIC HERE';
      refuelBtn.disabled = !(s.current === 'helios' && s.fuel < s.maxFuel && s.daysLeft >= 1 && !s.over);
      refuelBtn.textContent = s.fuel >= s.maxFuel ? 'TANKS FULL' : 'REFUEL TO FULL (+1 day)';
    }

    // Board mini-summary under the panel.
    const mini = el('boardMini');
    const unlinked = [];
    for (const id of s.decoded) {
      const sys = systemById(id);
      if (sys && sys.motif && !s.links.includes(sys.motif)) unlinked.push(`${sys.name} · ${sys.motif}`);
    }
    mini.innerHTML = `<b>MYSTERY BOARD</b> — ${decodedCount(s)}/6 decoded · ${linksCount(s)}/3 links<br>` +
      (unlinked.length ? `Unlinked fragments: ${unlinked.join('; ')}` : 'No unlinked fragments.') +
      (throneOpen(s) ? '<br><b>The Silent Throne is open.</b>' : '');
  }

  function updateAll() {
    updateHUD();
    updatePanel();
  }

  function log(html) {
    const list = el('logList');
    const li = document.createElement('li');
    li.innerHTML = html;
    list.appendChild(li);
    while (list.children.length > 6) list.removeChild(list.firstChild);
  }

  function openModal(id) {
    el(id).classList.add('open');
  }

  function closeModal(id) {
    el(id).classList.remove('open');
  }

  function closeAllModals() {
    for (const m of document.querySelectorAll('.modal')) m.classList.remove('open');
  }

  function setViewTag(text) {
    el('viewTag').textContent = text;
  }

  function setScanTag(show) {
    el('scanTag').style.display = show ? 'block' : 'none';
  }

  function showRestartHint() {
    el('hint').textContent = 'Press R again to restart the expedition.';
    if (hintTimer) clearTimeout(hintTimer);
    // The hint clears when its 3 s window expires — never lingers stale.
    hintTimer = setTimeout(() => { el('hint').textContent = ''; }, 3000);
  }

  function clearRestartHint() {
    if (hintTimer) clearTimeout(hintTimer);
    el('hint').textContent = '';
  }

  function showDecoded(id) {
    const sys = systemById(id);
    log(`Fragment pinned to the board: <b>${sys.name} · ${sys.motif}</b>. Open the board [B] to link it.`);
    updateAll();
  }

  function showEnd(win, state) {
    const routeNames = state.routeTaken.map((id) => systemById(id).name);
    const daysUsed = state.daysTotal - state.daysLeft;
    el('endTitle').textContent = win ? 'The Throne opens' : 'The expedition ends';
    el('endRoute').innerHTML = win
      ? `<b>Your route:</b> ${routeNames.join(' → ')}`
      : `<b>Your route:</b> ${routeNames.join(' → ')}`;
    el('endStats').innerHTML = win
      ? `Finished in <b>${daysUsed} days</b> with <b>${state.fuel} fuel</b> to spare.<br>` +
        `Relics decoded <b>${decodedCount(state)}/6</b> · Board links <b>${linksCount(state)}/3</b> · ` +
        `Systems visited <b>${state.visited.size}/9</b>.<br>Score: <b>${1000 + state.fuel * 10 + state.daysLeft * 20 + linksCount(state) * 100}</b>`
      : `The run ended after <b>${daysUsed} days</b>, with <b>${state.fuel} fuel</b> left.<br>` +
        `Relics decoded <b>${decodedCount(state)}/6</b> · Board links <b>${linksCount(state)}/3</b>.`;
    el('endStory').textContent = win
      ? 'The seam of light becomes a door. Inside the Throne, the Builders left no treasure and no throne — only a window, and through it, every system you visited, shining, and the long road home.'
      : state.loseReason;
    openModal('modalEnd');
  }

  return {
    updateHUD,
    updatePanel,
    updateAll,
    log,
    openModal,
    closeModal,
    closeAllModals,
    setViewTag,
    setScanTag,
    showRestartHint,
    clearRestartHint,
    showDecoded,
    showEnd,
  };
}

export { CFG };
