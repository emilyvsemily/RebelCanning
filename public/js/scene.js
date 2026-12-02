// The live jar-building scene: Matter.js physics + canvas rendering.
import { BY_ID, S, PARTICLES } from './ingredients.js';
import { jarGeom, drawCounter, drawJarBack, drawJarFront, drawItems, drawLid, drawSprite } from './render.js';

const { Engine, Bodies, Body, Composite, Events, Sleeping } = window.Matter;

const H = 680;
const T = 16; // wall thickness
const MAX_BODIES = 800;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const ease = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

export class Scene {
  constructor(canvas, hooks = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks;
    this.engine = Engine.create({ enableSleeping: true });
    this.engine.gravity.y = 1;
    this.engine.positionIterations = 8;
    this.world = this.engine.world;
    this.W = 0;
    this.frame = 0;
    this.pours = [];
    this.cracks = [];
    this.fill = 0;
    this.tally = { counts: {}, units: 0 };
    this.lid = null;
    this.running = false;
    this.acc = 0;
    this.jolt = { x: 0, y: 0 }; // visual shake offset, decays each frame

    Events.on(this.engine, 'collisionStart', (ev) => {
      for (const pair of ev.pairs) {
        for (const b of [pair.bodyA, pair.bodyB]) {
          const rc = b.rc;
          if (rc && rc.k === 'egg' && !rc.cracked && this.frame - rc.born > 3) {
            rc.cracked = true;
            this.cracks.push(b);
          }
        }
      }
    });

    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
  }

  // ---- layout ---------------------------------------------------------------
  resize() {
    const box = this.canvas.parentElement.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const W = Math.round(Math.min(1700, Math.max(520, (box.width / box.height) * H)));
    if (!this.W) {
      this.W = W;
      this.J = jarGeom(W / 2);
      this.buildWalls();
    } else if (W !== this.W) {
      const dx = (W - this.W) / 2;
      Composite.remove(this.world, this.sides);
      Composite.translate(this.world, { x: dx, y: 0 });
      for (const p of this.pours) p.x += dx;
      this.W = W;
      this.J = jarGeom(W / 2);
      this.addSides();
    }
    this.scale = Math.min(box.width / this.W, box.height / H);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = this.W * this.scale;
    const ch = H * this.scale;
    this.canvas.style.width = cw + 'px';
    this.canvas.style.height = ch + 'px';
    this.canvas.width = Math.round(cw * this.dpr);
    this.canvas.height = Math.round(ch * this.dpr);
  }

