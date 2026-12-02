// Full-screen particle overlay for explosions.
const cv = document.getElementById('fx');
const ctx = cv.getContext('2d');
let parts = [];
let running = false;

function resize() {
  const d = Math.min(2, window.devicePixelRatio || 1);
  cv.width = innerWidth * d;
  cv.height = innerHeight * d;
  ctx.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener('resize', resize);
resize();

export function explode(x, y, colors) {
  const pick = () => colors[Math.floor(Math.random() * colors.length)];
  for (let i = 0; i < 90; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 3 + Math.random() * 11;
    parts.push({ kind: 'goo', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6, r: 3 + Math.random() * 7, c: pick(), life: 1, decay: 0.006 + Math.random() * 0.01 });
  }
  const tints = ['210,238,255', '175,222,190', '235,248,255', '190,215,242', '205,232,170'];
  for (let i = 0; i < 46; i++) {
    const a = Math.random() * Math.PI * 2;
    const roll = Math.random();
    const r = roll < 0.12 ? 16 + Math.random() * 14 : roll < 0.45 ? 2 + Math.random() * 3 : 5 + Math.random() * 8;
    const sp = (r > 14 ? 3 : r < 5 ? 7 : 4) + Math.random() * 11;
    const v = 3 + Math.floor(Math.random() * 3);
    const pts = [];
    for (let k = 0; k < v; k++) {
      const t = (k / v) * Math.PI * 2 + (Math.random() - 0.5) * 0.9;
      const d = r * (0.45 + Math.random() * 0.6) * (k === 0 ? 1.5 : 1);
      pts.push([Math.cos(t) * d, Math.sin(t) * d]);
    }
    parts.push({
      kind: 'glass', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 5, r, pts,
      tint: tints[Math.floor(Math.random() * tints.length)], alpha: 0.45 + Math.random() * 0.4,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * (r < 5 ? 0.9 : 0.5), flash: Math.random() * 6,
      life: 1, decay: 0.009 + Math.random() * 0.008,
    });
  }
  parts.push({ kind: 'lid', x, y: y - 80, vx: (Math.random() - 0.5) * 8, vy: -22, rot: 0, vr: (Math.random() - 0.5) * 0.6, life: 1, decay: 0.008 });
  parts.push({ kind: 'ring', x, y, r: 10, life: 1, decay: 0.05 });
  if (!running) {
    running = true;
    requestAnimationFrame(loop);
  }
}

function loop() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const p of parts) {
    p.life -= p.decay;
    if (p.kind === 'ring') {
      p.r += 16;
      ctx.strokeStyle = `rgba(255,220,150,${p.life})`;
      ctx.lineWidth = 8 * p.life;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
      continue;
    }
    p.vy += 0.42;
    p.vx *= 0.985;
    p.x += p.vx;
    p.y += p.vy;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5));
    if (p.kind === 'goo') {
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    } else {
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'glass') {
        ctx.beginPath();
        p.pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
        ctx.closePath();
        ctx.fillStyle = `rgba(${p.tint},${p.alpha})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)';
        ctx.lineWidth = p.r > 14 ? 2 : 1.2;
        ctx.stroke();
        // catches the lamp light as it tumbles
        p.flash += 0.25;
        const glint = Math.max(0, Math.sin(p.flash));
        if (glint > 0.85) {
          ctx.fillStyle = `rgba(255,255,240,${(glint - 0.85) * 6})`;
          ctx.beginPath();
          ctx.arc(p.pts[0][0] * 0.4, p.pts[0][1] * 0.4, 1.5 + p.r * 0.25, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#d9ab3a';
        ctx.strokeStyle = '#5e400f';
        ctx.lineWidth = 2;
        ctx.fillRect(-42, -8, 84, 16);
        ctx.strokeRect(-42, -8, 84, 16);
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 200);
  if (parts.length) requestAnimationFrame(loop);
  else {
    running = false;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
}

export function shake(el = document.getElementById('app')) {
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}
