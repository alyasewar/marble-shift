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
    return {
      rows: state.rows,
      cols: state.cols,
      cells: state.cells.map((b) => (b ? Object.assign({}, b) : null)),
      hole: state.hole,
      pegs: state.pegs ? state.pegs.slice() : null,
      target: state.target ? state.target.slice() : null,
    };
  }

  // Build a solved board from rows of text: a digit is a marble of that colour,
  // '#' is a fixed peg and '.' is the gap. With `picture` the drawing itself is
  // the goal; without it the goal is one colour per line.
  function fromText(text, picture) {
    const lines = text.split('/');
    const rows = lines.length;
    const cols = lines[0].length;
    const chars = lines.join('').split('');
    let id = 0;
    const cells = chars.map((ch) => (ch === '#' || ch === '.' ? null : { id: id++, color: Number(ch) }));
    const pegs = chars.map((ch) => ch === '#');
    return {
      rows, cols, cells, hole: chars.indexOf('.'),
      pegs: pegs.includes(true) ? pegs : null,
      target: picture ? chars.map((ch) => (ch === '#' ? null : ch === '.' ? -1 : Number(ch))) : null,
    };
  }

  const isPeg = (state, i) => !!(state.pegs && state.pegs[i]);

  function toRC(state, i) {
    return [Math.floor(i / state.cols), i % state.cols];
  }

  function canPush(state, i) {
    if (i < 0 || i >= state.cells.length || i === state.hole) return false;
    const [r, c] = toRC(state, i);
    const [hr, hc] = toRC(state, state.hole);
    if (r !== hr && c !== hc) return false;
    if (state.pegs) {
      // a peg anywhere between the marble and the gap blocks the push
      const step = r === hr ? Math.sign(hc - c) : Math.sign(hr - r) * state.cols;
      for (let k = i; k !== state.hole; k += step) if (state.pegs[k]) return false;
    }
    return true;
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

  // The furthest marble that can be pushed in that direction (the whole line).
  function farthestForDirection(state, dir) {
    const step = { up: state.cols, down: -state.cols, left: 1, right: -1 }[dir];
    let best = -1;
    for (let k = state.hole + step; canPush(state, k); k += step) best = k;
    return best;
  }

  function movableIndices(state) {
    const out = [];
    for (let i = 0; i < state.cells.length; i++) if (canPush(state, i)) out.push(i);
    return out;
  }

  function colorTotals(state) {
    const totals = new Array(9).fill(0);
    for (const b of state.cells) if (b) totals[b.color]++;
    return totals;
  }

  // Per-line progress. axis 'rows' or 'cols'.
  // For each line: the dominant colour, how many of it the line holds,
  // how many exist in total, and whether the line is finished.
  function lineStatus(state, axis) {
    if (state.target) return pictureStatus(state);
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

  // Picture boards: how many marbles in each row already sit in the right place.
  function pictureStatus(state) {
    const out = [];
    for (let r = 0; r < state.rows; r++) {
      let count = 0, need = 0, done = true;
      for (let c = 0; c < state.cols; c++) {
        const i = r * state.cols + c;
        const want = state.target[i];
        if (want == null) continue;
        const b = state.cells[i];
        const ok = want < 0 ? !b : !!b && b.color === want;
        if (want >= 0) { need++; if (ok) count++; }
        if (!ok) done = false;
      }
      out.push({ color: -1, count, need, done });
    }
    return out;
  }

  function goalAxes(state, goal) {
    if (state.target) return ['rows'];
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

  // ---------- solver ----------
  // Every finished layout this board could end in, as arrays of colour + 1
  // (0 is the gap, 99 a peg).
  function finishedLayouts(state, goal) {
    const n = state.cells.length;
    if (state.target) {
      return [{ cells: state.target.map((t) => (t == null ? 99 : t + 1)), hole: state.target.indexOf(-1) }];
    }
    const totals = colorTotals(state);
    const colors = totals.map((t, c) => (t ? c : -1)).filter((c) => c >= 0);
    const out = [];
    for (const axis of goalAxes(state, goal)) {
      const lineOf = (i) => (axis === 'rows' ? Math.floor(i / state.cols) : i % state.cols);
      const lines = axis === 'rows' ? state.rows : state.cols;
      const room = new Array(lines).fill(0);
      for (let i = 0; i < n; i++) if (!isPeg(state, i)) room[lineOf(i)]++;
      for (let hole = 0; hole < n; hole++) {
        if (isPeg(state, hole)) continue;
        room[lineOf(hole)]--;
        const pick = new Array(lines).fill(-1);
        const place = (l, used) => {
          if (l === lines) {
            const cells = [];
            for (let i = 0; i < n; i++) cells.push(isPeg(state, i) ? 99 : i === hole ? 0 : pick[lineOf(i)] + 1);
            out.push({ cells, hole });
            return;
          }
          if (room[l] === 0) { pick[l] = -1; place(l + 1, used); return; }
          for (const c of colors) {
            if (used & (1 << c) || totals[c] !== room[l]) continue;
            pick[l] = c;
            place(l + 1, used | (1 << c));
          }
        };
        place(0, 0);
        room[lineOf(hole)]++;
      }
    }
    return out;
  }

  // Fewest pushes to finish, searching from both ends at once. Two pushes in a
  // row along the same line are the same as one longer push, so each side only
  // has to alternate between rows and columns.
  // Returns the marble to push at each step, or null if it gave up.
  function solve(state, goal, maxStates) {
    const limit = maxStates || 200000;
    const rows = state.rows, cols = state.cols;
    if (isSolved(state, goal)) return [];
    const keyOf = (cells) => String.fromCharCode.apply(null, cells);
    const start = state.cells.map((b, i) => (isPeg(state, i) ? 99 : b ? b.color + 1 : 0));
    // node: cells, hole, axis of the push that led here (0 row, 1 column, -1 none), parent
    const front = { seen: new Map(), list: [{ cells: start, hole: state.hole, axis: -1, parent: null }], depth: 0 };
    const back = { seen: new Map(), list: finishedLayouts(state, goal).map((l) => ({ cells: l.cells, hole: l.hole, axis: -1, parent: null })), depth: 0 };
    for (const side of [front, back]) for (const node of side.list) side.seen.set(keyOf(node.cells), node);

    const walk = (a, b) => {
      // a comes from the player's side, b from the finished side: same cells
      const path = [];
      for (let x = a; x.parent; x = x.parent) path.push(x.hole);
      path.reverse();
      for (let y = b; y.parent; y = y.parent) path.push(y.parent.hole);
      return path;
    };

    while (front.list.length && back.list.length) {
      const side = front.list.length <= back.list.length ? front : back;
      const other = side === front ? back : front;
      const next = [];
      let found = null;
      for (const node of side.list) {
        for (let axis = 0; axis < 2; axis++) {
          if (axis === node.axis) continue;
          const pos = axis === 0 ? node.hole % cols : Math.floor(node.hole / cols);
          const len = axis === 0 ? cols : rows;
          const unit = axis === 0 ? 1 : cols;
          for (let dir = -1; dir <= 1; dir += 2) {
            let cells = node.cells;
            let hole = node.hole;
            for (let p = pos + dir; p >= 0 && p < len; p += dir) {
              const i = hole + dir * unit;
              if (cells[i] === 99) break;
              cells = cells.slice();
              cells[hole] = cells[i];
              cells[i] = 0;
              hole = i;
              const key = keyOf(cells);
              const old = side.seen.get(key);
              if (old) {
                // reached the same layout as quickly by the other axis: from here either may follow
                if (old.depth === side.depth + 1 && old.axis !== axis) old.axis = -1;
                continue;
              }
              const child = { cells, hole, axis, parent: node, depth: side.depth + 1 };
              side.seen.set(key, child);
              next.push(child);
              const meet = other.seen.get(key);
              if (meet) { found = side === front ? walk(child, meet) : walk(meet, child); break; }
            }
            if (found) break;
          }
          if (found) break;
        }
        if (found) return found;
        if (front.seen.size + back.seen.size > limit) return null;
      }
      side.list = next;
      side.depth++;
    }
    return null;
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
      cells: state.cells.map((b) => (b ? (b.frost ? [b.id, b.color, 1] : [b.id, b.color]) : null)),
      hole: state.hole,
      pegs: state.pegs || undefined,
      target: state.target || undefined,
    };
  }

  function deserialize(data) {
    return {
      rows: data.rows,
      cols: data.cols,
      cells: data.cells.map((b) => (b ? (b[2] ? { id: b[0], color: b[1], frost: true } : { id: b[0], color: b[1] }) : null)),
      hole: data.hole,
      pegs: data.pegs || null,
      target: data.target || null,
    };
  }

  const Engine = {
    mulberry32, hashString, createSolved, clone, toRC, canPush, push,
    indexForDirection, farthestForDirection, movableIndices, isPeg, fromText, solve, lineStatus, goalAxes, isSolved, solvedLines,
    scramble, scoreFor, starsFor, serialize, deserialize,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Engine;
  else root.Engine = Engine;
})(typeof window !== 'undefined' ? window : globalThis);
