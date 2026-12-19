'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const WORLDS = require('../js/levels.js');

const levels = WORLDS.flatMap((w) => w.levels.map((l) => ({ ...l, world: w.id })));
function deal(level) {
  const s = E.fromText(level.start, false);
  if (level.goal) s.target = E.fromText(level.goal, true).target;
  return s;
}

// The slow, obvious way: try every push from every board, one step at a time.
function bruteForce(state, goal) {
  const key = (s) => s.cells.map((b) => (b ? b.color : '.')).join('');
  let list = [state];
  const seen = new Set([key(state)]);
  for (let depth = 0; list.length; depth++) {
    if (list.some((s) => E.isSolved(s, goal))) return depth;
    const next = [];
    for (const s of list) {
      for (const i of E.movableIndices(s)) {
        const t = E.clone(s);
        E.push(t, i);
        const k = key(t);
        if (!seen.has(k)) { seen.add(k); next.push(t); }
      }
    }
    list = next;
  }
  return Infinity;
}

test('pushing moves the whole line and can be reversed', () => {
  const s = E.createSolved(4, 4);
  const before = JSON.stringify(E.serialize(s));
  const res = E.push(s, 12);
  assert.equal(res.moved.length, 3);
  E.push(s, res.prevHole);
  assert.equal(JSON.stringify(E.serialize(s)), before);
});

test('pegs stop a push and never move', () => {
  const s = E.fromText('00#0/1111/222.', false);
  assert.equal(E.canPush(s, 3), true);
  E.push(s, 3);
  assert.equal(s.hole, 3);
  for (const i of [0, 1, 2]) assert.equal(E.canPush(s, i), false);
  assert.equal(E.farthestForDirection(s, 'right'), -1);
  assert.equal(E.farthestForDirection(s, 'up'), 11);
});

test('a picture is only finished when every marble is in place', () => {
  const s = E.fromText('101/000/10.', true);
  assert.equal(E.isSolved(s, 'any'), true);
  E.push(s, 5);
  assert.equal(E.isSolved(s, 'any'), false);
});

test('saving keeps pegs, pictures and frost', () => {
  const s = E.fromText('10#/000/10.', true);
  s.cells[0].frost = true;
  const t = E.deserialize(JSON.parse(JSON.stringify(E.serialize(s))));
  assert.deepEqual(t.target, s.target);
  assert.deepEqual(t.pegs, s.pegs);
  assert.equal(t.cells[0].frost, true);
});

test('the solver matches a brute-force search on small boards', () => {
  const rng = E.mulberry32(7);
  for (const text of ['000/111/22.', '000/1#1/22.', '000#/1111/222.']) {
    for (let n = 0; n < 12; n++) {
      const s = E.scramble(E.fromText(text, false), rng, 3 + n, 'any');
      assert.equal(E.solve(s, 'any').length, bruteForce(s, 'any'), `${text} #${n}`);
    }
  }
});

test('there are 96 levels, and no two are dealt alike', () => {
  assert.equal(levels.length, 96);
  assert.equal(new Set(levels.map((l) => l.start + (l.goal || ''))).size, 96);
});

test('every level is dealt unsolved, and its path finishes it in exactly par', () => {
  for (const l of levels) {
    const s = deal(l);
    assert.equal(E.isSolved(s, 'any'), false, l.start);
    for (const i of l.path) assert.ok(E.push(s, i), l.start);
    assert.equal(E.isSolved(s, 'any'), true, l.start);
    assert.equal(l.path.length, l.par);
  }
});

test('no level can be finished in fewer pushes than par', () => {
  for (const l of levels) assert.equal(E.solve(deal(l), 'any', 3e6).length, l.par, l.start);
});

test('picture levels use exactly the marbles on the board', () => {
  const count = (t) => t.replace(/[^0-9]/g, '').split('').sort().join('');
  for (const l of levels) if (l.goal) assert.equal(count(l.start), count(l.goal));
});
