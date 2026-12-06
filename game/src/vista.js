// System vista: on arrival the main view becomes a full-screen planet vista —
// big planet art per system kind, the ship in orbit, stars, nebula and drifting
// particles, the system description and relic motif. Scan + decode happen here,
// over the planet. The map stays one key (M) away.

import { systemById } from './config.js';
import { decodedCount, linksCount, systemStatus } from './state.js';
import { drawPlanet } from './mapview.js';

let particles = null;
function makeParticles(w, h) {
  if (particles) return particles;
  particles = [];
  let s = 987654;
  const rnd = () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = 0; i < 90; i++) {
    particles.push({ x: rnd() * w, y: rnd() * h, r: rnd() * 2 + 0.6, v: 0.02 + rnd() * 0.08, a: 0.2 + rnd() * 0.5 });
  }
  return particles;
}

export function drawVista(ctx, game, t) {
  const state = game.state;
  const sys = systemById(state.current);
  const W = 880, H = 572;
  ctx.clearRect(0, 0, W, H);

  // Deep-space backdrop.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a0e24');
  bg.addColorStop(0.6, '#0d1230');
  bg.addColorStop(1, '#070a18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const neb = ctx.createRadialGradient(W * 0.72, H * 0.2, 0, W * 0.72, H * 0.2, 320);
  neb.addColorStop(0, 'rgba(88, 60, 160, 0.28)');
  neb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, W, H);
  const neb2 = ctx.createRadialGradient(W * 0.15, H * 0.85, 0, W * 0.15, H * 0.85, 260);
  neb2.addColorStop(0, 'rgba(30, 90, 140, 0.20)');
  neb2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(0, 0, W, H);

  // Stars + drifting dust.
  for (const p of makeParticles(W, H)) {
    const y = (p.y + t * p.v) % H;
    ctx.fillStyle = `rgba(230, 238, 255, ${p.a})`;
    ctx.fillRect(p.x, y, p.r, p.r);
  }

  // The planet itself: big, centre-left, drawn with the same art as the map node.
  const px = 330, py = 300;
  const pr = sys.kind === 'blackhole' ? 150 : sys.kind === 'throne' ? 130 : 135;
  // Atmosphere glow behind the planet.
  const glow = ctx.createRadialGradient(px, py, pr * 0.7, px, py, pr * 1.7);
  glow.addColorStop(0, 'rgba(140, 170, 255, 0.18)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(px, py, pr * 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.scale(1, 1);
  // Reuse the map's planet painter at vista scale by drawing it large.
  drawPlanetBig(ctx, sys, px, py, pr, t);
  ctx.restore();

  // The ship in orbit: a small ellipse path around the planet, with YOU tag.
  const orbitA = t * 0.00035;
  const ox = px + Math.cos(orbitA) * (pr + 55);
  const oy = py + Math.sin(orbitA) * (pr + 55) * 0.55 - 18;
  ctx.strokeStyle = 'rgba(255, 217, 122, 0.30)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([3, 9]);
  ctx.beginPath(); ctx.ellipse(px, py - 18, pr + 55, (pr + 55) * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(Math.atan2(Math.cos(orbitA) * 0.55, -Math.sin(orbitA)) + Math.PI / 2);
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-8, -7); ctx.lineTo(-3, 0); ctx.lineTo(-8, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.fillText('YOU · IN ORBIT', ox, oy - 18);

  // Scan sweep: an expanding radar ring while a scan is running.
  if (game.scanAnim) {
    const p = game.scanAnim.progress; // 0..1
    ctx.strokeStyle = `rgba(159, 232, 255, ${0.9 * (1 - p)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(px, py, 20 + p * (pr + 90), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = `rgba(159, 232, 255, ${0.5 * (1 - p)})`;
    ctx.beginPath(); ctx.arc(px, py, 10 + p * (pr + 60), 0, Math.PI * 2); ctx.stroke();
  }

  // Vista text panel: system name, description, status — the empty middle of
  // C's site modal is now the planet itself, and the text lives on the right.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(8, 11, 26, 0.78)';
  roundRect(ctx, 560, 60, 300, 400, 10);
  ctx.fill();
  ctx.strokeStyle = '#2c3a66';
  ctx.lineWidth = 1;
  roundRect(ctx, 560, 60, 300, 400, 10);
  ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(sys.name, 578, 92);
  ctx.fillStyle = '#9fb0d8';
  ctx.font = '11px sans-serif';
  ctx.fillText(sys.tag, 578, 112);
  ctx.fillStyle = '#d5ddf2';
  ctx.font = '13px sans-serif';
  wrapText(ctx, sys.desc, 578, 138, 264, 19);
  const status = systemStatus(state, sys.id);
  ctx.font = 'bold 13px sans-serif';
  ctx.fillStyle = sys.motif && state.scanned.has(sys.id) ? '#9fe8ff' : '#cfe0ff';
  ctx.fillText(status, 578, 268);
  if (sys.motif && state.scanned.has(sys.id)) {
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#b9c6e8';
    wrapText(ctx, `Motif ${sys.motif} — fragments sharing a motif belong together on the mystery board.`, 578, 292, 264, 18);
  }
  if (state.current === 'ember' && state.scanned.has('ember')) {
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#ffb35c';
    ctx.fillText(state.emberTaken ? 'Fuel cache tapped this visit.' : 'Fuel cache ready: +25 fuel.', 578, 340);
  }
  if (sys.motif && state.decoded.has(sys.id)) {
    ctx.font = 'italic 13px sans-serif';
    ctx.fillStyle = '#a8e6a1';
    wrapText(ctx, sys.relicText, 578, 368, 264, 18);
  }
  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#8fa3d4';
  ctx.fillText('Press M or RETURN TO MAP to fly on.', 578, 444);

  // Bottom strip: counters + vista label, legible at a glance.
  ctx.fillStyle = 'rgba(8, 11, 26, 0.85)';
  ctx.fillRect(0, H - 34, W, 34);
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText(
    `RELICS ${decodedCount(state)}/6   ·   LINKS ${linksCount(state)}/3   ·   FUEL ${state.fuel}   ·   DAYS ${state.daysLeft}`,
    12, H - 12,
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa3d4';
  ctx.fillText('SYSTEM VISTA — scan & decode here · M for map', W - 12, H - 12);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lh;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, cy);
}

// The map's planet painter, scaled up: drawPlanet draws at radius r, so a
// vista planet is just the same painter at a bigger radius — one art source.
function drawPlanetBig(ctx, sys, x, y, r, t) {
  drawPlanet(ctx, sys, x, y, r, t);
}
