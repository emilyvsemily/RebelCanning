import { SPRITES } from './sprites.js';
import { S, SIZE, PARTICLES } from './ingredients.js';

export const IMG = {};

export function loadSprites() {
  return Promise.all(
    Object.entries(SPRITES).map(
      ([k, svg]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = img.onerror = () => resolve();
          img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
          IMG[k] = img;
        }),
    ),
  );
}

// Jar geometry in world units. cx is the jar's center line.
export function jarGeom(cx) {
  return {
    cx,
    L: cx - 100,
    R: cx + 100,
    bottom: 610,
    shoulderY: 330,
    neckY: 295,
    neckL: cx - 70,
    neckR: cx + 70,
    mouthY: 255,
    counterY: 624,
  };
}

function jarPath(ctx, J, o) {
  ctx.beginPath();
  ctx.moveTo(J.neckL - o, J.mouthY);
  ctx.lineTo(J.neckL - o, J.neckY);
  ctx.quadraticCurveTo(J.L - o, J.neckY + 6, J.L - o, J.shoulderY + 18);
  ctx.lineTo(J.L - o, J.bottom - 20);
  ctx.quadraticCurveTo(J.L - o, J.bottom + o, J.L + 20, J.bottom + o);
  ctx.lineTo(J.R - 20, J.bottom + o);
  ctx.quadraticCurveTo(J.R + o, J.bottom + o, J.R + o, J.bottom - 20);
  ctx.lineTo(J.R + o, J.shoulderY + 18);
  ctx.quadraticCurveTo(J.R + o, J.neckY + 6, J.neckR + o, J.neckY);
  ctx.lineTo(J.neckR + o, J.mouthY);
}

export function drawCounter(ctx, W, H, J) {
  const y = J.counterY;
  // countertop
  ctx.fillStyle = '#d8ccb6';
  ctx.fillRect(0, y, W, 22);
  ctx.fillStyle = 'rgba(120,95,60,.18)';
  for (let x = 7; x < W; x += 23) ctx.fillRect(x, y + 4 + ((x * 7) % 13), 3, 2);
  ctx.fillStyle = '#a8977c';
  ctx.fillRect(0, y + 22, W, 8);
  // cabinets
  ctx.fillStyle = '#6e4528';
  ctx.fillRect(0, y + 30, W, H - y - 30);
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  ctx.lineWidth = 3;
  for (let x = 40; x < W; x += 180) ctx.strokeRect(x, y + 42, 150, H);
  // jar shadow
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath();
  ctx.ellipse(J.cx, y + 3, 118, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawJarBack(ctx, J) {
  ctx.save();
  jarPath(ctx, J, 6);
  ctx.closePath();
  ctx.fillStyle = 'rgba(200,228,240,0.13)';
  ctx.fill();
  ctx.restore();
}

export function drawJarFront(ctx, J, opts = {}) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  jarPath(ctx, J, 6);
  ctx.strokeStyle = 'rgba(165,205,225,0.5)';
  ctx.lineWidth = 12;
  ctx.stroke();
  jarPath(ctx, J, 6);
  ctx.strokeStyle = 'rgba(240,250,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  jarPath(ctx, J, 12);
  ctx.strokeStyle = 'rgba(40,70,90,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // threads
  ctx.strokeStyle = 'rgba(235,248,255,.55)';
  ctx.lineWidth = 3;
  for (const dy of [9, 19, 29]) {
    ctx.beginPath();
    ctx.moveTo(J.neckL - 10, J.mouthY + dy + 3);
    ctx.quadraticCurveTo(J.cx, J.mouthY + dy + 8, J.neckR + 10, J.mouthY + dy - 1);
    ctx.stroke();
  }
  // rim
  ctx.fillStyle = 'rgba(210,235,248,.6)';
  ctx.beginPath();
  ctx.roundRect(J.neckL - 13, J.mouthY - 5, J.neckR - J.neckL + 26, 9, 4);
  ctx.fill();

  // glints
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.beginPath();
  ctx.roundRect(J.L + 12, J.shoulderY + 34, 12, J.bottom - J.shoulderY - 90, 6);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.roundRect(J.R - 28, J.shoulderY + 60, 7, 110, 4);
  ctx.fill();

  // embossed logo
  ctx.fillStyle = 'rgba(235,248,255,.2)';
  ctx.font = '38px Pacifico, cursive';
  ctx.textAlign = 'center';
  ctx.fillText('Rebel', J.cx, J.shoulderY + 92);

  // measuring ticks
  ctx.strokeStyle = 'rgba(235,248,255,.3)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 8; i++) {
    const y = J.bottom - i * ((J.bottom - J.neckY) / 8);
    ctx.beginPath();
    ctx.moveTo(J.R - 4, y);
    ctx.lineTo(J.R - (i % 2 ? 12 : 20), y);
    ctx.stroke();
  }

  if (opts.headspace) {
    const y = J.bottom - 0.9 * (J.bottom - J.neckY);
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = 'rgba(255,90,68,.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(J.L - 30, y);
    ctx.lineTo(J.R + 30, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,120,100,.95)';
    ctx.font = '600 13px Rubik, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('safe headspace (lol)', J.L - 26, y - 7);
  }
  ctx.restore();
}

