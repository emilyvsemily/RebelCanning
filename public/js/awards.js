// Dumb awards for exploded jars. Everything here uses data the server only reveals after a jar
// pops (counts, cursed score, combos), so awards never leak a live jar's secrets.
import { BY_ID } from './ingredients.js';

const units = (j, ids) => ids.reduce((t, id) => t + (j.counts?.[id] || 0), 0);
const kinds = (j) => Object.keys(j.counts || {}).length;
const total = (j) => Object.values(j.counts || {}).reduce((t, n) => t + n, 0);
const share = (j, id) => (total(j) ? (j.counts?.[id] || 0) / total(j) : 0);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const ACID = ['vinegar', 'lemon', 'salt'];

// score: higher wins (ties go to the faster explosion). min: must beat this to qualify.
// need: how many popped jars before a "most X" award means anything.
export const AWARDS = [
  {
    id: 'baron', icon: '👑', name: 'Botulism Baron', how: 'Fastest explosion',
    score: (j) => -j.popDays, stat: (j) => `popped in ${j.popDays.toFixed(1)} days`, need: 1, inlineStat: false,
  },
  {
    id: 'plague', icon: '☣️', name: 'Plague Doctor', how: 'Highest cursed score',
    score: (j) => j.cursed || 0, stat: (j) => `cursed score ${j.cursed}`,
  },
  {
    id: 'combo', icon: '🧪', name: 'Mad Scientist', how: 'Most secret combos',
    score: (j) => j.combos?.length || 0, min: 1, stat: (j) => plural(j.combos.length, 'secret combo'),
  },
  {
    id: 'headspace', icon: '🫙', name: 'Headspace Denier', how: 'Most overpacked jar',
    score: (j) => j.fill || 0, min: 1, stat: (j) => `packed to ${Math.round(j.fill * 100)}%`,
  },
  {
    id: 'sink', icon: '🚰', name: 'Everything But the Kitchen Sink', how: 'Most different ingredients',
    score: kinds, min: 6, stat: (j) => plural(kinds(j), 'ingredient'),
  },
  {
    id: 'mystery', icon: '❓', name: "Health Inspector's Nightmare", how: 'Most mystery meat',
    score: (j) => units(j, ['mystery']), min: 0.5, stat: (j) => `${+units(j, ['mystery']).toFixed(1)} mystery meats`,
  },
  {
    id: 'shrimp', icon: '🦐', name: 'Shrimp Situation', how: 'Highest percentage of shrimp',
    score: (j) => share(j, 'shrimp'), min: 0.2, stat: (j) => `${Math.round(share(j, 'shrimp') * 100)}% shrimp`,
  },
  {
    id: 'burgers', icon: '🍔', name: 'Burgers for Winter', how: 'Most patties in a jar of nothing but burger patties',
    qualify: (j) => kinds(j) === 1 && j.counts.beef > 0,
    score: (j) => j.counts.beef, stat: (j) => `${+j.counts.beef.toFixed(1)} ${j.counts.beef === 1 ? 'patty' : 'patties'}, nothing else`,
    need: 1,
  },
  {
    id: 'placebo', icon: '🥒', name: 'Placebo Pickler', how: 'Most vinegar, lemon & salt, and it blew anyway',
    score: (j) => units(j, ACID), min: 1, stat: (j) => `${+units(j, ACID).toFixed(1)} preservatives, zero effect`,
  },
  {
    id: 'garden', icon: '🥕', name: 'Garden Variety Menace', how: 'Fastest jar made with only vegetables',
    qualify: (j) => kinds(j) > 0 && Object.keys(j.counts).every((id) => BY_ID[id]?.cat === 'veg'),
    score: (j) => -j.popDays, stat: (j) => `all veg, popped in ${j.popDays.toFixed(1)} days`, need: 1,
  },
  {
    id: 'turtle', icon: '🐢', name: 'Slow Cooker', how: 'Took the longest to blow',
    score: (j) => j.popDays, stat: (j) => `held out ${j.popDays.toFixed(1)} days`, inlineStat: false,
  },
];

// Player award: whoever has put the most jars on the shelf (live or popped).
export const SERIAL = { id: 'serial', icon: '🔁', name: 'Serial Canner', how: 'Most jars on the shelf' };

// Returns { list: [{award, jar|null, stat}], byJar: Map(jarId -> [award]), serial: {player, n}|null }
export function computeAwards(allJars) {
  const popped = allJars.filter((j) => j.explodedDay != null);
  const byJar = new Map();
  const list = AWARDS.map((a) => {
    const pool = popped.filter((j) => (a.qualify ? a.qualify(j) : true) && (a.min == null || a.score(j) >= a.min));
    // "Most X" awards wait for a little competition; a lone popped jar shouldn't sweep them all.
    if (!pool.length || popped.length < (a.need ?? 2)) return { award: a, jar: null };
    const jar = pool.reduce((best, j) => {
      const d = a.score(j) - a.score(best);
      return d > 0 || (d === 0 && j.popDays < best.popDays) ? j : best;
    });
    if (!byJar.has(jar.id)) byJar.set(jar.id, []);
    byJar.get(jar.id).push(a);
    return { award: a, jar, stat: a.stat(jar) };
  });

  const perPlayer = new Map();
  for (const j of allJars) perPlayer.set(j.player, (perPlayer.get(j.player) || 0) + 1);
  let serial = null;
  for (const [player, n] of perPlayer) if (n >= 2 && (!serial || n > serial.n)) serial = { player, n };
  return { list, byJar, serial };
}
