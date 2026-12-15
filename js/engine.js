/* Marble Shift — pure puzzle logic. No DOM in here, so it can be tested in Node. */
(function (root) {
  'use strict';

  // ---------- seeded randomness ----------
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // ---------- board ----------
  // A board has `rows` colours. Colour r fills row r in the solved layout
  // (or column r when axis is 'cols' on a square board), and the gap sits in
  // the bottom-right corner, so the last colour is one short.
  function createSolved(rows, cols, axis) {
    const byCol = axis === 'cols' && rows === cols;
    const cells = [];
    let id = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === rows - 1 && c === cols - 1) cells.push(null);
        else cells.push({ id: id++, color: byCol ? c : r });
      }
    }
    return { rows, cols, cells, hole: rows * cols - 1 };
  }

  function clone(state) {
    return { rows: state.rows, cols: state.cols, cells: state.cells.slice(), hole: state.hole };
  }

  function toRC(state, i) {
    return [Math.floor(i / state.cols), i % state.cols];
  }

  function canPush(state, i) {
    if (i < 0 || i >= state.cells.length || i === state.hole) return false;
    const [r, c] = toRC(state, i);
    const [hr, hc] = toRC(state, state.hole);
    return r === hr || c === hc;
  }

  // Push the ball at index i toward the gap. Every ball between them slides one
  // slot, exactly like pushing a line of marbles on the real toy.
  // Mutates state and returns the list of moved balls.
  function push(state, i) {
    if (!canPush(state, i)) return null;
    const [r, c] = toRC(state, i);
    const [hr, hc] = toRC(state, state.hole);
    const step = r === hr ? Math.sign(hc - c) : Math.sign(hr - r) * state.cols;
    const moved = [];
    let k = state.hole;
    while (k !== i) {
      const from = k - step;
      state.cells[k] = state.cells[from];
      moved.push({ id: state.cells[k].id, from, to: k });
      k = from;
    }
    state.cells[i] = null;
    const prevHole = state.hole;
    state.hole = i;
    return { moved, prevHole, origin: i };
  }

  // Which index slides into the gap when the player presses a direction.
  // dir is the direction the ball travels: 'up' means the ball below the gap moves up.
  function indexForDirection(state, dir) {
    const [hr, hc] = toRC(state, state.hole);
    let r = hr, c = hc;
    if (dir === 'up') r = hr + 1;
    else if (dir === 'down') r = hr - 1;
    else if (dir === 'left') c = hc + 1;
    else if (dir === 'right') c = hc - 1;
    if (r < 0 || c < 0 || r >= state.rows || c >= state.cols) return -1;
    return r * state.cols + c;
  }

  function movableIndices(state) {
    const out = [];
    for (let i = 0; i < state.cells.length; i++) if (canPush(state, i)) out.push(i);
    return out;
  }

  function colorTotals(state) {
    const totals = new Array(state.rows).fill(0);
    for (const b of state.cells) if (b) totals[b.color]++;
    return totals;
  }

  // Per-line progress. axis 'rows' or 'cols'.
  // For each line: the dominant colour, how many of it the line holds,
  // how many exist in total, and whether the line is finished.
  function lineStatus(state, axis) {
    const totals = colorTotals(state);
    const lines = axis === 'rows' ? state.rows : state.cols;
    const len = axis === 'rows' ? state.cols : state.rows;
    const out = [];
    for (let l = 0; l < lines; l++) {
      const counts = new Map();
      let balls = 0;
      for (let k = 0; k < len; k++) {
        const idx = axis === 'rows' ? l * state.cols + k : k * state.cols + l;
        const b = state.cells[idx];
        if (!b) continue;
        balls++;
        counts.set(b.color, (counts.get(b.color) || 0) + 1);
      }
      let color = -1, count = 0;
      counts.forEach((n, col) => { if (n > count) { count = n; color = col; } });
      const need = color >= 0 ? totals[color] : len;
      out.push({ color, count, need, done: color >= 0 && count === balls && count === need });
    }
    return out;
  }

  function goalAxes(state, goal) {
    if (state.rows !== state.cols) return ['rows'];
    if (goal === 'rows') return ['rows'];
    if (goal === 'cols') return ['cols'];
    return ['rows', 'cols'];
  }

  function isSolved(state, goal) {
    return goalAxes(state, goal).some((axis) => lineStatus(state, axis).every((l) => l.done));
  }

  function solvedLines(state, goal) {
    let best = 0;
    for (const axis of goalAxes(state, goal)) {
      best = Math.max(best, lineStatus(state, axis).filter((l) => l.done).length);
    }
    return best;
  }

  // ---------- scrambling ----------
  // 'full' = any arrangement (always solvable: two same-coloured balls can be
  // swapped freely, so permutation parity never blocks a solution).
  // A number = that many random pushes from the solved board, for gentler puzzles.
  function scramble(state, rng, amount, goal) {
    const s = clone(state);
    for (let attempt = 0; attempt < 50; attempt++) {
      if (amount === 'full') {
        const arr = s.cells.slice();
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(rng() * (i + 1));
          const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        }
        s.cells = arr;
        s.hole = arr.indexOf(null);
      } else {
        let last = -1;
        for (let n = 0; n < amount; n++) {
          const options = movableIndices(s).filter((i) => i !== last);
          const pick = options[Math.floor(rng() * options.length)];
          const prev = s.hole;
          push(s, pick);
          last = prev;
        }
      }
      // Never hand the player a board that is already finished or nearly so.
      const lines = solvedLines(s, goal || 'any');
      if (!isSolved(s, goal || 'any') && lines <= Math.max(1, Math.floor(s.rows / 3))) break;
    }
    return s;
  }

  // ---------- scoring ----------
  function scoreFor({ rows, cols, moves, seconds }) {
    const cells = rows * cols;
    const base = cells * 40;
    const moveBonus = Math.max(0, cells * 60 - moves * 6);
    const timeBonus = Math.max(0, Math.round(cells * 30 - seconds * 2));
    return { base, moveBonus, timeBonus, total: base + moveBonus + timeBonus };
  }

  function starsFor({ rows, cols, moves }) {
    const cells = rows * cols;
    if (moves <= cells * 4) return 3;
    if (moves <= cells * 8) return 2;
    return 1;
  }

  // ---------- save / load ----------
  function serialize(state) {
    return {
      rows: state.rows,
      cols: state.cols,
      cells: state.cells.map((b) => (b ? [b.id, b.color] : null)),
      hole: state.hole,
    };
  }

  function deserialize(data) {
    return {
      rows: data.rows,
      cols: data.cols,
      cells: data.cells.map((b) => (b ? { id: b[0], color: b[1] } : null)),
      hole: data.hole,
    };
  }

  const Engine = {
    mulberry32, hashString, createSolved, clone, toRC, canPush, push,
    indexForDirection, movableIndices, lineStatus, goalAxes, isSolved, solvedLines,
    scramble, scoreFor, starsFor, serialize, deserialize,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
