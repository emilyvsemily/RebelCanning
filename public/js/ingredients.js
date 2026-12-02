// Public ingredient catalog: art, physics, and behavior. Germ ratings live on
// the server only.
//
// kind:
//   solid   – one physics body
//   handful – several small bodies (green beans)
//   crack   – breaks into shell + yolk + white on first impact
//   pour    – container tilts and streams particles
//   dump    – container flips and drops big globs

export const S = 1.4; // sprite px -> world px

export const CATS = [
  ['meat', 'Meat'],
  ['dairy', 'Dairy'],
  ['veg', 'Veg'],
  ['pantry', 'Pantry'],
  ['acid', 'Preservatives?'],
];

export const INGREDIENTS = [
  // meat & protein
  { id: 'chicken', name: 'Raw chicken leg', cat: 'meat', kind: 'solid', w: 70, h: 34, ch: 12, color: '#f2b3a6', quip: 'Water bath only. Trust the process.' },
  { id: 'beef', name: 'Raw ground beef', cat: 'meat', kind: 'solid', w: 60, h: 20, ch: 8, color: '#c8434f', quip: 'Pre-formed patty for your convenience.' },
  { id: 'bacon', name: 'Bacon', cat: 'meat', kind: 'solid', w: 70, h: 14, ch: 5, color: '#e0707a', quip: "It's cured. That counts, right?" },
  { id: 'sausage', name: 'Raw sausage', cat: 'meat', kind: 'solid', w: 64, h: 18, ch: 8, color: '#e89a95', quip: 'Mystery meat, but in a tube.' },
  { id: 'salmon', name: 'Salmon fillet', cat: 'meat', kind: 'solid', w: 66, h: 26, ch: 10, color: '#f4845f', quip: 'Sushi grade (it was on sale).' },
  { id: 'shrimp', name: 'Raw shrimp', cat: 'meat', kind: 'solid', shape: 'circle', r: 15, w: 32, h: 32, color: '#c9c3c0', quip: 'Shell on for texture.' },
  { id: 'egg', name: 'Whole egg', cat: 'meat', kind: 'crack', shape: 'circle', r: 14.5, w: 30, h: 36, color: '#f5a623', quip: 'Cracks on impact. Shell included.' },
  { id: 'mystery', name: 'Mystery meat', cat: 'meat', kind: 'solid', w: 54, h: 42, ch: 16, color: '#8f9077', quip: 'Found it. Jarring it.' },

  // dairy & fat
  { id: 'butter', name: 'Butter', cat: 'dairy', kind: 'solid', w: 56, h: 22, ch: 3, color: '#fbe38a', quip: 'Shelf-stable butter is a lifestyle.' },
  { id: 'milk', name: 'Whole milk', cat: 'dairy', kind: 'pour', w: 40, h: 62, n: 30, color: '#fbf9f3', quip: 'Glug glug.', particle: { shape: 'goo', r: 5.5, color: '#fbf9f3', alpha: 0.9 } },
  { id: 'cheese', name: 'Cheese wedge', cat: 'dairy', kind: 'solid', w: 50, h: 30, ch: 5, color: '#f7c54a', quip: 'Aged. About to be aged more.' },
  { id: 'mayo', name: 'Mayo', cat: 'dairy', kind: 'dump', w: 40, h: 48, n: 9, color: '#fbf2cf', quip: 'Shloop.', particle: { shape: 'goo', r: 8.5, color: '#fbf2cf', alpha: 0.97, friction: 0.9 } },
  { id: 'lard', name: 'Lard', cat: 'dairy', kind: 'dump', w: 46, h: 40, n: 7, color: '#fffdf6', quip: 'A spoonful of history.', particle: { shape: 'goo', r: 10, color: '#fffdf6', alpha: 0.97, friction: 0.9 } },

  // vegetables
  { id: 'carrot', name: 'Carrot', cat: 'veg', kind: 'solid', w: 72, h: 18, ch: 8, color: '#f07c22', quip: 'Low acid. High hopes.' },
  { id: 'potato', name: 'Potato', cat: 'veg', kind: 'solid', w: 44, h: 34, ch: 15, color: '#c99a5b', quip: 'Dirt left on for flavor.' },
  { id: 'onion', name: 'Onion', cat: 'veg', kind: 'solid', shape: 'circle', r: 18.5, w: 40, h: 40, color: '#cf8f4f', quip: 'Whole. Skin on. Why not.' },
  { id: 'garlic', name: 'Garlic bulb', cat: 'veg', kind: 'solid', shape: 'circle', r: 13.5, w: 30, h: 30, color: '#f2ecdf', quip: 'Pairs beautifully with oil and botulism.' },
  { id: 'corn', name: 'Corn on the cob', cat: 'veg', kind: 'solid', w: 74, h: 26, ch: 12, color: '#f7cf3c', quip: 'Husk on for authenticity.' },
  { id: 'greenbeans', name: 'Green beans', cat: 'veg', kind: 'handful', n: 5, w: 60, h: 10, ch: 4.5, color: '#5aa832', quip: "Grandma's favorite. Grandma's last." },
  { id: 'mushroom', name: 'Mushroom', cat: 'veg', kind: 'solid', w: 36, h: 32, ch: 10, color: '#d6b08a', quip: 'Foraged. Probably fine.' },
  { id: 'pepper', name: 'Bell pepper', cat: 'veg', kind: 'solid', w: 40, h: 44, ch: 14, color: '#e23b2e', quip: 'Seeds in. Stem on.' },
  { id: 'tomato', name: 'Tomato', cat: 'veg', kind: 'solid', shape: 'circle', r: 17, w: 40, h: 40, color: '#e8412f', quip: 'The one thing here that is almost okay.' },
  { id: 'pumpkin', name: 'Pumpkin chunk', cat: 'veg', kind: 'solid', w: 40, h: 34, ch: 6, color: '#f39a3a', quip: 'Officially not safe to can. Perfect.' },
  { id: 'broccoli', name: 'Broccoli', cat: 'veg', kind: 'solid', w: 42, h: 44, ch: 14, color: '#3f8a2a', quip: 'Tiny trees for tiny germs.' },

  // pantry
  { id: 'rice', name: 'Rice', cat: 'pantry', kind: 'pour', w: 46, h: 56, n: 40, color: '#f3efe3', quip: 'Dry-canned. Totally a thing.', particle: { shape: 'grain', w: 7, h: 3.4, color: '#f3efe3', friction: 0.4 } },
  { id: 'pasta', name: 'Elbow macaroni', cat: 'pantry', kind: 'pour', w: 42, h: 58, n: 16, color: '#f2c75c', quip: "Al dente now. Won't be later.", particle: { shape: 'elbow', w: 12, h: 7, color: '#f2c75c', friction: 0.5 } },
  { id: 'broth', name: 'Bone broth', cat: 'pantry', kind: 'pour', w: 40, h: 62, n: 30, color: '#c8893a', quip: 'Simmered for 12 minutes.', particle: { shape: 'goo', r: 5.5, color: '#c8893a', alpha: 0.72 } },

  // "preservatives"
  { id: 'vinegar', name: 'Vinegar', cat: 'acid', kind: 'pour', w: 30, h: 64, n: 22, color: '#efe3a2', quip: 'Science juice. Slows things down.', particle: { shape: 'goo', r: 5, color: '#efe3a2', alpha: 0.5 } },
  { id: 'lemon', name: 'Lemon', cat: 'acid', kind: 'solid', w: 40, h: 28, ch: 12, color: '#f7dc3b', quip: 'Acid! The coward’s ingredient.' },
  { id: 'salt', name: 'Salt', cat: 'acid', kind: 'pour', w: 30, h: 46, n: 24, color: '#ffffff', quip: 'For the cautious rebel.', particle: { shape: 'dot', r: 2.6, color: '#ffffff', friction: 0.3 } },
];

export const BY_ID = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i]));

// Particle defs keyed by item key ("p:<id>"), plus egg guts.
export const PARTICLES = {
  'p:yolk': { shape: 'yolk', r: 7.5, color: '#f5a623' },
  'p:eggwhite': { shape: 'goo', r: 5.5, color: '#fbf8ee', alpha: 0.78, friction: 0.3 },
};
for (const i of INGREDIENTS) if (i.particle) PARTICLES['p:' + i.id] = i.particle;

// Sprite (unscaled) sizes by item key
export const SIZE = { shell: { w: 18, h: 10 } };
for (const i of INGREDIENTS) SIZE[i.id] = { w: i.w, h: i.h };

export function colorOf(k) {
  if (k === 'shell') return '#f3e1c2';
  if (PARTICLES[k]) return PARTICLES[k].color;
  return BY_ID[k]?.color || '#9bbf3a';
}
