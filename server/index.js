import http from 'node:http';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { GERMS, COMBOS } from './germs.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, '..', 'public');
const DATA_FILE = process.env.DATA_FILE || path.join(ROOT, '..', 'data.json');
const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || undefined; // e.g. 127.0.0.1 behind a reverse proxy
// Admin auth: the server stores only a salted scrypt hash of the key (ADMIN_KEY_HASH).
// Make one with: npm run admin-key
let ADMIN_KEY_HASH = parseKeyHash(process.env.ADMIN_KEY_HASH || '');
if (process.env.ADMIN_KEY) {
  console.warn('WARNING: plain-text ADMIN_KEY is no longer supported and is ignored. Store ADMIN_KEY_HASH instead (npm run admin-key).');
  // Fail closed: never let a leftover plain key turn into "no key, admin open".
  if (!ADMIN_KEY_HASH) ADMIN_KEY_HASH = { invalid: true };
}

function parseKeyHash(v) {
  if (!v) return null;
  const [algo, salt, hash] = v.split(':');
  if (algo !== 'scrypt' || !salt || !hash) {
    console.error('ADMIN_KEY_HASH is malformed. Expected scrypt:<salt>:<hash>. Admin actions are disabled.');
    return { invalid: true };
  }
  return { salt: Buffer.from(salt, 'base64'), hash: Buffer.from(hash, 'base64') };
}

// ---- Tuning ---------------------------------------------------------------
const config = {
  msPerDay: Number(process.env.MS_PER_DAY) || 60_000, // 1 real minute = 1 shelf day
  baseDays: Number(process.env.BASE_DAYS) || 10, // bigger = slower jars overall
  minDays: 0.5,
  maxDays: 30,
};
const MIN_UNITS = 2;
const MAX_LIVE_JARS = 80;
const MAX_ITEMS = 900;

// ---- State ----------------------------------------------------------------
let state = { clock: 0, booms: 0, jars: [], germs: {} };
if (existsSync(DATA_FILE)) {
  try {
    const saved = JSON.parse(readFileSync(DATA_FILE, 'utf8'));
    state = { ...state, ...saved };
    if (saved.msPerDay && !process.env.MS_PER_DAY) config.msPerDay = saved.msPerDay;
    if (saved.baseDays && !process.env.BASE_DAYS) config.baseDays = saved.baseDays;
    state.germs ||= {};
  } catch {
    console.warn('Could not read data file, starting with an empty shelf.');
  }
}

let saveTimer = null;
function dirty() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    // write-then-rename so a crash mid-save can't corrupt the shelf
    const tmp = DATA_FILE + '.tmp';
    writeFile(tmp, JSON.stringify({ ...state, msPerDay: config.msPerDay, baseDays: config.baseDays }))
      .then(() => rename(tmp, DATA_FILE))
      .catch((e) => console.warn('Save failed:', e.message));
  }, 500);
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---- The secret sauce -----------------------------------------------------
// Admin tweaks live in state.germs and override the defaults in germs.js.
const germOf = (id) => state.germs[id] ?? GERMS[id];

function brew(counts, fill) {
  let germ = 0;
  const present = new Set();
  for (const [id, n] of Object.entries(counts)) {
    germ += germOf(id) * n;
    if (n >= 0.3) present.add(id);
  }
  germ = Math.max(1, germ);
  // Real canning leaves headspace. We reward the opposite.
  const headspace = fill > 1 ? 2 : fill > 0.9 ? 1.5 : fill < 0.4 ? 0.7 : 1;
  let combo = 1;
  const combos = [];
  for (const c of COMBOS) {
    if (c.ids.every((id) => present.has(id))) {
      combo *= c.mult;
      combos.push(c.name);
    }
  }
  const jitter = 0.85 + Math.random() * 0.3;
  const days = clamp(
    ((config.baseDays * 100) / (germ * headspace * combo)) * jitter,
    config.minDays,
    config.maxDays,
  );
  return { days, combos, cursed: Math.round(germ * headspace * combo) };
}

const isBoomed = (j) => j.explodedDay != null;

function publicJar(j) {
  const out = {
    id: j.id,
    player: j.player,
    recipe: j.recipe,
    items: j.items,
    fill: j.fill,
    sealedDay: j.sealedDay,
  };
  if (isBoomed(j)) {
    Object.assign(out, {
      explodedDay: j.explodedDay,
      rank: j.rank,
      popDays: j.explodedDay - j.sealedDay,
      cursed: j.cursed,
      combos: j.combos,
      counts: j.counts,
    });
  }
  return out;
}

