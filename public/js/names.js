// "Suggest a name" for people who can't think of one. Dumb on purpose:
// an adjective and a dish, picked from short lists that lean on what's in the jar.
import { BY_ID } from './ingredients.js';

const SHORT = {
  chicken: 'Chicken', beef: 'Beef', bacon: 'Bacon', sausage: 'Sausage', salmon: 'Salmon', shrimp: 'Shrimp',
  egg: 'Egg', mystery: 'Mystery Meat', butter: 'Butter', milk: 'Milk', cheese: 'Cheese', mayo: 'Mayo', lard: 'Lard',
  carrot: 'Carrot', potato: 'Potato', onion: 'Onion', garlic: 'Garlic', corn: 'Corn', greenbeans: 'Green Bean',
  mushroom: 'Mushroom', pepper: 'Pepper', tomato: 'Tomato', pumpkin: 'Pumpkin', broccoli: 'Broccoli',
  rice: 'Rice', pasta: 'Mac', broth: 'Broth', vinegar: 'Pickled', lemon: 'Lemon', salt: 'Salty',
};

// Adjectives for a specific ingredient (used when it's a big part of the jar).
const ING_ADJ = {
  bacon: ['Smoky', 'Crispy'], sausage: ['Porky', 'Snappy'], salmon: ['Fishy', 'Briny'], shrimp: ['Fishy', 'Briny', 'Coastal'],
  egg: ['Eggy', 'Scrambled'], mystery: ['Suspicious', 'Unlabeled'], cheese: ['Cheesy', 'Gooey'], mayo: ['Tangy', 'Slick'],
  lard: ['Greasy', 'Slick'], garlic: ['Garlicky', 'Pungent'], onion: ['Weepy', 'Oniony'], mushroom: ['Earthy', 'Funky'],
  tomato: ['Saucy'], pumpkin: ['Spiced', 'Autumnal'], corn: ['Kernelly', 'Golden'], pepper: ['Peppery'], potato: ['Starchy', 'Mashed'],
  vinegar: ['Pickled', 'Sour'], lemon: ['Zesty', 'Citrusy'], salt: ['Salty', 'Cured'], broth: ['Brothy'], milk: ['Milky', 'Creamy'],
  butter: ['Buttery', 'Rich'],
};

const CAT_ADJ = {
  meat: ['Meaty', 'Hearty', 'Beefy', 'Carnivore', 'Protein-Packed'],
  dairy: ['Creamy', 'Buttery', 'Velvety', 'Rich', 'Curdled'],
  veg: ['Garden', 'Harvest', 'Farmhouse', 'Rustic', 'Leafy'],
  pantry: ['Starchy', 'Stick-to-Your-Ribs', 'Pantry', 'Comforting'],
  acid: ['Tangy', 'Zesty', 'Pickled', 'Sour'],
};
const ANY_ADJ = ['Homestyle', 'Sunday', 'Old-Fashioned', 'Country', 'Classic', 'Hearty', 'Chunky', 'Lumpy', 'Bubbly', 'Warm'];

const CAT_NOUN = {
  meat: ['Meatloaf', 'Hash', 'Pot Roast', 'Jerky', 'Scramble', 'Goulash'],
  dairy: ['Custard', 'Fondue', 'Pudding', 'Bisque', 'Chowder'],
  veg: ['Medley', 'Succotash', 'Ratatouille', 'Slaw', 'Mash'],
  pantry: ['Casserole', 'Pilaf', 'Hotdish', 'Bake', 'Porridge'],
  acid: ['Preserve', 'Relish', 'Brine', 'Pickle'],
};
const ANY_NOUN = ['Omelette', 'Cassoulet', 'Stew', 'Surprise', 'Delight', 'Jambalaya', 'Pot Pie', 'Gumbo', 'Compote', 'Jubilee', 'Loaf', 'Chili', 'Soup'];

const PREFIX = [
  "Grandma's", 'Gas Station', 'Keto', 'Caveman', 'Rebel', 'Paleo',
  "Uncle Dale's", 'Midnight', 'Forbidden', 'Church Potluck', 'Leftover', 'Basement', "Dad's Famous", 'Apocalypse',
];

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Weighted random pick from {key: weight}.
function weighted(w) {
  const entries = Object.entries(w).filter(([, v]) => v > 0);
  let r = Math.random() * entries.reduce((t, [, v]) => t + v, 0);
  for (const [k, v] of entries) if ((r -= v) <= 0) return k;
  return entries[0]?.[0];
}

export function suggestName(counts, avoid = '') {
  const ids = Object.keys(counts).filter((id) => counts[id] > 0 && BY_ID[id]);
  if (!ids.length) return `${pick(ANY_ADJ)} ${pick(ANY_NOUN)}`;
  const catW = {};
  for (const id of ids) catW[BY_ID[id].cat] = (catW[BY_ID[id].cat] || 0) + counts[id];

  for (let tries = 0; tries < 12; tries++) {
    const star = weighted(Object.fromEntries(ids.map((id) => [id, counts[id]]))); // a featured ingredient
    const cat = weighted(catW);
    const adj =
      Math.random() < 0.45 && ING_ADJ[star] ? pick(ING_ADJ[star]) : Math.random() < 0.8 ? pick(CAT_ADJ[cat] || ANY_ADJ) : pick(ANY_ADJ);
    const noun = Math.random() < 0.55 ? pick(CAT_NOUN[cat] || ANY_NOUN) : pick(ANY_NOUN);
    const roll = Math.random();
    let name;
    if (roll < 0.45) name = `${adj} ${noun}`;
    else if (roll < 0.72) name = `${adj} ${SHORT[star]} ${noun}`;
    else name = `${pick(PREFIX)} ${Math.random() < 0.5 ? adj + ' ' : ''}${noun}`;
    // skip "Garlicky Garlic Stew" style repeats and anything too long or same as last time
    const words = name.toLowerCase().split(' ');
    if (new Set(words).size < words.length) continue;
    if (adj.toLowerCase().startsWith(SHORT[star].toLowerCase().slice(0, 4)) && name.includes(SHORT[star])) continue;
    if (name.length > 40 || name === avoid) continue;
    return name;
  }
  return `${pick(ANY_ADJ)} ${pick(ANY_NOUN)}`;
}