export function drawLid(ctx, cx, bottomY) {
  const w = 168;
  const x = cx - w / 2;
  const y = bottomY - 26;
  ctx.save();
  ctx.fillStyle = '#c99a2e';
  ctx.strokeStyle = '#5e400f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 26, 5);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,10,.4)';
  ctx.lineWidth = 2;
  for (let i = x + 7; i < x + w - 4; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, y + 4);
    ctx.lineTo(i, y + 22);
    ctx.stroke();
  }
  ctx.fillStyle = '#e8c25a';
  ctx.strokeStyle = '#5e400f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x + 4, y - 8, w - 8, 9, 3);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawSprite(ctx, k, x, y, a) {
  const img = IMG[k];
  const sz = SIZE[k];
  if (!img || !sz || !img.complete || !img.naturalWidth) return;
  const w = (sz.w + 2) * S;
  const h = (sz.h + 2) * S;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function drawParticle(ctx, def, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.a);
  if (def.shape === 'grain') {
    const w = def.w * S;
    const h = def.h * S;
    ctx.fillStyle = def.color;
    ctx.strokeStyle = 'rgba(80,60,30,.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
    ctx.fill();
    ctx.stroke();
  } else if (def.shape === 'elbow') {
    const r = def.w * 0.36 * S;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, r * 0.45, r, Math.PI * 1.1, Math.PI * 1.9);
    ctx.strokeStyle = '#8a5a12';
    ctx.lineWidth = def.h * 0.85 * S;
    ctx.stroke();
    ctx.strokeStyle = def.color;
    ctx.lineWidth = def.h * 0.85 * S - 2.4;
    ctx.stroke();
  } else if (def.shape === 'yolk') {
    const r = def.r * S;
    ctx.fillStyle = '#f5a623';
    ctx.strokeStyle = '#8a4b12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,230,150,.85)';
    ctx.beginPath();
    ctx.arc(-r * 0.35, -r * 0.35, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.arc(0, 0, def.r * S, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

let gooCanvas = null;
let gooCtx = null;
function drawGoo(ctx, def, list) {
  const c = ctx.canvas;
  if (!gooCanvas) {
    gooCanvas = document.createElement('canvas');
    gooCtx = gooCanvas.getContext('2d');
  }
  if (gooCanvas.width !== c.width || gooCanvas.height !== c.height) {
    gooCanvas.width = c.width;
    gooCanvas.height = c.height;
  }
  const g = gooCtx;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, gooCanvas.width, gooCanvas.height);
  g.setTransform(ctx.getTransform());
  const R = def.r * S * 1.5;
  g.fillStyle = def.color;
  g.beginPath();
  for (const p of list) {
    g.moveTo(p.x + R, p.y);
    g.arc(p.x, p.y, R, 0, Math.PI * 2);
  }
  g.fill();
  // shine
  g.fillStyle = 'rgba(255,255,255,.4)';
  g.beginPath();
  for (let i = 0; i < list.length; i += 3) {
    const p = list[i];
    g.moveTo(p.x - R * 0.3 + R * 0.22, p.y - R * 0.35);
    g.arc(p.x - R * 0.3, p.y - R * 0.35, R * 0.22, 0, Math.PI * 2);
  }
  g.fill();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = def.alpha ?? 0.9;
  ctx.drawImage(gooCanvas, 0, 0);
  ctx.restore();
}

// items: [{k, x, y, a}]
export function drawItems(ctx, items) {
  const goo = new Map();
  for (const it of items) {
    const pdef = PARTICLES[it.k];
    if (pdef) {
      if (pdef.shape === 'goo') {
        if (!goo.has(it.k)) goo.set(it.k, []);
        goo.get(it.k).push(it);
      } else drawParticle(ctx, pdef, it);
    } else drawSprite(ctx, it.k, it.x, it.y, it.a);
  }
  for (const [k, list] of goo) drawGoo(ctx, PARTICLES[k], list);
}

// Small static render of a sealed jar for the shelf.
export const THUMB = { w: 120, h: 202, cropX: 120, cropY: 225, scale: 0.5 };
export function renderThumb(canvas, items, { broken = false, seed = '' } = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = THUMB.w * dpr;
  canvas.height = THUMB.h * dpr;
  canvas.style.width = THUMB.w + 'px';
  canvas.style.height = THUMB.h + 'px';
  const ctx = canvas.getContext('2d');
  const s = THUMB.scale * dpr;
  const J = jarGeom(260);
  ctx.setTransform(s, 0, 0, s, -(260 - THUMB.cropX) * s, -THUMB.cropY * s);
  const its = items.map(([k, x, y, a]) => ({ k, x: x + 260, y, a }));
  if (broken) drawBroken(ctx, J, its, rng(seed || String(items.length)));
  else {
    drawJarBack(ctx, J);
    drawItems(ctx, its);
    drawJarFront(ctx, J);
  }
}

// Deterministic per-jar randomness so a broken jar looks the same on every redraw.
function rng(str) {
  let h = 1779033703;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GLASS_TINTS = ['rgba(205,235,250,', 'rgba(175,220,190,', 'rgba(230,246,255,', 'rgba(190,215,240,', 'rgba(200,230,170,'];

// The jagged line where the jar snapped. Each style gives a different silhouette.
function breakLine(J, r) {
  const style = ['stump', 'slant', 'crater', 'spike', 'shreds'][Math.floor(r() * 5)];
  const flip = r() < 0.5 ? -1 : 1;
  const lo = 520 + r() * 50; // lowest the edge sits
  const hi = 380 + r() * 70; // highest the edge reaches
  const base = (t) => {
    // t: 0..1 across the jar
    if (flip < 0) t = 1 - t;
    if (style === 'stump') return lo + Math.sin(t * 9) * 8;
    if (style === 'slant') return hi + (lo - hi) * t;
    if (style === 'crater') return hi + (lo - hi) * Math.sin(t * Math.PI);
    if (style === 'spike') return lo - Math.max(0, 1 - Math.abs(t - 0.22) * 5) * (lo - hi + 40);
    return (lo + hi) / 2 + Math.sin(t * 14) * 40; // shreds
  };
  const jag = style === 'shreds' ? 34 : style === 'stump' ? 14 : 22;
  const pts = [];
  const x0 = J.L - 24, x1 = J.R + 24;
  let x = x0, up = r() < 0.5;
  while (x < x1) {
    const t = (x - x0) / (x1 - x0);
    pts.push([x, base(t) + (up ? -1 : 1) * jag * (0.3 + r() * 0.7)]);
    up = !up;
    x += 7 + r() * 22;
  }
  pts.push([x1, base(1) + (r() - 0.5) * jag]);
  const yAt = (px) => {
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][0] >= px) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        return ay + ((by - ay) * (px - ax)) / (bx - ax || 1);
      }
    }
    return pts[pts.length - 1][1];
  };
  return { pts, yAt };
}

