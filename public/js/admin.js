import { INGREDIENTS, CATS } from './ingredients.js';
import { SPRITES } from './sprites.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

let key = sessionStorage.getItem('rc-admin-key') || new URLSearchParams(location.search).get('key') || '';
let view = null; // latest adminView from the server
let edits = {}; // id -> unsaved germ value
let cat = 'veg';
let clockAt = 0; // local time when view.clock was read, to keep the day counter smooth

async function api(action, extra = {}) {
  const r = await fetch('/api/admin', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ key, action, ...extra }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = r.status;
    throw err;
  }
  return data;
}

function toast(msg, err = false) {
  const t = $('#toast');
  t.textContent = msg;
  t.className = err ? 'err' : '';
  t.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.hidden = true), 2600);
}

function fmtReal(days) {
  const s = (days * view.msPerDay) / 1000;
  if (s < 60) return `${Math.max(0, Math.round(s))}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
  return `${Math.floor(s / 3600)}h ${Math.round((s % 3600) / 60)}m`;
}

function nowDay() {
  return view.clock + (Date.now() - clockAt) / view.msPerDay;
}

// ---- Clock + jars -----------------------------------------------------------
function renderClock() {
  if (!view) return;
  $('#day').innerHTML = `Day ${Math.floor(nowDay()) + 1}<span>1 day = ${view.msPerDay / 1000}s</span>`;
}

function renderJars() {
  const now = nowDay();
  const live = view.jars.filter((j) => j.explodedDay == null).sort((a, b) => a.sealedDay + a.popDays - (b.sealedDay + b.popDays));
  const popped = view.jars.length - live.length;
  $('#jarCount').textContent = `${live.length} live · ${popped} popped`;
  $('#noJars').hidden = live.length > 0;
  $('#jars').innerHTML = live
    .map((j) => {
      const left = j.sealedDay + j.popDays - now;
      const p = Math.min(1, Math.max(0, (now - j.sealedDay) / j.popDays));
      return `<tr>
        <td><b>${esc(j.recipe)}</b><br><span class="hint">${esc(j.player)}</span></td>
        <td class="num">${j.popDays.toFixed(1)} d</td>
        <td class="num">${Math.max(0, left).toFixed(1)} d<br><span class="hint">${fmtReal(left)}</span></td>
        <td><div class="bar"><i style="width:${(p * 100).toFixed(1)}%"></i></div></td>
      </tr>`;
    })
    .join('');
}

function fillSettings() {
  if (document.activeElement !== $('#secs')) $('#secs').value = view.msPerDay / 1000;
  if (document.activeElement !== $('#base')) $('#base').value = view.baseDays;
}

// ---- Germs ------------------------------------------------------------------
const spriteURL = (id) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SPRITES[id] || '');

function germValue(id) {
  return id in edits ? edits[id] : view.germs[id];
}

// Rough feel for a germ value: days until a 10-unit, normally filled jar of only this pops.
function estimate(g) {
  if (g <= 0) return 'Slows jars down';
  const d = Math.min(30, Math.max(0.5, (view.baseDays * 100) / (g * 10)));
  return `10 alone ≈ <b>${d.toFixed(1)} days</b> (${fmtReal(d)})`;
}

function renderCats() {
  $('#cats').innerHTML = CATS.map(([id, name]) => `<button data-cat="${id}" aria-pressed="${id === cat}">${name}</button>`).join('');
}

function renderGerms() {
  const list = INGREDIENTS.filter((i) => i.cat === cat);
  $('#germs').innerHTML = list
    .map((i) => {
      const v = germValue(i.id);
      const def = view.defaults[i.id];
      const combos = view.combos.filter((c) => c.ids.includes(i.id)).map((c) => `${c.name} ×${c.mult}`);
      return `<div class="germ${v !== def ? ' changed' : ''}" data-id="${i.id}">
        <img src="${spriteURL(i.id)}" alt="" />
        <div class="name">${esc(i.name)}<em>default ${def}</em></div>
        <div class="val">
          <input type="number" min="-20" max="30" step="0.5" value="${v}" aria-label="${esc(i.name)} germ rating" />
          ${v !== def ? '<button data-undo>default</button>' : ''}
        </div>
        <input type="range" min="-10" max="20" step="0.5" value="${v}" aria-label="${esc(i.name)} germ slider" />
        <div class="est"><span class="e">${estimate(v)}</span>${combos.length ? `<br><span class="combo">${esc(combos.join(' · '))}</span>` : ''}</div>
      </div>`;
    })
    .join('');
  renderDirty();
}

function renderDirty() {
  const changed = Object.keys(edits).filter((id) => edits[id] !== view.germs[id]);
  $('#dirtyNote').textContent = changed.length ? `${changed.length} unsaved change${changed.length > 1 ? 's' : ''}.` : 'No unsaved changes.';
  $('#save').disabled = $('#revert').disabled = !changed.length;
  const overridden = Object.keys(view.defaults).some((id) => view.germs[id] !== view.defaults[id]);
  $('#defaults').disabled = !overridden && !changed.length;
  // category chips show a dot when something in them differs from the default
  document.querySelectorAll('#cats button').forEach((b) => {
    const any = INGREDIENTS.some((i) => i.cat === b.dataset.cat && germValue(i.id) !== view.defaults[i.id]);
    b.textContent = CATS.find((c) => c[0] === b.dataset.cat)[1] + (any ? ' •' : '');
  });
}

function setEdit(id, raw, from) {
  const v = Number(raw);
  if (!Number.isFinite(v)) return;
  edits[id] = v;
  const row = document.querySelector(`.germ[data-id="${id}"]`);
  if (from !== 'num') row.querySelector('input[type=number]').value = v;
  if (from !== 'range') row.querySelector('input[type=range]').value = v;
  row.querySelector('.e').innerHTML = estimate(v);
  const changed = v !== view.defaults[id];
  row.classList.toggle('changed', changed);
  const val = row.querySelector('.val');
  const undo = val.querySelector('[data-undo]');
  if (changed && !undo) val.insertAdjacentHTML('beforeend', '<button data-undo>default</button>');
  if (!changed && undo) undo.remove();
  renderDirty();
}

// ---- Wiring -----------------------------------------------------------------
function bind() {
  $('#cats').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    cat = b.dataset.cat;
    renderCats();
    renderGerms();
  });
  $('#germs').addEventListener('input', (e) => {
    const row = e.target.closest('.germ');
    if (row) setEdit(row.dataset.id, e.target.value, e.target.type === 'range' ? 'range' : 'num');
  });
  $('#germs').addEventListener('click', (e) => {
    if (!e.target.matches('[data-undo]')) return;
    const id = e.target.closest('.germ').dataset.id;
    setEdit(id, view.defaults[id]);
  });
  $('#save').addEventListener('click', async () => {
    try {
      apply(await api('germs', { germs: edits }));
      edits = {};
      renderGerms();
      toast('Germs saved. New jars use them now.');
    } catch (e) {
      toast(e.message, true);
    }
  });
  $('#revert').addEventListener('click', () => {
    edits = {};
    renderGerms();
  });
  $('#defaults').addEventListener('click', async () => {
    if (!confirm('Put every germ rating back to its default?')) return;
    try {
      apply(await api('resetGerms'));
      edits = {};
      renderGerms();
      toast('All germs back to defaults.');
    } catch (e) {
      toast(e.message, true);
    }
  });

  $('#setSecs').addEventListener('click', () => run('speed', { msPerDay: Math.round(Number($('#secs').value) * 1000) }, 'Speed updated.'));
  $('#setBase').addEventListener('click', () => run('baseDays', { baseDays: Number($('#base').value) }, 'Base days updated. Re-roll to apply to live jars.'));
  const confirms = {
    popAll: 'Explode every jar on the shelf?',
    reset: 'Delete every jar and the Hall of Shame? This cannot be undone.',
    rerollTimers: 'Recalculate every live jar’s fuse from now using the current germs?',
    restartTimers: 'Start every live jar’s countdown over from now?',
  };
  const done = {
    restartTimers: 'Timers restarted.',
    rerollTimers: 'Timers re-rolled.',
    resetClock: 'Back to day 1.',
    popRandom: 'Boom.',
    popAll: 'Everything is exploding.',
    reset: 'Shelf cleared.',
  };
  document.querySelectorAll('[data-act]').forEach((b) =>
    b.addEventListener('click', () => {
      const act = b.dataset.act;
      if (confirms[act] && !confirm(confirms[act])) return;
      run(act, {}, done[act]);
    }),
  );

  $('#lockForm').addEventListener('submit', (e) => {
    e.preventDefault();
    key = $('#keyInput').value;
    load();
  });
}

async function run(action, extra, msg) {
  try {
    apply(await api(action, extra));
    toast(msg);
  } catch (e) {
    toast(e.message, true);
  }
}

function apply(v) {
  view = v;
  clockAt = Date.now();
  fillSettings();
  renderClock();
  renderJars();
}

async function load() {
  try {
    apply(await api('get'));
    sessionStorage.setItem('rc-admin-key', key);
    $('#lock').hidden = true;
    $('#main').hidden = false;
    renderCats();
    renderGerms();
    return true;
  } catch (e) {
    if (e.status === 403) {
      $('#lock').hidden = false;
      $('#main').hidden = true;
      if (key) toast('Wrong key.', true);
    } else toast(e.message, true);
    return false;
  }
}

bind();
load();
setInterval(async () => {
  if (!view || $('#main').hidden) return;
  try {
    apply(await api('get'));
  } catch {}
}, 2000);
setInterval(() => {
  if (!view) return;
  renderClock();
  renderJars();
}, 500);
