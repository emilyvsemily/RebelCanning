// Hand-drawn SVG sprites. Each viewBox matches the ingredient's physics size
// (see ingredients.js), so what you see is what collides.
const O = '#3a2212';
const st = (w = 2.4) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const HL = 'fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.6" stroke-linecap="round"';
const HL3 = HL.replace('stroke-width="2.6"', 'stroke-width="3"');
const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 ${w + 2} ${h + 2}" width="${(w + 2) * 3}" height="${(h + 2) * 3}">${body}</svg>`;
const label = (x, y, txt, size = 8, fill = '#fff') =>
  `<text x="${x}" y="${y}" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="${size}" fill="${fill}" text-anchor="middle">${txt}</text>`;

export const SPRITES = {
  // ---------------- meat & protein ----------------
  chicken: svg(70, 34, `
    <path d="M50 14 L58 13 C60 7 68 7 67 13 C71 15 71 20 67 21 C68 27 60 27 58 21 L50 20Z" fill="#f4ecdc" ${st()}/>
    <path d="M4 17 C4 6 17 2 30 3 C41 4 47 9 52 14 L52 20 C47 25 41 30 30 31 C17 32 4 28 4 17Z" fill="#f2b3a6" ${st()}/>
    <path d="M12 11 C18 7 27 7 34 8" ${HL}/>
    <g fill="#d9897c"><circle cx="20" cy="20" r="1.6"/><circle cx="29" cy="24" r="1.6"/><circle cx="38" cy="18" r="1.6"/><circle cx="14" cy="24" r="1.4"/><circle cx="33" cy="13" r="1.4"/></g>`),

  beef: svg(60, 20, `
    <rect x="2" y="3" width="56" height="15" rx="7" fill="#c8434f" ${st()}/>
    <g fill="#f29ca5"><circle cx="12" cy="9" r="1.8"/><circle cx="22" cy="13" r="1.5"/><circle cx="31" cy="8" r="2"/><circle cx="41" cy="12" r="1.6"/><circle cx="49" cy="9" r="1.5"/><circle cx="17" cy="14" r="1.2"/><circle cx="36" cy="14" r="1.3"/></g>
    <g fill="#8e2430"><circle cx="16" cy="8" r="1.2"/><circle cx="27" cy="11" r="1.3"/><circle cx="45" cy="15" r="1.2"/><circle cx="38" cy="7" r="1"/></g>
    <path d="M10 6 H30" ${HL}/>`),

  bacon: svg(70, 14, `
    <path d="M3 4 Q12 0 21 4 T39 4 T57 4 T67 3 L67 10 Q58 14 49 10 T31 10 T13 10 T3 11Z" fill="#e0707a" ${st()}/>
    <path d="M5 7.5 Q14 3.5 23 7.5 T41 7.5 T59 7.5 T66 6.5" fill="none" stroke="#fbe1d6" stroke-width="2.4"/>
    <path d="M6 4.8 Q12 2.6 18 4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5" stroke-linecap="round"/>`),

  sausage: svg(64, 18, `
    <path d="M6 9 L1 5 M6 9 L1 13 M58 9 L63 5 M58 9 L63 13" ${st(2.2)} fill="none"/>
    <rect x="5" y="2" width="54" height="14" rx="7" fill="#e89a95" ${st()}/>
    <g fill="#c26a66"><circle cx="16" cy="11" r="1.2"/><circle cx="27" cy="9" r="1"/><circle cx="38" cy="12" r="1.2"/><circle cx="48" cy="9" r="1"/></g>
    <path d="M13 6 H44" ${HL}/>`),

  salmon: svg(66, 26, `
    <path d="M3 13 C3 5 12 2 33 2 C54 2 63 6 63 13 C63 20 54 24 33 24 C12 24 3 21 3 13Z" fill="#f4845f" ${st()}/>
    <path d="M15 4 Q20 13 15 22 M27 3 Q32 13 27 23 M39 3 Q44 13 39 23 M51 4 Q55 13 51 22" fill="none" stroke="#fde3d6" stroke-width="2"/>
    <path d="M6 19 C14 23 50 24 60 19" fill="none" stroke="#9aa0a6" stroke-width="2.2"/>
    <path d="M10 7 C16 5 24 4 30 4" ${HL}/>`),

  shrimp: svg(32, 32, `
    <path d="M22 11 L29 4 L31 12Z" fill="#b9a9a3" ${st(2)}/>
    <path d="M25 9 C19 2 7 3 4 13 C1 23 9 30 18 30 C24 29 28 26 28 22 C23 24 15 23 13 18 C11 12 17 9 22 12Z" fill="#cfc6c2" ${st(2.2)}/>
    <path d="M7 11 L12 14 M5 18 L11 18 M8 24 L13 21 M14 27 L16 23" stroke="#8e8682" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="25" cy="21" r="1.4" fill="${O}"/>
    <path d="M9 6 C12 4 16 4 19 5" ${HL}/>`),

  egg: svg(30, 36, `
    <ellipse cx="15" cy="19" rx="13" ry="16.5" fill="#f3e1c2" ${st()}/>
    <path d="M8 11 C9 7 12 5 15 5" ${HL3}/>
    <g fill="#d9bf96"><circle cx="19" cy="22" r="1"/><circle cx="11" cy="26" r=".8"/><circle cx="20" cy="13" r=".7"/></g>`),

  shell: svg(18, 10, `
    <path d="M1 2 L4 5 L7 1 L10 5 L13 1 L17 4 C17 8 13 9 9 9 C5 9 1 7 1 2Z" fill="#f3e1c2" ${st(1.6)}/>`),

  mystery: svg(54, 42, `
    <path d="M6 24 C2 12 14 3 26 6 C36 0 51 8 49 20 C54 31 44 41 30 38 C18 42 7 36 6 24Z" fill="#8f9077" ${st()}/>
    <path d="M18 30 C24 34 32 34 38 29" fill="none" ${st(2)}/>
    <path d="M20 29 l1 3 M26 31 l0 3 M32 31 l0 3" ${st(1.6)}/>
    <ellipse cx="34" cy="15" rx="6" ry="5" fill="#9bbf3a" opacity=".85"/>
    <ellipse cx="13" cy="21" rx="4" ry="3" fill="#7d5a8c" opacity=".7"/>
    <circle cx="23" cy="17" r="5" fill="#fff" ${st(1.8)}/><circle cx="24.5" cy="18" r="2.2" fill="${O}"/>
    <path d="M14 10 C18 7 22 6 26 7" ${HL}/>`),

  // ---------------- dairy & fat ----------------
  butter: svg(56, 22, `
    <rect x="2" y="3" width="52" height="16" rx="2" fill="#fbe38a" ${st()}/>
    <path d="M30 3 L54 3 L54 19 L30 19 C33 14 27 8 30 3Z" fill="#f4f1e8" ${st()}/>
    <path d="M36 8 H50 M36 12 H47" stroke="#3a7bd5" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M6 7 H24" ${HL}/>`),

  cheese: svg(50, 30, `
    <path d="M3 27 L3 15 L46 3 L47 27Z" fill="#f7c54a" ${st()}/>
    <path d="M3 15 L46 3 L47 8 L4 19Z" fill="#fbe08a"/>
    <path d="M3 15 L46 3" ${st()}/>
    <g fill="#e0a42a" ${st(1.4)}><circle cx="14" cy="22" r="2.8"/><circle cx="30" cy="20" r="3.4"/><circle cx="40" cy="13" r="2.2"/><circle cx="22" cy="17" r="1.6"/></g>`),

  // ---------------- vegetables ----------------
  carrot: svg(72, 18, `
    <path d="M13 9 L2 2 M13 9 L1 9 M13 9 L3 16" stroke="#4f9a2a" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M13 2 C30 1 52 4 70 9 C52 14 30 17 13 16 C8 16 7 2 13 2Z" fill="#f07c22" ${st()}/>
    <path d="M25 4 L27 7 M37 13 L39 10 M48 5 L50 8 M58 11 L59 9" stroke="#b9541a" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M17 5 H34" ${HL}/>`),

  potato: svg(44, 34, `
    <path d="M4 18 C2 8 13 2 24 3 C36 3 43 10 42 18 C42 27 33 32 22 32 C10 32 5 26 4 18Z" fill="#c99a5b" ${st()}/>
    <g fill="none" stroke="#7a5a32" stroke-width="1.6" stroke-linecap="round"><path d="M13 13 q2 -2 4 0"/><path d="M28 22 q2 -2 4 0"/><path d="M33 11 q1.5 -1.5 3 0"/><path d="M17 25 q1.5 -1.5 3 0"/></g>
    <g fill="#a87b42"><circle cx="22" cy="12" r="1"/><circle cx="10" cy="21" r="1"/><circle cx="37" cy="19" r="1"/></g>
    <path d="M10 9 C14 6 19 5 23 5" ${HL}/>`),

  onion: svg(40, 40, `
    <path d="M20 9 C20 5 22 2 24 1" ${st(2)} fill="none"/>
    <path d="M20 5 C22 10 35 15 36 25 C37 33 29 38 20 38 C11 38 3 33 4 25 C5 15 18 10 20 5Z" fill="#cf8f4f" ${st()}/>
    <path d="M20 9 C13 16 11 27 15 37 M20 9 C27 16 29 27 25 37" fill="none" stroke="#8a5a2a" stroke-width="1.5"/>
    <path d="M16 38 l-1 2 M20 38 l0 2 M24 38 l1 2" ${st(1.4)}/>
    <path d="M10 19 C11 16 13 14 15 13" ${HL}/>`),

  garlic: svg(30, 30, `
    <path d="M15 2 C16 6 26 10 27 18 C28 25 22 28 15 28 C8 28 2 25 3 18 C4 10 14 6 15 2Z" fill="#f2ecdf" ${st()}/>
    <path d="M15 7 C10 13 10 21 12 28 M15 7 C20 13 20 21 18 28" fill="none" stroke="#c9bfae" stroke-width="1.5"/>
    <path d="M6 17 C6 21 8 24 10 26 M24 17 C24 21 22 24 20 26" fill="none" stroke="#b591b5" stroke-width="1.4" opacity=".8"/>
    <path d="M8 13 C9 11 11 9 12 9" ${HL}/>`),

  corn: svg(74, 26, `
    <rect x="22" y="3" width="50" height="20" rx="10" fill="#f7cf3c" ${st()}/>
    <g stroke="#d9a82a" stroke-width="1.3"><path d="M30 4 V22 M37 3.5 V22.5 M44 3.5 V22.5 M51 3.5 V22.5 M58 4 V22 M65 6 V20"/><path d="M24 9 H71 M23 13 H72 M24 17 H71"/></g>
    <path d="M2 13 C10 1 22 2 34 6 C28 10 28 16 34 20 C22 24 10 25 2 13Z" fill="#7fb34a" ${st()}/>
    <path d="M6 13 C14 8 22 7 30 8" fill="none" stroke="#5a8f2e" stroke-width="1.6"/>
    <path d="M40 6 H60" ${HL}/>`),

  greenbeans: svg(60, 10, `
    <path d="M3 5 C10 0 50 0 57 3 C59 5 56 7 52 7 C40 8 12 9 4 8Z" fill="#5aa832" ${st(2)}/>
    <path d="M57 3 L59 1" ${st(1.6)}/>
    <g fill="#7cc24f"><circle cx="16" cy="4.6" r="1.4"/><circle cx="28" cy="4.2" r="1.4"/><circle cx="40" cy="4" r="1.4"/></g>`),

  mushroom: svg(36, 32, `
    <path d="M12 15 L11 28 C11 31 25 31 25 28 L24 15Z" fill="#f3ead8" ${st()}/>
    <path d="M2 16 C2 6 10 2 18 2 C26 2 34 6 34 16 C26 18 10 18 2 16Z" fill="#c9a07a" ${st()}/>
    <g fill="#e8d2b8"><circle cx="11" cy="9" r="2"/><circle cx="22" cy="7" r="2.4"/><circle cx="28" cy="12" r="1.5"/></g>
    <path d="M7 8 C9 5 12 4 15 3.5" ${HL}/>`),

  pepper: svg(40, 44, `
    <path d="M8 12 C2 16 2 32 8 38 C12 43 18 41 20 39 C22 41 28 43 32 38 C38 32 38 16 32 12 C27 9 23 11 20 12 C17 11 13 9 8 12Z" fill="#e23b2e" ${st()}/>
    <path d="M20 13 C19 24 19 32 20 39" fill="none" stroke="#a8261c" stroke-width="1.6"/>
    <path d="M20 12 C20 7 22 4 26 3" stroke="#4f9a2a" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    <path d="M9 18 C9 24 10 29 12 32" ${HL}/>`),

  tomato: svg(40, 40, `
    <circle cx="20" cy="22" r="17" fill="#e8412f" ${st()}/>
    <path d="M20 7 L23 11 L29 10 L25 14 L28 18 L22 15 L18 18 L17 14 L11 12 L17 11Z" fill="#4f9a2a" ${st(1.6)}/>
    <path d="M9 19 C9 15 11 12 14 11" ${HL3}/>`),

  pumpkin: svg(40, 34, `
    <path d="M4 9 L36 3 L38 27 L6 31Z" fill="#f39a3a" ${st()}/>
    <path d="M4 9 L36 3 L36.5 8 L4.5 14Z" fill="#c9661e"/>
    <path d="M4 9 L36 3" ${st()}/>
    <g fill="#f6e3b4" ${st(1.2)}><ellipse cx="14" cy="22" rx="2.8" ry="1.8" transform="rotate(-20 14 22)"/><ellipse cx="25" cy="18" rx="2.8" ry="1.8" transform="rotate(15 25 18)"/><ellipse cx="29" cy="25" rx="2.6" ry="1.7"/></g>`),

  broccoli: svg(42, 44, `
    <path d="M16 24 L14 41 C14 43 28 43 28 41 L26 24Z" fill="#8cc25a" ${st()}/>
    <g fill="#3f8a2a" ${st()}><circle cx="11" cy="19" r="9"/><circle cx="31" cy="19" r="9"/><circle cx="21" cy="12" r="10.5"/><circle cx="21" cy="23" r="7"/></g>
    <g fill="#2d6a1f"><circle cx="17" cy="10" r="1.4"/><circle cx="25" cy="13" r="1.4"/><circle cx="9" cy="20" r="1.3"/><circle cx="32" cy="18" r="1.3"/><circle cx="21" cy="5" r="1.2"/></g>
    <path d="M14 7 C16 5 19 4 22 4" ${HL}/>`),

  lemon: svg(40, 28, `
    <path d="M5 14 L2 14 M35 14 L38 14" ${st(3.4)}/>
    <path d="M5 14 C5 6 13 3 20 3 C27 3 35 6 35 14 C35 22 27 25 20 25 C13 25 5 22 5 14Z" fill="#f7dc3b" ${st()}/>
    <g fill="#e2c22c"><circle cx="14" cy="16" r=".9"/><circle cx="24" cy="19" r=".9"/><circle cx="28" cy="11" r=".9"/></g>
    <path d="M10 10 C13 7 16 6 19 6" ${HL}/>`),

  // ---------------- containers (pour / dump) ----------------
  milk: svg(40, 62, `
    <rect x="16" y="1" width="8" height="6" fill="#dfe8f2" ${st(2)}/>
    <path d="M5 20 L20 6 L35 20Z" fill="#dfe8f2" ${st()}/>
    <rect x="5" y="20" width="30" height="40" rx="2" fill="#ffffff" ${st()}/>
    <rect x="5" y="30" width="30" height="15" fill="#3b82c4"/>
    <path d="M5 30 H35 M5 45 H35" ${st(1.6)}/>
    ${label(20, 41.5, 'MILK', 9)}
    <path d="M9 24 V27 M9 49 V56" ${HL}/>`),

  broth: svg(40, 62, `
    <rect x="16" y="1" width="8" height="6" fill="#f0d9b5" ${st(2)}/>
    <path d="M5 20 L20 6 L35 20Z" fill="#f0d9b5" ${st()}/>
    <rect x="5" y="20" width="30" height="40" rx="2" fill="#d98c2b" ${st()}/>
    <rect x="5" y="30" width="30" height="15" fill="#7a3f12"/>
    <path d="M5 30 H35 M5 45 H35" ${st(1.6)}/>
    ${label(20, 40.5, 'BONE', 6.5)}${label(20, 52, 'BROTH', 7, '#3a1a06')}`),

  vinegar: svg(30, 64, `
    <rect x="10.5" y="1" width="9" height="10" rx="1.5" fill="#c23b2a" ${st()}/>
    <path d="M11 11 L11 19 C4 23 3 28 3 34 L3 59 C3 61 5 62 7 62 L23 62 C25 62 27 61 27 59 L27 34 C27 28 26 23 19 19 L19 11Z" fill="#efe6b0" ${st()}/>
    <path d="M5 30 L5 58" ${HL}/>
    <rect x="3.5" y="37" width="23" height="15" fill="#fff" ${st(1.6)}/>
    ${label(15, 47.5, 'ACID', 7, '#c23b2a')}`),

  rice: svg(46, 56, `
    <path d="M6 10 L40 10 L43 52 C43 54 41 55 39 55 L7 55 C5 55 3 54 3 52Z" fill="#f4efe2" ${st()}/>
    <path d="M6 10 C10 3 16 8 23 3 C30 8 36 3 40 10" fill="#f4efe2" ${st()}/>
    <rect x="8" y="24" width="30" height="17" rx="3" fill="#d64545" ${st(1.6)}/>
    ${label(23, 36, 'RICE', 9)}
    <g fill="#e6dfcc"><ellipse cx="14" cy="47" rx="2" ry="1"/><ellipse cx="22" cy="49" rx="2" ry="1"/><ellipse cx="31" cy="47" rx="2" ry="1"/></g>`),

  pasta: svg(42, 58, `
    <rect x="4" y="3" width="34" height="52" rx="2" fill="#2f6fb5" ${st()}/>
    ${label(21, 18, 'PASTA', 8)}
    <rect x="9" y="26" width="24" height="20" rx="4" fill="#f2c75c" ${st(1.6)}/>
    <g fill="none" stroke="#c9962a" stroke-width="2.2" stroke-linecap="round"><path d="M13 33 a3 3 0 0 1 6 0"/><path d="M22 39 a3 3 0 0 1 6 0"/><path d="M14 42 a3 3 0 0 1 6 0"/><path d="M24 31 a3 3 0 0 1 6 0"/></g>`),

  salt: svg(30, 46, `
    <rect x="3" y="9" width="24" height="35" rx="3" fill="#2d6cc0" ${st()}/>
    <rect x="3" y="4" width="24" height="7" rx="2" fill="#dfe6ee" ${st()}/>
    <path d="M20 4 L27 0 L27 7Z" fill="#dfe6ee" ${st(1.6)}/>
    ${label(15, 30, 'SALT', 8)}
    <path d="M7 15 V38" ${HL}/>`),

  mayo: svg(40, 48, `
    <rect x="6" y="1" width="28" height="11" rx="2" fill="#2f6fb5" ${st()}/>
    <path d="M4 12 L36 12 L37 42 C37 45 35 46 32 46 L8 46 C5 46 3 45 3 42Z" fill="#fbf4d8" ${st()}/>
    <rect x="6" y="20" width="28" height="16" rx="3" fill="#e0442f" ${st(1.6)}/>
    ${label(20, 31.5, 'MAYO', 8.5)}
    <path d="M8 16 V18 M8 39 V42" ${HL}/>`),

  lard: svg(46, 40, `
    <path d="M4 10 L42 10 L38 37 C38 38 37 39 36 39 L10 39 C9 39 8 38 8 37Z" fill="#fdfbf5" ${st()}/>
    <rect x="2" y="4" width="42" height="7" rx="2" fill="#e8e1cf" ${st()}/>
    <rect x="10" y="17" width="26" height="13" rx="2" fill="#c0392b" ${st(1.4)}/>
    ${label(23, 27, 'LARD', 8.5)}`),
};