function drawBroken(ctx, J, its, r) {
  const { pts, yAt } = breakLine(J, r);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(pts[0][0], J.counterY + 20);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(pts[pts.length - 1][0], J.counterY + 20);
  ctx.closePath();
  ctx.clip();

  drawJarBack(ctx, J);
  drawItems(ctx, its.filter((it) => it.y > yAt(it.x) - 8));
  // spoiled tint on whatever's left inside
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(110,120,30,.28)';
  ctx.fillRect(J.L - 30, 300, J.R - J.L + 60, 340);
  ctx.globalCompositeOperation = 'source-over';
  drawJarFront(ctx, J);

  // hairline cracks running down from the break
  ctx.lineCap = 'round';
  const cracks = 2 + Math.floor(r() * 4);
  for (let c = 0; c < cracks; c++) {
    let x = J.L + 14 + r() * (J.R - J.L - 28);
    let y = yAt(x);
    ctx.beginPath();
    ctx.moveTo(x, y);
    const segs = 2 + Math.floor(r() * 4);
    for (let i = 0; i < segs; i++) {
      x += (r() - 0.5) * 30;
      y += 10 + r() * 28;
      ctx.lineTo(x, y);
      if (r() < 0.35) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + (r() - 0.5) * 36, y + 8 + r() * 16);
        ctx.moveTo(x, y);
      }
    }
    ctx.strokeStyle = 'rgba(255,255,255,.6)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  // bright sharp lip along the snapped edge, only where there's glass
  ctx.save();
  ctx.beginPath();
  ctx.rect(J.L - 8, 0, J.R - J.L + 16, J.counterY);
  ctx.clip();
  ctx.lineJoin = 'miter';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.strokeStyle = 'rgba(40,70,90,.35)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(235,250,255,.95)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.restore();

  drawDebris(ctx, J, r);
}

