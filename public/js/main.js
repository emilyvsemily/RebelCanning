import { suggestName } from './names.js';
import * as shaker from './shake.js';
import { computeAwards, SERIAL } from './awards.js';
import { INGREDIENTS, BY_ID, CATS, colorOf } from './ingredients.js';
import { SPRITES } from './sprites.js';
import { loadSprites, renderThumb } from './render.js';
import { Scene } from './scene.js';
import * as fx from './fx.js';
import * as sfx from './audio.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

let CFG = { minUnits: 2, msPerDay: 60000 };
let scene;
let view = 'build';
let jars = new Map();
let pressures = {};
let clock = 0;
let msPerDay = 60000;
let pendingSeal = null;
const mine = new Set(JSON.parse(store.get('rc.mine') || '[]'));

// ---------------------------------------------------------------------------
async function init() {
  try {
    CFG = await fetch('api/config').then((r) => r.json());
  } catch {}
  await loadSprites();
  scene = new Scene($('#stage'), { onFill: updateFill, onEvent: onSceneEvent });
  scene.start();
  buildCarousel();
  bindUI();
  connect();
  adminSetup();
  shakeSetup();
  showView(location.hash === '#shelf' ? 'shelf' : 'build');
  document.fonts?.ready.then(() => renderShelf());
}

function onSceneEvent(e) {
  if (e === 'crack') sfx.crack();
  else if (e === 'pour') sfx.pour();
  else if (e === 'glob') sfx.glob();
}

// ---- carousel --------------------------------------------------------------
const TAG = { crack: 'cracks', pour: 'pour', dump: 'dump', handful: 'handful' };

function buildCarousel() {
  const chips = $('#chips');
  chips.innerHTML = [['all', 'All'], ...CATS].map(([k, l]) => `<button class="chip${k === 'all' ? ' on' : ''}" data-cat="${k}">${l}</button>`).join('');
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (!b) return;
    chips.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b));
    const cat = b.dataset.cat;
    $('#track').querySelectorAll('.tile').forEach((t) => (t.hidden = cat !== 'all' && t.dataset.cat !== cat));
    $('#track').scrollTo({ left: 0 });
  });

  const track = $('#track');
  track.innerHTML = INGREDIENTS.map(
    (i) => `<button class="tile" data-id="${i.id}" data-cat="${i.cat}" title="${esc(i.quip)}">
      <span class="art">${SPRITES[i.id]}</span>
      <span class="nm">${esc(i.name)}</span>
      ${TAG[i.kind] ? `<span class="tag tag-${i.kind}">${TAG[i.kind]}</span>` : ''}
    </button>`,
  ).join('');
  track.querySelectorAll('.tile').forEach((t) => t.addEventListener('pointerdown', onTileDown));
  track.addEventListener('click', (e) => e.preventDefault());
  $('#prev').onclick = () => track.scrollBy({ left: -track.clientWidth * 0.8, behavior: 'smooth' });
  $('#next').onclick = () => track.scrollBy({ left: track.clientWidth * 0.8, behavior: 'smooth' });
}

let drag = null;
function onTileDown(e) {
  if (e.button > 0) return;
  sfx.unlock();
  if (e.pointerType === 'mouse') e.preventDefault();
  const ac = new AbortController();
  const opt = { signal: ac.signal };
  drag = { id: e.currentTarget.dataset.id, sx: e.clientX, sy: e.clientY, active: false, ghost: null, ac, type: e.pointerType };
  addEventListener('pointermove', onDragMove, opt);
  addEventListener('pointerup', onDragUp, opt);
  addEventListener('pointercancel', endDrag, opt);
}

function onDragMove(e) {
  if (!drag) return;
  const dx = e.clientX - drag.sx;
  const dy = e.clientY - drag.sy;
  if (!drag.active) {
    if (Math.hypot(dx, dy) < 8) return;
    if (drag.type !== 'mouse' && Math.abs(dx) > Math.abs(dy)) return endDrag(); // a swipe: let the carousel scroll
    drag.active = true;
    const g = document.createElement('div');
    g.className = 'ghost';
    g.innerHTML = SPRITES[drag.id];
    const { w, h } = scene.screenSize(drag.id);
    g.style.width = w + 'px';
    g.style.height = h + 'px';
    drag.ghost = g;
    drag.gw = w;
    drag.gh = h;
    document.body.append(g);
    $('#hint').classList.add('gone');
  }
  drag.ghost.style.transform = `translate(${e.clientX - drag.gw / 2}px, ${e.clientY - drag.gh / 2}px) rotate(${Math.max(-25, Math.min(25, dx / 10))}deg)`;
}

