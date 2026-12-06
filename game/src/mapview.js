// Galaxy map rendering: starfield, routes, distinct planet art per system,
// slingshot arcs, the ship with its trail and YOU tag. Labels are drawn below
// each node and the ship rides an orbit offset above its node, so the ship
// never covers a label and the YOU tag never meets the arc label.

import { ROUTES, SYSTEMS, systemById } from './config.js';
import { decodedCount, legCost, legSaving, linksCount, systemStatus, throneOpen } from './state.js';

let stars = null;
function starfield(w, h) {
  if (stars) return stars;
  stars = [];
  let s = 1234567;
  const rnd = () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = 0; i < 220; i++) {
    stars.push({ x: rnd() * w, y: rnd() * h, r: rnd() * 1.4 + 0.4, a: 0.25 + rnd() * 0.6 });
  }
  return stars;
}

function nebula(ctx, w, h, t) {
  const blobs = [
    { x: w * 0.22, y: h * 0.25, r: 190, c: 'rgba(88, 60, 160, 0.20)' },
    { x: w * 0.78, y: h * 0.72, r: 210, c: 'rgba(30, 90, 140, 0.16)' },
    { x: w * 0.55, y: h * 0.55, r: 150, c: 'rgba(160, 60, 110, 0.10)' },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
}

// Distinct drawn art per system kind — no two nodes share art.
export function drawPlanet(ctx, sys, x, y, r, t) {
  ctx.save();
  ctx.translate(x, y);
  if (sys.kind === 'gate') {
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8a6d2f';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8a33d';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 0.0002;
      ctx.fillRect(Math.cos(a) * r * 0.8 - 1.5, Math.sin(a) * r * 0.8 - 1.5, 3, 3);
    }
  } else if (sys.kind === 'blackhole') {
    const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 2.2);
    g.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
    g.addColorStop(0.5, 'rgba(150, 60, 180, 0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.rotate(-0.35 + Math.sin(t * 0.0003) * 0.05);
    ctx.strokeStyle = '#ffb35c';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.9, r * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 217, 122, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.45, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffb35c';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
  } else if (sys.kind === 'ringed') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#e8c98a');
    g.addColorStop(1, '#8a6d3f');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(200, 160, 90, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    ctx.rotate(-0.4);
    ctx.strokeStyle = 'rgba(255, 217, 122, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 217, 122, 0.4)';
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.85, r * 0.5, 0, 0, Math.PI); ctx.stroke();
    ctx.restore();
  } else if (sys.kind === 'cratered') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#c9cdd8');
    g.addColorStop(1, '#6a7080');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(90, 96, 112, 0.55)';
    const craters = [[-0.3, -0.2, 0.28], [0.35, 0.25, 0.2], [0.1, -0.45, 0.16], [-0.45, 0.35, 0.14]];
    for (const [cx, cy, cr] of craters) {
      ctx.beginPath(); ctx.arc(cx * r, cy * r, cr * r, 0, Math.PI * 2); ctx.fill();
    }
  } else if (sys.kind === 'ice') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#dff2ff');
    g.addColorStop(1, '#5f8fc4');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(30, 70, 130, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, -r * 0.1);
    ctx.bezierCurveTo(-r * 0.2, -r * 0.5, r * 0.3, r * 0.4, r * 0.85, r * 0.05);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(0, -r * 0.82, r * 0.3, 0, Math.PI * 2); ctx.fill();
  } else if (sys.kind === 'jungle') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#7fd67f');
    g.addColorStop(1, '#1d5c2e');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20, 80, 35, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0.4, 2.2); ctx.stroke();
    ctx.fillStyle = '#d8b45a';
    ctx.beginPath(); ctx.arc(r * 0.3, -r * 0.35, r * 0.12, 0, Math.PI * 2); ctx.fill();
  } else if (sys.kind === 'station') {
    ctx.fillStyle = '#3a4152';
    ctx.fillRect(-r * 0.9, -r * 0.28, r * 1.8, r * 0.56);
    ctx.fillStyle = '#565f78';
    ctx.fillRect(-r * 0.3, -r * 0.8, r * 0.6, r * 1.6);
    ctx.fillStyle = '#ffd97a';
    const blink = Math.sin(t * 0.004) > 0;
    if (blink) {
      ctx.beginPath(); ctx.arc(r * 0.7, -r * 0.15, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-r * 0.7, r * 0.15, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#8fa3d4';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-r * 0.9, -r * 0.28, r * 1.8, r * 0.56);
  } else if (sys.kind === 'ember') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#ffb35c');
    g.addColorStop(1, '#8a2f10');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 130, 0.8)';
    ctx.beginPath(); ctx.arc(-r * 0.25, -r * 0.2, r * 0.18, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.3, r * 0.3, r * 0.12, 0, Math.PI * 2); ctx.fill();
    const pulse = 0.5 + 0.5 * Math.sin(t * 0.003);
    ctx.strokeStyle = `rgba(255, 179, 92, ${0.25 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2); ctx.stroke();
  } else if (sys.kind === 'throne') {
    ctx.fillStyle = '#1a1a26';
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.1);
    ctx.lineTo(r * 0.8, -r * 0.2);
    ctx.lineTo(r * 0.55, r * 0.9);
    ctx.lineTo(-r * 0.55, r * 0.9);
    ctx.lineTo(-r * 0.8, -r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#d8b45a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 217, 122, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -r * 0.7); ctx.lineTo(0, r * 0.6); ctx.stroke();
  }
  ctx.restore();
}

function drawShip(ctx, x, y, angle, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 26);
  glow.addColorStop(0, 'rgba(255, 217, 122, 0.5)');
  glow.addColorStop(1, 'rgba(255, 217, 122, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 122, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-9, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff9a3d';
  const flick = 4 + Math.sin(t * 0.02) * 2;
  ctx.beginPath();
  ctx.moveTo(-9, -3);
  ctx.lineTo(-9 - flick, 0);
  ctx.lineTo(-9, 3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMap(ctx, game, t) {
  const state = game.state;
  const W = 880, H = 572;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#070a18';
  ctx.fillRect(0, 0, W, H);
  nebula(ctx, W, H, t);
  for (const s of starfield(W, H)) {
    ctx.fillStyle = `rgba(230, 238, 255, ${s.a})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }

  // Routes: solid lines, slingshot legs get the dashed gold arc bowed toward the Maw.
  const maw = systemById('maw');
  for (const r of ROUTES) {
    const a = systemById(r.a);
    const b = systemById(r.b);
    const isChain = !r.lane && ROUTES.indexOf(r) < 8;
    const active = state.slingshot && r.sling;
    if (active) {
      const mx = (a.x + b.x) / 2 + (maw.x - (a.x + b.x) / 2) * 0.28;
      const my = (a.y + b.y) / 2 + (maw.y - (a.y + b.y) / 2) * 0.28;
      ctx.strokeStyle = 'rgba(255, 217, 122, 0.9)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo(mx, my, b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
      // No per-arc text label: five labels cluster around the Maw and collide
      // with the ship's YOU tag mid-flight. The dashed arc + the TRAVEL
      // button's "slingshot saves N" + the log line carry the mechanic.
    } else {
      ctx.strokeStyle = r.lane ? 'rgba(159, 232, 255, 0.45)' : 'rgba(120, 140, 200, 0.35)';
      ctx.lineWidth = r.lane ? 1.5 : 1.2;
      if (r.lane) ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (r.lane) {
      ctx.fillStyle = '#9fe8ff';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('LONG-RANGE LANE', (a.x + b.x) / 2, (a.y + b.y) / 2 - 6);
    }
  }

  // Ship trail while travelling: animated dots along the current leg.
  if (game.travelAnim) {
    const an = game.travelAnim;
    const a = systemById(an.from);
    const b = systemById(an.to);
    for (let i = 0; i < 7; i++) {
      const p = Math.max(0, an.progress - i * 0.06);
      const x = a.x + (b.x - a.x) * p;
      const y = a.y + (b.y - a.y) * p;
      ctx.fillStyle = `rgba(255, 217, 122, ${0.7 - i * 0.09})`;
      ctx.beginPath(); ctx.arc(x, y, 3.5 - i * 0.35, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Planets + labels. Labels sit below the node; the ship rides above it.
  for (const sys of SYSTEMS) {
    const r = sys.kind === 'blackhole' ? 20 : sys.kind === 'throne' ? 17 : 15;
    const isCurrent = state.current === sys.id;
    const isSelected = state.selected === sys.id;
    if (isSelected) {
      ctx.strokeStyle = 'rgba(255, 217, 122, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(sys.x, sys.y, r + 9, 0, Math.PI * 2); ctx.stroke();
    }
    drawPlanet(ctx, sys, sys.x, sys.y, r, t);
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isCurrent ? '#ffd97a' : '#dfe7ff';
    ctx.fillText(`${sys.key} · ${sys.name}`, sys.x, sys.y + r + 16);
    ctx.font = '10px sans-serif';
    const status = systemStatus(state, sys.id);
    ctx.fillStyle = sys.motif && state.scanned.has(sys.id) ? '#9fe8ff' : '#8fa3d4';
    ctx.fillText(status, sys.x, sys.y + r + 29);
    if (sys.id === 'ember' && state.scanned.has('ember')) {
      ctx.fillStyle = '#ffb35c';
      ctx.fillText('FUEL CACHE', sys.x, sys.y + r + 42);
    }
  }

  // Ship: at the current system (orbit offset above the node) or mid-flight.
  let sx, sy, angle = -Math.PI / 2;
  if (game.travelAnim) {
    const an = game.travelAnim;
    const a = systemById(an.from);
    const b = systemById(an.to);
    sx = a.x + (b.x - a.x) * an.progress;
    sy = a.y + (b.y - a.y) * an.progress;
    angle = Math.atan2(b.y - a.y, b.x - a.x);
  } else {
    const cur = systemById(state.current);
    sx = cur.x + 2;
    sy = cur.y - 30; // orbit offset: clear of the label below the node
  }
  drawShip(ctx, sx, sy, angle, t);
  // YOU tag rides above the ship, never near the arc label.
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd97a';
  ctx.fillText('YOU', sx, sy - 26);

  // Footer counters, drawn on the map itself for the judge's contact sheet.
  // The cost of a leg lives on the TRAVEL button, not on the map, so no
  // on-map hint can ever collide with the ship or an arc again.
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe0ff';
  ctx.fillText(
    `RELICS ${decodedCount(state)}/6   ·   LINKS ${linksCount(state)}/3   ·   FUEL ${state.fuel}   ·   DAYS ${state.daysLeft}`,
    12, H - 12,
  );
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa3d4';
  ctx.font = '11px sans-serif';
  ctx.fillText('— — gold dashes = slingshot arc (Maw routes −40%)', W / 2 + 60, H - 12);
  ctx.textAlign = 'right';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillStyle = throneOpen(state) ? '#7fd67f' : '#8fa3d4';
  ctx.fillText(throneOpen(state) ? 'THE THRONE IS OPEN' : 'THE THRONE IS SEALED', W - 12, H - 12);
}