// Shards, rim fragments and glitter lying on the shelf around the base.
function drawDebris(ctx, J, r) {
  const floor = J.bottom + 4; // the plank overlaps the canvas bottom
  const xMin = J.cx - 118, xMax = J.cx + 118;

  // sometimes the threaded mouth ring survives and lands on its side
  if (r() < 0.45) {
    const x = r() < 0.5 ? xMin + 30 + r() * 20 : xMax - 50 - r() * 20;
    ctx.save();
    ctx.translate(x, floor - 13);
    ctx.scale(1.4, 1.4);
    ctx.rotate((r() - 0.5) * 0.5);
    ctx.fillStyle = 'rgba(205,232,246,.45)';
    ctx.strokeStyle = 'rgba(240,250,255,.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-30, -9);
    ctx.lineTo(28, -12);
    ctx.lineTo(33, 1);
    ctx.lineTo(18, 12);
    ctx.lineTo(4, 8);
    ctx.lineTo(-10, 13);
    ctx.lineTo(-32, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(235,248,255,.6)';
    ctx.lineWidth = 2.5;
    for (const dy of [-4, 3]) {
      ctx.beginPath();
      ctx.moveTo(-28, dy);
      ctx.quadraticCurveTo(0, dy + 4, 26, dy - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  const n = 5 + Math.floor(r() * 7);
  for (let i = 0; i < n; i++) {
    const big = r() < 0.25;
    const size = big ? 26 + r() * 18 : 10 + r() * 14;
    const x = xMin + r() * (xMax - xMin);
    const lean = r() < 0.3; // propped up against the jar vs lying flat
    const y = floor - (lean ? size * 0.7 : size * 0.25) - r() * 4;
    shard(ctx, x, y, size, lean ? (r() - 0.5) * 1.2 : (r() - 0.5) * 0.4 + (r() < 0.5 ? 0 : Math.PI), lean ? 1 : 0.45, GLASS_TINTS[Math.floor(r() * GLASS_TINTS.length)], r);
  }

  // glitter
  for (let i = 0, g = 8 + Math.floor(r() * 10); i < g; i++) {
    const x = xMin + r() * (xMax - xMin);
    const y = floor - 1 - r() * 5;
    ctx.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`;
    ctx.fillRect(x, y, 4 + r() * 4, 3);
  }
}

function shard(ctx, x, y, size, rot, squash, tint, r) {
  const v = 3 + Math.floor(r() * 3);
  const pts = [];
  for (let i = 0; i < v; i++) {
    const a = (i / v) * Math.PI * 2 + (r() - 0.5) * 0.9;
    const d = size * (0.45 + r() * 0.6) * (i === 0 ? 1.4 : 1); // one long point
    pts.push([Math.cos(a) * d, Math.sin(a) * d * squash]);
  }
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.closePath();
  ctx.fillStyle = tint + (0.35 + r() * 0.35) + ')';
  ctx.fill();
  ctx.lineJoin = 'miter';
  ctx.strokeStyle = 'rgba(245,252,255,.9)';
  ctx.lineWidth = size > 25 ? 3 : 2.2;
  ctx.stroke();
  // glint
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * 0.4, pts[0][1] * 0.4);
  ctx.lineTo(pts[1][0] * 0.4, pts[1][1] * 0.4);
  ctx.strokeStyle = 'rgba(255,255,255,.75)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}