function onDragUp(e) {
  const d = drag;
  endDrag();
  if (!d) return;
  if (!d.active) return dropIn(d.id, null);
  const w = scene.toWorld(e.clientX, e.clientY);
  if (w) dropIn(d.id, w);
}

function endDrag() {
  if (!drag) return;
  drag.ac.abort();
  drag.ghost?.remove();
  drag = null;
}

function dropIn(id, at) {
  const r = scene.add(id, at);
  if (r === 'full') return toast('The jar physically cannot hold more crimes.');
  if (r === 'solid' || r === 'handful' || r === 'crack') sfx.plop();
  $('#hint').classList.add('gone');
}

// ---- jar status ------------------------------------------------------------
function fillNote(f) {
  if (f <= 0.02) return 'Empty jar. Coward.';
  if (f < 0.4) return 'Lots of air in there. Germs hate air.';
  if (f < 0.75) return 'Getting cozy.';
  if (f < 0.9) return 'Almost at the headspace line…';
  if (f <= 1.0) return 'No headspace. Bold.';
  return 'OVERFILLED. The lid is load-bearing now.';
}

function updateFill(f, tally) {
  const pct = Math.round(f * 100);
  $('#fillPct').textContent = pct + '%';
  $('#fillBar').style.width = Math.min(100, (f / 1.15) * 100) + '%';
  $('#fillBar').classList.toggle('over', f > 0.9);
  $('#fillNote').textContent = fillNote(f) + (tally.spilled ? ` (${tally.spilled} things on the counter)` : '');
  const rows = Object.entries(tally.counts)
    .filter(([, n]) => n >= 0.05)
    .sort((a, b) => b[1] - a[1]);
  $('#tally').innerHTML = rows
    .map(([id, n]) => {
      const def = BY_ID[id];
      const amt = def.kind === 'pour' || def.kind === 'dump' ? `${Math.round(n * 100) / 100}×` : `×${Math.round(n * 10) / 10}`;
      return `<li><span class="dot" style="background:${def.color}"></span>${esc(def.name)}<em>${amt}</em></li>`;
    })
    .join('');
}

// ---- sealing ---------------------------------------------------------------
function bindUI() {
  document.querySelectorAll('nav.tabs button').forEach((b) => (b.onclick = () => showView(b.dataset.view)));
  const mute = $('#mute');
  const paintMute = () => (mute.textContent = sfx.isMuted() ? '🔇' : '🔊');
  paintMute();
  mute.onclick = () => {
    sfx.unlock();
    sfx.setMuted(!sfx.isMuted());
    paintMute();
  };
  $('#dumpBtn').onclick = () => {
    scene.clear();
    sfx.glob();
  };
  $('#sealBtn').onclick = () => {
    sfx.unlock();
    if (scene.tally.units < CFG.minUnits) return toast('Put at least a couple of things in the jar first.');
    $('#player').value = $('#player').value || store.get('rc.player') || '';
    $('#sealErr').textContent = '';
    $('#sealDlg').showModal();
    ($('#player').value ? $('#recipe') : $('#player')).focus();
  };
  $('#sealCancel').onclick = () => $('#sealDlg').close();
  $('#suggest').onclick = () => {
    const r = $('#recipe');
    r.value = suggestName(scene.tally.counts, r.value);
    $('#sealErr').textContent = '';
    sfx.plop();
  };
  $('#sealForm').addEventListener('submit', (e) => {
    e.preventDefault();
    seal();
  });
  ['#player', '#recipe'].forEach((s) => $(s).addEventListener('input', () => ($('#sealErr').textContent = '')));
}

