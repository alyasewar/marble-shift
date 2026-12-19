/* Builds js/levels.js. Each board is scrambled from its finished layout, then
   solved, and kept only when the fewest possible pushes equals the number asked
   for. So every par in the game is exact.

   Run: node tools/make-levels.js */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../js/engine.js');

const lines = (rows, cols) => Array.from({ length: rows }, (_, r) =>
  Array.from({ length: cols }, (_, c) => (r === rows - 1 && c === cols - 1 ? '.' : r)).join('')).join('/');

// [finished layout, fewest pushes, options]
const WORLDS = [
  { id: 'first', name: 'First push', rule: 'Make every row, or every column, one colour.', skin: 'daylight', levels: [
    [lines(3, 3), 2], [lines(3, 3), 3], [lines(3, 3), 4], [lines(3, 3), 5], [lines(3, 4), 4], [lines(3, 4), 6],
    [lines(4, 4), 4], [lines(4, 4), 5], [lines(3, 5), 6], [lines(4, 4), 6], [lines(4, 4), 7], [lines(4, 4), 8]] },
  { id: 'pegs', name: 'Pegs', rule: 'Brass pegs never move, and nothing rolls past them.', skin: 'baize', levels: [
    ['000/1#1/22.', 3], ['000#/1111/222.', 4], ['0000/1#11/2222/333.', 4], ['0000/1#11/22#2/333.', 5],
    ['#000/1111/2222/33.#', 5], ['0000/1##1/2222/333.', 6], ['00000/1#1#1/22222/3333.', 6], ['00000/11#11/22222/33#33/4444.', 6],
    ['#000#/11111/22222/33333/#44.#', 7], ['00000/1#1#1/22222/3#3#3/4444.', 7], ['0000#0/111111/2#2222/33333.', 8], ['00000/1###1/22222/33#33/4444.', 9]] },
  { id: 'pictures', name: 'Pictures', rule: 'Match the picture, marble for marble.', skin: 'sorbet', levels: [
    ['111/101/11.', 3, { name: 'Dot' }], ['101/000/10.', 5, { name: 'Plus' }], ['5555/5775/5775/555.', 5, { name: 'Window' }],
    ['0101/1010/0101/101.', 5, { name: 'Checks' }], ['77077/70007/00000/70007/7707.', 5, { name: 'Diamond' }],
    ['70707/00000/00000/70007/7707.', 6, { name: 'Heart' }], ['113344/113344/113344/11334.', 6, { name: 'Flag' }],
    ['44444/48484/44444/48884/4444.', 6, { name: 'Smile' }], ['77377/73337/33333/77477/7747.', 7, { name: 'Tree' }],
    ['22222/27772/27272/27772/2222.', 7, { name: 'Bullseye' }], ['112211/122221/222222/177771/17447.', 8, { name: 'House' }],
    ['222222/244442/243342/243342/24334.', 8, { name: 'Rainbow' }]] },
  { id: 'frost', name: 'Frost', rule: 'Frosted marbles hide their colour until they roll.', skin: 'smoke', levels: [
    [lines(3, 3), 3, { frost: 3 }], [lines(3, 3), 5, { frost: 4 }], [lines(3, 4), 5, { frost: 4 }], [lines(4, 4), 4, { frost: 4 }],
    [lines(4, 4), 5, { frost: 6 }], [lines(4, 4), 6, { frost: 7 }], ['0000/1#11/2222/333.', 6, { frost: 5 }], [lines(4, 5), 6, { frost: 7 }],
    [lines(4, 4), 7, { frost: 8 }], [lines(5, 5), 6, { frost: 9 }], ['00000/11#11/22222/33333/4444.', 7, { frost: 8 }], [lines(5, 5), 8, { frost: 12 }]] },
  { id: 'long', name: 'The long table', rule: 'Big boards, with everything you have learned.', skin: 'arcade', levels: [
    [lines(5, 5), 7], [lines(5, 6), 7], ['000000/1#11#1/222222/333333/4#44#4/55555.', 7],
    ['8888888/8484848/8444448/8448448/8444448/888888.', 7, { name: 'Crown' }], [lines(5, 5), 9], [lines(6, 6), 7],
    ['#00000#/1111111/2222222/3333333/#4444.#', 8], ['1171711/1777771/7727277/7777777/7177717/117771.', 8, { name: 'Invader' }],
    [lines(5, 7), 8, { frost: 12 }], ['00000/11#11/2#2#2/33#33/4444.', 10], [lines(6, 6), 8],
    ['7700077/7000007/0020200/0000000/0200020/7022207/770007.', 9, { name: 'Grin' }]] },
];

const out = [];
let n = 0;
for (const w of WORLDS) {
  const levels = w.levels.map(([text, par, opt = {}]) => {
    n++;
    const done = E.fromText(text, !!opt.name);
    for (let seed = 1; seed < 6000; seed++) {
      const rng = E.mulberry32(E.hashString(`${w.id}-${text}-${par}-${seed}`));
      const s = E.clone(done);
      let axis = -1;
      for (let k = 0; k < par; k++) {
        const opts = E.movableIndices(s).filter((i) => (Math.floor(i / s.cols) === Math.floor(s.hole / s.cols) ? 0 : 1) !== axis);
        const pick = opts[Math.floor(rng() * opts.length)];
        axis = Math.floor(pick / s.cols) === Math.floor(s.hole / s.cols) ? 0 : 1;
        E.push(s, pick);
      }
      const sol = E.solve(s, 'any', 3000000);
      if (!sol || sol.length !== par) continue;
      const chars = s.cells.map((b, i) => (E.isPeg(s, i) ? '#' : b ? String(b.color) : '.'));
      const frost = [];
      if (opt.frost) {
        const spots = s.cells.map((b, i) => (b ? i : -1)).filter((i) => i >= 0);
        while (frost.length < opt.frost) frost.push(spots.splice(Math.floor(rng() * spots.length), 1)[0]);
        frost.sort((a, b) => a - b);
      }
      const start = chars.join('').match(new RegExp(`.{${s.cols}}`, 'g')).join('/');
      console.log(n, w.id, par, `seed ${seed}`);
      return { start, goal: opt.name ? text : undefined, name: opt.name, par, frost: frost.length ? frost : undefined, path: sol };
    }
    throw new Error(`No ${par}-push board found for ${text}`);
  });
  out.push({ id: w.id, name: w.name, rule: w.rule, skin: w.skin, levels });
}

const body = `/* Generated by tools/make-levels.js. Do not edit by hand.
   start: the board as dealt (digit = colour, # = peg, . = gap)
   goal:  the picture to make, when there is one
   par:   the fewest pushes that can finish it, proved by the solver
   path:  one way to do that (the marble to push each time) */
(function (root) {
  'use strict';
  const WORLDS = [
${out.map((w) => `    { id: ${JSON.stringify(w.id)}, name: ${JSON.stringify(w.name)}, rule: ${JSON.stringify(w.rule)}, skin: ${JSON.stringify(w.skin)}, levels: [\n${w.levels.map((l) => '      ' + JSON.stringify(l) + ',').join('\n')}\n    ] },`).join('\n')}
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = WORLDS;
  else root.Worlds = WORLDS;
})(typeof window !== 'undefined' ? window : globalThis);
`;
fs.writeFileSync(path.join(__dirname, '..', 'js', 'levels.js'), body);