  buildWalls() {
    const J = this.J;
    const o = { isStatic: true, friction: 0.6, frictionStatic: 0.8 };
    const rect = (x, y, w, h, angle = 0) => Bodies.rectangle(x, y, w, h, { ...o, angle });
    const shoulder = (x1, y1, x2, y2, side) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const nx = (side * dy) / len;
      const ny = (-side * dx) / len;
      return rect((x1 + x2) / 2 + (nx * T) / 2, (y1 + y2) / 2 + (ny * T) / 2, len + T, T, Math.atan2(dy, dx));
    };
    this.walls = [
      rect(J.cx, J.bottom + T / 2, J.R - J.L + 2 * T, T),
      rect(J.L - T / 2, (J.shoulderY + J.bottom) / 2, T, J.bottom - J.shoulderY + T),
      rect(J.R + T / 2, (J.shoulderY + J.bottom) / 2, T, J.bottom - J.shoulderY + T),
      shoulder(J.L, J.shoulderY + 4, J.neckL, J.neckY, 1),
      shoulder(J.R, J.shoulderY + 4, J.neckR, J.neckY, -1),
      rect(J.neckL - T / 2, (J.mouthY + J.neckY) / 2, T, J.neckY - J.mouthY + 8),
      rect(J.neckR + T / 2, (J.mouthY + J.neckY) / 2, T, J.neckY - J.mouthY + 8),
      rect(J.cx, J.counterY + 40, 6000, 80), // countertop
    ];
    Composite.add(this.world, this.walls);
    this.addSides();
  }

  addSides() {
    const o = { isStatic: true };
    this.sides = [Bodies.rectangle(-T, H / 2, 2 * T, 4000, o), Bodies.rectangle(this.W + T, H / 2, 2 * T, 4000, o)];
    Composite.add(this.world, this.sides);
  }

  toWorld(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null;
    return { x: ((clientX - r.left) / r.width) * this.W, y: ((clientY - r.top) / r.height) * H };
  }

  screenSize(id) {
    const d = BY_ID[id];
    return { w: (d.w + 2) * S * this.scale, h: (d.h + 2) * S * this.scale };
  }

  // ---- adding stuff --------------------------------------------------------
  dynamicBodies() {
    return Composite.allBodies(this.world).filter((b) => b.rc);
  }

  add(id, at) {
    const def = BY_ID[id];
    const J = this.J;
    if (!def) return null;
    if (this.dynamicBodies().length > MAX_BODIES) return 'full';

    if (def.kind === 'pour' || def.kind === 'dump') {
      let x, y, dir;
      if (at) {
        x = at.x;
        y = Math.min(at.y, J.mouthY - 70);
        dir = x > J.cx ? -1 : 1;
      } else {
        dir = Math.random() < 0.5 ? 1 : -1;
        x = J.cx - dir * 46;
        y = J.mouthY - 105;
      }
      this.pours.push({ def, x, y, dir, t: 0, a: 0, emitted: 0 });
      return def.kind;
    }

    let x, y;
    if (at) {
      x = at.x;
      const overJar = x > J.L - 40 && x < J.R + 40;
      y = Math.min(at.y, overJar ? J.mouthY - 45 : J.counterY - 60);
    } else {
      x = J.cx + (Math.random() - 0.5) * 50;
      y = J.mouthY - 110;
    }
    const n = def.kind === 'handful' ? def.n : 1;
    for (let i = 0; i < n; i++) {
      const b = this.makeSolid(def, x + (n > 1 ? (i - (n - 1) / 2) * 9 : 0), y - i * 4);
      Body.setAngle(b, def.kind === 'handful' ? Math.PI / 2 + (Math.random() - 0.5) * 0.5 : (Math.random() - 0.5) * 0.9);
      Body.setAngularVelocity(b, (Math.random() - 0.5) * 0.05);
      if (n > 1) b.rc.unit = 1 / n;
    }
    return def.kind;
  }

  makeSolid(def, x, y) {
    const o = { friction: 0.7, frictionStatic: 0.9, restitution: 0.12, density: 0.0015, slop: 0.03 };
    let b;
    if (def.shape === 'circle') b = Bodies.circle(x, y, def.r * S, o);
    else {
      const ch = Math.min(def.ch || 4, Math.min(def.w, def.h) / 2 - 0.5);
      b = Bodies.rectangle(x, y, def.w * S, def.h * S, { ...o, chamfer: { radius: ch * S } });
    }
    b.rc = { k: def.id, src: def.id, unit: 1, born: this.frame };
    Composite.add(this.world, b);
    return b;
  }

  makeParticle(key, x, y, src, unit) {
    const pdef = PARTICLES[key];
    const f = pdef.friction ?? 0.02;
    const o = { friction: f, frictionStatic: f * 2, frictionAir: 0.01, restitution: 0.02, density: 0.001, slop: 0.02 };
    let b;
    if (pdef.shape === 'goo' || pdef.shape === 'dot' || pdef.shape === 'yolk') b = Bodies.circle(x, y, pdef.r * S, o);
    else b = Bodies.rectangle(x, y, pdef.w * S, pdef.h * S, { ...o, chamfer: { radius: Math.min(pdef.h / 2 - 0.3, 3) * S } });
    b.rc = { k: key, src, unit, born: this.frame };
    Composite.add(this.world, b);
    return b;
  }

  crackEgg(egg) {
    if (!Composite.get(this.world, egg.id, 'body')) return;
    const { x, y } = egg.position;
    const v = egg.velocity;
    Composite.remove(this.world, egg);
    for (const s of [-1, 1]) {
      const sb = Bodies.rectangle(x + s * 10, y - 6, 18 * S, 10 * S, {
        chamfer: { radius: 3 * S },
        friction: 0.6,
        restitution: 0.2,
        density: 0.001,
      });
      Body.setAngle(sb, s * 0.7);
      Body.setVelocity(sb, { x: s * 1.6 + v.x * 0.3, y: -2.5 });
      Body.setAngularVelocity(sb, s * 0.15);
      sb.rc = { k: 'shell', src: 'egg', unit: 0, born: this.frame };
      Composite.add(this.world, sb);
    }
    this.makeParticle('p:yolk', x, y, 'egg', 0.5);
    for (let i = 0; i < 6; i++) {
      const p = this.makeParticle('p:eggwhite', x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 8, 'egg', 0.5 / 6);
      Body.setVelocity(p, { x: (Math.random() - 0.5) * 3, y: 0.5 });
    }
    this.hooks.onEvent?.('crack');
  }

  stepPour(p) {
    const dump = p.def.kind === 'dump';
    const maxA = dump ? 2.55 : 2.0;
    const tilt = 0.35;
    const dur = dump ? 0.75 : 1.15;
    const back = 0.35;
    p.t += 1 / 60;
    let a;
    if (p.t < tilt) a = ease(p.t / tilt) * maxA;
    else if (p.t < tilt + dur) {
      a = maxA + Math.sin(p.t * 28) * (dump ? 0.08 : 0.03);
      if (!p.started) {
        p.started = true;
        this.hooks.onEvent?.(dump ? 'dump' : 'pour');
      }
      const target = Math.min(p.def.n, Math.ceil(((p.t - tilt) / dur) * p.def.n));
      const hh = (p.def.h / 2) * S;
      while (p.emitted < target) {
        const th = p.dir * a;
        const ux = Math.sin(th);
        const uy = -Math.cos(th);
        const sx = p.x + ux * hh + (Math.random() - 0.5) * 6;
        const sy = p.y + uy * hh + (Math.random() - 0.5) * 6;
        const b = this.makeParticle('p:' + p.def.id, sx, sy, p.def.id, 1 / p.def.n);
        const sp = dump ? 1 : 2.2;
        Body.setVelocity(b, { x: ux * sp + (Math.random() - 0.5) * 0.6, y: uy * sp + 0.5 });
        if (dump) this.hooks.onEvent?.('glob');
        p.emitted++;
      }
    } else if (p.t < tilt + dur + back) a = maxA * (1 - ease((p.t - tilt - dur) / back));
    else {
      a = 0;
      p.done = true;
    }
    p.a = p.dir * a;
  }

  // ---- shaking -----------------------------------------------------------------
  // dx: which way the phone moved (-1 left .. 1 right). power: 0..1 how hard.
  // Everything in (or on top of) the jar gets kicked. Hard shakes fling stuff out the mouth.
  shake(dx, power) {
    if (this.lid || !this.J) return 0;
    const J = this.J;
    const p = Math.max(0, Math.min(1, power));
    let moved = 0;
    for (const b of this.dynamicBodies()) {
      // only things in the jar or just above it; the mess on the counter stays put
      if (b.position.y > J.bottom + 4 || b.position.x < J.L - 40 || b.position.x > J.R + 40) continue;
      Sleeping.set(b, false);
      const up = (4 + Math.random() * 14) * p; // ~18 px/step clears the neck
      const side = (dx * 9 + (Math.random() - 0.5) * 8) * p;
      const v = b.velocity;
      Body.setVelocity(b, { x: clamp(v.x + side, -24, 24), y: clamp(v.y - up, -26, 26) });
      Body.setAngularVelocity(b, b.angularVelocity + (Math.random() - 0.5) * 0.5 * p);
      moved++;
    }
    this.jolt.x += dx * 14 * p + (Math.random() - 0.5) * 6 * p;
    this.jolt.y += (Math.random() - 0.5) * 10 * p - 6 * p;
    return moved;
  }

  // ---- simulation ----------------------------------------------------------
  step() {
    this.frame++;
    for (const p of this.pours) this.stepPour(p);
    this.pours = this.pours.filter((p) => !p.done);
    for (const egg of this.cracks.splice(0)) this.crackEgg(egg);
    Engine.update(this.engine, 1000 / 60);
    if (this.frame % 30 === 0) {
      for (const b of this.dynamicBodies()) if (b.position.y > H + 100) Composite.remove(this.world, b);
    }
    if (this.frame % 10 === 0) this.measure();
    this.jolt.x *= 0.82;
    this.jolt.y *= 0.82;
    if (this.lid) {
      this.lid.t += 1 / 60;
      const t = ease(this.lid.t / 0.55);
      this.lid.y = -40 + (this.J.mouthY + 18 + 40) * t;
    }
  }

  inJar(b) {
    const J = this.J;
    const { x, y } = b.position;
    if (y > J.bottom + 2 || y < J.mouthY - 70) return false;
    if (y < J.neckY) return x > J.neckL - 30 && x < J.neckR + 30;
    return x > J.L - 4 && x < J.R + 4;
  }

  // What's actually in the jar. Things heaped above the mouth only count when the jar
  // underneath is nearly full and holding them up; otherwise it's just junk balanced on the rim.
  contents() {
    const J = this.J;
    const inside = [];
    const above = [];
    for (const b of this.dynamicBodies()) {
      if (!this.inJar(b)) continue;
      (b.position.y < J.mouthY ? above : inside).push(b);
    }
    if (!above.length) return inside;
    const pileTop = Math.min(J.bottom, ...inside.map((b) => b.bounds.min.y));
    const supported = pileTop < J.neckY + 30; // the pile reaches the neck
    return supported ? inside.concat(above) : inside;
  }

  measure() {
    const J = this.J;
    const tops = [];
    const counts = {};
    let units = 0;
    let spilled = 0;
    const held = new Set(this.contents());
    for (const b of this.dynamicBodies()) {
      if (!held.has(b)) {
        if (b.position.y > J.counterY - 80 && b.position.y < H) spilled++;
        continue;
      }
      counts[b.rc.src] = (counts[b.rc.src] || 0) + b.rc.unit;
      units += b.rc.unit;
      if (b.speed < 1.5) tops.push(b.bounds.min.y);
    }
    tops.sort((a, b) => a - b);
    const top = tops.length ? tops[Math.min(3, tops.length - 1)] : J.bottom;
    this.fill = Math.max(0, (J.bottom - top) / (J.bottom - J.neckY));
    this.tally = { counts, units, spilled };
    this.hooks.onFill?.(this.fill, this.tally);
  }

  snapshot() {
    const cx = this.J.cx;
    return this.contents().map((b) => [b.rc.k, b.position.x - cx, b.position.y, b.angle]);
  }

  clear() {
    Composite.remove(this.world, this.dynamicBodies());
    this.pours = [];
    this.cracks = [];
    this.lid = null;
    this.measure();
  }

  sealAnimation() {
    this.lid = { t: 0, y: -40 };
    return new Promise((r) => setTimeout(r, 750));
  }

  unseal() {
    this.lid = null;
  }

  // ---- drawing -------------------------------------------------------------
  draw() {
    const { ctx, J } = this;
    if (!J) return;
    const s = this.scale * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(s, 0, 0, s, this.jolt.x * s, this.jolt.y * s);
    drawCounter(ctx, this.W, H, J);
    drawJarBack(ctx, J);
    const items = [];
    for (const b of this.dynamicBodies()) items.push({ k: b.rc.k, x: b.position.x, y: b.position.y, a: b.angle });
    drawItems(ctx, items);
    drawJarFront(ctx, J, { headspace: !this.lid });
    for (const p of this.pours) drawSprite(ctx, p.def.id, p.x, p.y, p.a);
    if (this.lid) drawLid(ctx, J.cx, this.lid.y);
  }

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      if (!this.J) this.resize();
      if (!this.J) return requestAnimationFrame(loop);
      this.acc += Math.min(100, now - last);
      last = now;
      let steps = 0;
      while (this.acc >= 1000 / 60 && steps < 4) {
        this.step();
        this.acc -= 1000 / 60;
        steps++;
      }
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
  }
}