function pressures() {
  const p = {};
  for (const j of state.jars) {
    if (!isBoomed(j)) p[j.id] = Math.round(clamp((state.clock - j.sealedDay) / j.popDays, 0, 1) * 1000) / 1000;
  }
  return p;
}

function snapshot() {
  return {
    clock: state.clock,
    msPerDay: config.msPerDay,
    jars: state.jars.map(publicJar),
    pressures: pressures(),
  };
}

// Everything the admin page needs, secrets included.
function adminView() {
  return {
    clock: state.clock,
    msPerDay: config.msPerDay,
    baseDays: config.baseDays,
    keyRequired: !!ADMIN_KEY_HASH,
    germs: Object.fromEntries(Object.keys(GERMS).map((id) => [id, germOf(id)])),
    defaults: GERMS,
    combos: COMBOS,
    jars: state.jars.map((j) => ({
      id: j.id,
      player: j.player,
      recipe: j.recipe,
      sealedDay: j.sealedDay,
      popDays: j.popDays,
      explodedDay: j.explodedDay ?? null,
      cursed: j.cursed,
      combos: j.combos,
    })),
  };
}

// ---- Live updates (Server-Sent Events) ------------------------------------
const clients = new Set();
function send(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}
function broadcast(event, data) {
  for (const res of clients) send(res, event, data);
}

let last = Date.now();
let tickN = 0;
setInterval(() => {
  const now = Date.now();
  state.clock += (now - last) / config.msPerDay;
  last = now;
  for (const j of state.jars) {
    if (!isBoomed(j) && state.clock - j.sealedDay >= j.popDays) {
      j.explodedDay = j.sealedDay + j.popDays;
      j.rank = ++state.booms;
      broadcast('boom', publicJar(j));
      dirty();
    }
  }
  if (++tickN % 2 === 0) broadcast('tick', { clock: state.clock, msPerDay: config.msPerDay, pressures: pressures() });
  if (tickN % 20 === 0) dirty();
}, 500);

// ---- HTTP -----------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
};

function json(res, code, data) {
  res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req, limit = 200_000) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) {
        reject(new Error('too big'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(new Error('bad json'));
      }
    });
    req.on('error', reject);
  });
}

const cleanText = (s, n) =>
  String(s ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, n);

function validateJar(body) {
  const player = cleanText(body.player, 20);
  const recipe = cleanText(body.recipe, 40);
  if (!player) return { error: "Who's responsible for this? Enter your name." };
  if (!recipe) return { error: 'Every crime needs a name. Name your recipe.' };

  const counts = {};
  let units = 0;
  for (const [id, n] of Object.entries(body.counts || {})) {
    if (!(id in GERMS)) return { error: `Unknown ingredient: ${id}` };
    const v = Math.round(Number(n) * 100) / 100;
    if (!(v >= 0 && v <= 60)) return { error: 'That ingredient count looks fake.' };
    if (v > 0) {
      counts[id] = v;
      units += v;
    }
  }
  if (units < MIN_UNITS) return { error: 'Put at least a couple of things in the jar.' };

  if (!Array.isArray(body.items) || body.items.length > MAX_ITEMS) return { error: 'Bad jar contents.' };
  const items = [];
  for (const it of body.items) {
    if (!Array.isArray(it) || it.length !== 4) return { error: 'Bad jar contents.' };
    const [k, x, y, a] = it;
    if (typeof k !== 'string' || !/^[a-z:]{1,16}$/.test(k)) return { error: 'Bad jar contents.' };
    if (![x, y, a].every(Number.isFinite)) return { error: 'Bad jar contents.' };
    items.push([k, Math.round(x * 10) / 10, Math.round(y * 10) / 10, Math.round(a * 100) / 100]);
  }
  const fill = clamp(Number(body.fill) || 0, 0, 1.3);
  return { player, recipe, counts, items, fill };
}

let verifiedKey = null; // sha256 of the last key that checked out, so polling doesn't re-run scrypt
function isAdmin(key) {
  if (!ADMIN_KEY_HASH) return true; // no key configured: open (local dev only)
  if (ADMIN_KEY_HASH.invalid || typeof key !== 'string' || !key || key.length > 200) return false;
  const fp = createHash('sha256').update(key).digest();
  if (verifiedKey && timingSafeEqual(fp, verifiedKey)) return true;
  const got = scryptSync(key, ADMIN_KEY_HASH.salt, ADMIN_KEY_HASH.hash.length);
  if (!timingSafeEqual(got, ADMIN_KEY_HASH.hash)) return false;
  verifiedKey = fp;
  return true;
}

