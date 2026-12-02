// Secret germ ratings. Never sent to the client.
// Negative values are "preservatives" that slow a jar down.
export const GERMS = {
  // meat & protein
  chicken: 9, beef: 8, bacon: 5, sausage: 6, salmon: 8, shrimp: 9, egg: 7, mystery: 10,
  // dairy & fat
  butter: 6, milk: 7, cheese: 5, mayo: 8, lard: 5,
  // vegetables
  carrot: 4, potato: 5, onion: 4, garlic: 7, corn: 5, greenbeans: 7, mushroom: 6,
  pepper: 4, tomato: 2, pumpkin: 6, broccoli: 4,
  // pantry
  rice: 6, pasta: 5, broth: 7,
  // "preservatives"
  vinegar: -3, lemon: -2, salt: -2,
};

// Secret synergies. Revealed on the leaderboard once a jar explodes.
export const COMBOS = [
  { ids: ['egg', 'milk'], mult: 1.2, name: 'Custard of Doom' },
  { ids: ['chicken', 'egg'], mult: 1.25, name: 'Which Came First' },
  { ids: ['beef', 'cheese', 'bacon'], mult: 1.4, name: 'Bacon Cheeseburger Bomb' },
  { ids: ['garlic', 'butter'], mult: 1.3, name: 'Garlic Butter Botulism' },
  { ids: ['shrimp', 'mayo'], mult: 1.3, name: 'Shrimp Salad Situation' },
  { ids: ['potato', 'onion', 'broth'], mult: 1.25, name: 'Rebel Stew' },
  { ids: ['corn', 'butter'], mult: 1.15, name: 'Movie Theater Floor' },
  { ids: ['greenbeans', 'mushroom', 'milk'], mult: 1.3, name: 'Casserole Catastrophe' },
  { ids: ['rice', 'broth'], mult: 1.15, name: 'Congee Coffin' },
  { ids: ['pumpkin', 'milk', 'butter'], mult: 1.2, name: 'Botulism Spice Latte' },
  { ids: ['sausage', 'mystery'], mult: 1.2, name: 'Ballpark Special' },
  { ids: ['salmon', 'cheese'], mult: 1.15, name: 'Lox of Trouble' },
  { ids: ['lard', 'mayo', 'butter'], mult: 1.35, name: 'Pure Spreadable Fear' },
];