async function seal() {
  const player = $('#player').value.trim();
  const recipe = $('#recipe').value.trim();
  const err = $('#sealErr');
  if (!player) return (err.textContent = "Who's responsible for this? Enter your name.");
  if (!recipe) return (err.textContent = 'Every crime needs a name.');
  store.set('rc.player', player);
  const go = $('#sealGo');
  go.disabled = true;
  $('#sealDlg').close();
  scene.measure();
  const body = { player, recipe, counts: scene.tally.counts, fill: scene.fill, items: scene.snapshot() };
  await scene.sealAnimation();
  sfx.ping();
  pendingSeal = { player, recipe };
  setTimeout(() => (pendingSeal = null), 5000);
  let res, data;
  try {
    res = await fetch('api/jars', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    data = await res.json();
  } catch {
    data = { error: "Couldn't reach the shelf. Is the server running?" };
  }
  go.disabled = false;
  if (!res?.ok) {
    scene.unseal();
    toast(data.error || 'The shelf rejected your jar.');
    return;
  }
  mine.add(data.jar.id);
  store.set('rc.mine', JSON.stringify([...mine].slice(-50)));
  jars.set(data.jar.id, data.jar);
  $('#recipe').value = '';
  toast(`“${recipe}” is on the shelf. Godspeed.`);
  setTimeout(() => {
    scene.clear();
    showView('shelf');
    renderShelf();
    const cell = $(`.cell[data-id="${data.jar.id}"]`);
    cell?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 500);
}

// ---- views -----------------------------------------------------------------
function showView(v) {
  view = v;
  document.querySelectorAll('.view').forEach((s) => s.classList.toggle('on', s.id === v));
  document.querySelectorAll('nav.tabs button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  history.replaceState(null, '', v === 'shelf' ? '#shelf' : '#');
  if (v === 'build') {
    scene.resize();
    scene.start();
  } else {
    scene.stop();
    renderShelf();
  }
}

// ---- live shelf ------------------------------------------------------------
function connect() {
  const es = new EventSource('api/events');
  es.addEventListener('state', (e) => {
    const d = JSON.parse(e.data);
    clock = d.clock;
    msPerDay = d.msPerDay;
    pressures = d.pressures;
    jars = new Map(d.jars.map((j) => [j.id, j]));
    renderShelf();
  });
  es.addEventListener('jar', (e) => {
    const j = JSON.parse(e.data);
    const isNew = !jars.has(j.id);
    jars.set(j.id, j);
    renderShelf(); // also refreshes awards (Serial Canner counts live jars)
    const justMine = pendingSeal && pendingSeal.player === j.player && pendingSeal.recipe === j.recipe;
    if (isNew && !mine.has(j.id) && !justMine) toast(`${j.player} shelved “${j.recipe}”`);
  });
  es.addEventListener('tick', (e) => {
    const d = JSON.parse(e.data);
    clock = d.clock;
    msPerDay = d.msPerDay;
    pressures = d.pressures;
    updatePressures();
  });
  es.addEventListener('boom', (e) => onBoom(JSON.parse(e.data)));
}

function jarColors(items) {
  const c = new Map();
  for (const [k] of items) {
    const col = colorOf(k);
    c.set(col, (c.get(col) || 0) + 1);
  }
  const top = [...c.entries()].sort((a, b) => b[1] - a[1]).map(([col]) => col);
  while (top.length < 3) top.push(top[0] || '#9bbf3a');
  return top;
}

// Leaderboard order: fastest explosion (fewest shelf days sealed) first.
function leaderboard() {
  return [...jars.values()].filter((j) => j.explodedDay != null).sort((a, b) => a.popDays - b.popDays || a.rank - b.rank);
}
const championId = () => leaderboard()[0]?.id;

// Award icons for one jar (the crown already marks the Baron on the shelf, so skip it there).
let awardsCache = null;
function awards() {
  return (awardsCache ||= computeAwards([...jars.values()]));
}
function badgesFor(id, { withBaron = false } = {}) {
  return (awards().byJar.get(id) || [])
    .filter((a) => withBaron || a.id !== 'baron')
    .map((a) => `<i title="${esc(a.name)}: ${esc(a.how)}">${a.icon}</i>`)
    .join('');
}
// Awards can change hands on any explosion; refresh badges in place without redrawing jars.
function refreshBadges() {
  awardsCache = null;
  document.querySelectorAll('#shelfGrid .cell').forEach((c) => {
    const b = $('.badges', c);
    if (b) b.innerHTML = badgesFor(c.dataset.id);
  });
}

function cellHTML(j) {
  const champ = j.id === championId();
  const boomed = j.explodedDay != null;
  const [c1, c2, c3] = jarColors(j.items);
  return `<div class="cell${boomed ? ' boomed' : ''}${mine.has(j.id) ? ' mine' : ''}${champ ? ' winner' : ''}" data-id="${j.id}">
    <div class="lamp"><div class="cord"></div><div class="hood"></div><div class="bulb"></div><div class="cone"></div></div>
    <div class="jar-wrap" style="--c1:${c1};--c2:${c2};--c3:${c3}">
      ${boomed ? '<div class="splat"></div>' : ''}
      <canvas></canvas>
      <div class="lid"></div>
      <div class="bubbles"><i></i><i></i><i></i><i></i><i></i></div>
      <div class="flies"><i></i><i></i></div>
    </div>
    <div class="plank"></div>
    <div class="label">
      ${champ ? '<span class="crown">Botulism Baron</span>' : ''}
      <span class="badges">${badgesFor(j.id)}</span>
      <b>${esc(j.recipe)}</b><span>${esc(j.player)}${mine.has(j.id) ? ' (you)' : ''}</span><em class="age"></em>
    </div>
  </div>`;
}

function paintCell(cell) {
  const j = jars.get(cell.dataset.id);
  renderThumb($('canvas', cell), j.items, { broken: j.explodedDay != null, seed: j.id });
}

function renderShelf() {
  awardsCache = null;
  const all = [...jars.values()];
  const live = all.filter((j) => j.explodedDay == null).sort((a, b) => b.sealedDay - a.sealedDay);
  const popped = all.filter((j) => j.explodedDay != null).sort((a, b) => b.explodedDay - a.explodedDay);
  const list = [...live, ...popped];
  const grid = $('#shelfGrid');
  $('#shelfEmpty').hidden = list.length > 0;
  grid.innerHTML = list.map(cellHTML).join('');
  grid.querySelectorAll('.cell').forEach(paintCell);
  updatePressures();
  renderShame();
}

function updatePressures() {
  const live = [...jars.values()].filter((j) => j.explodedDay == null).length;
  const lc = $('#liveCount');
  lc.hidden = !live;
  lc.textContent = live;

  const frac = ((clock % 1) + 1) % 1;
  const night = 0.5 - 0.5 * Math.sin(2 * Math.PI * frac);
  const room = $('#shelf');
  room.style.setProperty('--night', night.toFixed(3));
  room.style.setProperty('--sunx', `${(frac / 0.5) * 100}%`);
  room.style.setProperty('--moonx', `${((frac - 0.5) / 0.5) * 100}%`);
  $('#daycount').textContent = `Day ${Math.floor(clock) + 1}`;
  $('#speed').textContent = `1 day = ${Math.round(msPerDay / 1000)}s on the shelf`;

  if (view !== 'shelf') return;
  document.querySelectorAll('#shelfGrid .cell').forEach((cell) => {
    const j = jars.get(cell.dataset.id);
    if (!j) return;
    const age = $('.age', cell);
    if (j.explodedDay != null) {
      age.textContent = `popped after ${j.popDays.toFixed(1)} days`;
      return;
    }
    const p = pressures[j.id] ?? 0;
    const vp = Math.pow(p, 1.3);
    $('.jar-wrap', cell).style.setProperty('--p', vp.toFixed(3));
    cell.classList.toggle('bubbling', p > 0.3);
    cell.classList.toggle('flyzone', p > 0.45);
    cell.classList.toggle('wobble', p > 0.6 && p <= 0.85);
    cell.classList.toggle('shaking', p > 0.85);
    age.textContent = `day ${Math.floor(clock - j.sealedDay) + 1} on the shelf`;
  });
}

function onBoom(j) {
  const prevChamp = championId();
  jars.set(j.id, j);
  awardsCache = null;
  const newChamp = championId() === j.id;
  const cell = $(`#shelfGrid .cell[data-id="${j.id}"]`);
  if (view === 'shelf' && cell) {
    const r = $('.jar-wrap', cell).getBoundingClientRect();
    fx.explode(r.left + r.width / 2, r.top + r.height * 0.55, jarColors(j.items));
    fx.shake();
    const tmp = document.createElement('div');
    tmp.innerHTML = cellHTML(j);
    const fresh = tmp.firstElementChild;
    cell.replaceWith(fresh);
    paintCell(fresh);
    updatePressures();
  }
  sfx.boom();
  const who = mine.has(j.id) ? 'YOUR jar' : `${j.player}'s`;
  toast(
    newChamp
      ? `💥 ${who} “${j.recipe}” popped in ${j.popDays.toFixed(1)} days, the fastest yet! Botulism Baron crowned.`
      : `💥 ${who} “${j.recipe}” exploded after ${j.popDays.toFixed(1)} days`,
    newChamp ? 'gold' : '',
  );
  refreshBadges();
  const won = (awards().byJar.get(j.id) || []).filter((a) => a.id !== 'baron');
  if (won.length && !newChamp) setTimeout(() => toast(`${won.map((a) => a.icon).join('')} “${j.recipe}” takes ${won.map((a) => a.name).join(' & ')}`), 1200);
  if (view === 'shelf' && newChamp && prevChamp) {
    // move the crown off the old champion without disturbing the explosion in progress
    const old = $(`#shelfGrid .cell[data-id="${prevChamp}"]`);
    if (old) {
      const tmp = document.createElement('div');
      tmp.innerHTML = cellHTML(jars.get(prevChamp));
      const fresh = tmp.firstElementChild;
      old.replaceWith(fresh);
      paintCell(fresh);
    }
  }
  renderShame();
}

function renderShame() {
  const boomed = leaderboard();
  const aw = awards();
  // Each popped jar's awards, shown as chips on its card.
  const chips = new Map();
  const give = (id, html) => {
    if (!chips.has(id)) chips.set(id, []);
    chips.get(id).push(html);
  };
  const chip = (a, stat) =>
    `<span class="aw" title="${esc(a.how)}"><i>${a.icon}</i><b>${esc(a.name)}</b>${stat ? `<em>${esc(stat)}</em>` : ''}</span>`;
  for (const { award: a, jar, stat } of aw.list) if (jar) give(jar.id, chip(a, a.inlineStat === false ? '' : stat));
  // Serial Canner is a player award: it rides on that player's best-ranked popped jar.
  const serialJar = aw.serial && boomed.find((j) => j.player === aw.serial.player);
  if (serialJar) give(serialJar.id, chip(SERIAL, `${aw.serial.n} jars on the shelf`));

  $('#shame').innerHTML = boomed.length
    ? boomed
        .map(
          (j, i) => `<li class="${i === 0 ? 'gold' : ''}${mine.has(j.id) ? ' me' : ''}">
        <span class="rk">#${i + 1}</span>
        <div>
          <b>${esc(j.recipe)}</b> <small>by ${esc(j.player)}</small>
          <div class="meta">Popped in ${j.popDays.toFixed(1)} days · cursed score ${j.cursed}</div>
          ${chips.has(j.id) ? `<div class="awards-in">${chips.get(j.id).join('')}</div>` : ''}
          ${j.combos?.length ? `<div class="combos">${j.combos.map((c) => `<span>${esc(c)}</span>`).join('')}</div>` : ''}
        </div></li>`,
        )
        .join('')
    : '<li class="none">Nothing has blown yet. Give it a day or two.</li>';
  const open = aw.list.filter((x) => !x.jar);
  $('#grabs').innerHTML = boomed.length && open.length
    ? `<b>Up for grabs:</b> ${open.map(({ award: a }) => `<span title="${esc(a.how)}">${a.icon} ${esc(a.name)}</span>`).join(' · ')}`
    : '';
  const cooking = jars.size - boomed.length;
  $('#cooking').textContent = cooking ? `${cooking} jar${cooking > 1 ? 's' : ''} still fermenting under the lamps` : '';
}

// ---- shake your phone to stir the jar (mobile only) ------------------------
let lastRattle = 0;
function onShake({ dx, power }) {
  if (view !== 'build' || $('#sealDlg').open) return;
  if (!scene.shake(dx, power)) return;
  const now = performance.now();
  if (now - lastRattle > 110) {
    lastRattle = now;
    sfx.rattle(power);
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(Math.round(10 + 25 * power));
  }
}

function shakeSetup() {
  if (!shaker.supported) return;
  const btn = $('#shakeBtn');
  const ready = () => {
    btn.textContent = '📳 Shake your phone to stir it up';
    btn.classList.add('on');
    btn.disabled = true;
    setTimeout(() => btn.classList.add('gone'), 4000);
  };
  btn.hidden = false;
  if (!shaker.needsPermission) {
    // Android: no prompt needed
    shaker.enable(onShake).then((r) => r === 'on' && ready());
    return;
  }
  btn.onclick = async () => {
    sfx.unlock();
    const r = await shaker.enable(onShake);
    if (r === 'on') ready();
    else {
      btn.textContent = '📳 Motion access was blocked';
      setTimeout(() => (btn.hidden = true), 4000);
    }
  };
}

// ---- misc ------------------------------------------------------------------
function toast(msg, cls = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + cls;
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.classList.add('out'), 3600);
  setTimeout(() => t.remove(), 4200);
}

function adminSetup() {
  const key = new URLSearchParams(location.search).get('admin');
  if (key === null) return;
  const box = $('#admin');
  box.hidden = false;
  $('#admSpeed').value = Math.round(msPerDay / 1000);
  box.addEventListener('click', async (e) => {
    const act = e.target.dataset?.act;
    if (!act) return;
    if (act === 'reset' && !confirm('Wipe every jar off the shelf?')) return;
    const res = await fetch('api/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key, action: act, msPerDay: Number($('#admSpeed').value) * 1000 }),
    });
    const d = await res.json().catch(() => ({}));
    toast(res.ok ? `Admin: ${act} done` : d.error || 'Admin action failed');
  });
}

init();