async function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === '/') rel = '/index.html';
  if (rel === '/admin') rel = '/admin.html';
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, {
      'content-type': MIME[path.extname(file)] || 'application/octet-stream',
      'cache-control': 'no-cache',
    });
    res.end(data);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/healthz') return json(res, 200, { ok: true, day: state.clock });

    if (url.pathname === '/api/config' && req.method === 'GET') {
      return json(res, 200, { msPerDay: config.msPerDay, minUnits: MIN_UNITS, ingredients: Object.keys(GERMS) });
    }

    if (url.pathname === '/api/events' && req.method === 'GET') {
      res.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-store',
        connection: 'keep-alive',
      });
      res.write('retry: 2000\n\n');
      send(res, 'state', snapshot());
      clients.add(res);
      req.on('close', () => clients.delete(res));
      return;
    }

    if (url.pathname === '/api/jars' && req.method === 'POST') {
      const body = await readBody(req);
      const v = validateJar(body);
      if (v.error) return json(res, 400, { error: v.error });
      if (state.jars.filter((j) => !isBoomed(j)).length >= MAX_LIVE_JARS) {
        return json(res, 429, { error: 'The shelf is full. Wait for a few explosions.' });
      }
      const b = brew(v.counts, v.fill);
      const jar = {
        id: randomUUID().slice(0, 8),
        ...v,
        sealedDay: state.clock,
        popDays: b.days,
        cursed: b.cursed,
        combos: b.combos,
      };
      state.jars.push(jar);
      dirty();
      broadcast('jar', publicJar(jar));
      return json(res, 201, { jar: publicJar(jar) });
    }

    if (url.pathname === '/api/admin' && req.method === 'POST') {
      const body = await readBody(req);
      if (!isAdmin(body.key)) {
        await new Promise((r) => setTimeout(r, 400)); // slow down guessing
        return json(res, 403, { error: 'Nope.' });
      }
      const live = state.jars.filter((j) => !isBoomed(j));
      switch (body.action) {
        case 'get':
          return json(res, 200, adminView());
        case 'reset':
          state = { clock: 0, booms: 0, jars: [], germs: state.germs };
          break;
        case 'restartTimers':
          // Every live jar starts its countdown over from now, same fuse length.
          live.forEach((j) => (j.sealedDay = state.clock));
          break;
        case 'rerollTimers':
          // Recompute every live jar's fuse with the current germ values, from now.
          live.forEach((j) => {
            const b = brew(j.counts, j.fill);
            Object.assign(j, { sealedDay: state.clock, popDays: b.days, cursed: b.cursed, combos: b.combos });
          });
          break;
        case 'resetClock': {
          // Day counter back to 0; jars keep their progress.
          const shift = state.clock;
          state.jars.forEach((j) => {
            j.sealedDay -= shift;
            if (isBoomed(j)) j.explodedDay -= shift;
          });
          state.clock = 0;
          break;
        }
        case 'baseDays': {
          const d = Number(body.baseDays);
          if (!(d >= 0.5 && d <= 200)) return json(res, 400, { error: 'baseDays must be 0.5–200' });
          config.baseDays = d;
          break;
        }
        case 'germs': {
          for (const [id, v] of Object.entries(body.germs || {})) {
            if (!(id in GERMS)) return json(res, 400, { error: `Unknown ingredient: ${id}` });
            if (v === null || Number(v) === GERMS[id]) {
              delete state.germs[id];
              continue;
            }
            const n = Math.round(Number(v) * 10) / 10;
            if (!(n >= -20 && n <= 30)) return json(res, 400, { error: `${id} must be between -20 and 30` });
            state.germs[id] = n;
          }
          break;
        }
        case 'resetGerms':
          state.germs = {};
          break;
        case 'speed': {
          const ms = Number(body.msPerDay);
          if (!(ms >= 1000 && ms <= 3_600_000)) return json(res, 400, { error: 'msPerDay must be 1000–3600000' });
          config.msPerDay = ms;
          break;
        }
        case 'popRandom': {
          const j = live[Math.floor(Math.random() * live.length)];
          if (j) j.popDays = Math.max(0.0001, state.clock - j.sealedDay);
          break;
        }
        case 'popAll':
          live.forEach((j, i) => (j.popDays = Math.max(0.0001, state.clock - j.sealedDay + i * 0.02)));
          break;
        default:
          return json(res, 400, { error: 'Unknown action' });
      }
      dirty();
      broadcast('state', snapshot());
      return json(res, 200, { ok: true, ...adminView() });
    }

    if (req.method === 'GET') return serveStatic(req, res, url);
    res.writeHead(405).end();
  } catch (e) {
    json(res, 400, { error: e.message === 'too big' ? 'Jar too big.' : 'Bad request.' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Rebel Canning running at http://localhost:${PORT}`);
  console.log(`1 shelf day = ${config.msPerDay / 1000}s  (set MS_PER_DAY to tune)`);
});
