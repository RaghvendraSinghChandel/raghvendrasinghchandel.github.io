import test from 'node:test'; import assert from 'node:assert/strict'; import * as L from '../src/logic.js';
test('boundary', () => {
  assert.deepEqual(L.boundaryValues(18, 60).map(x => x.value), [17, 18, 19, 39, 59, 60, 61]);
  assert.deepEqual(L.boundaryValues(0.1, 0.3, 0.1).map(x => [x.value, x.expected]), [[0, 'Reject'], [0.1, 'Accept'], [0.2, 'Accept'], [0.3, 'Accept'], [0.4, 'Reject']]);
  assert.throws(() => L.boundaryValues(5, 1)); assert.throws(() => L.boundaryValues(NaN, 1));
});
test('pairwise covers every pair', () => {
  for (const sizes of [[3, 3, 3, 2], [2, 2], [5, 4, 3, 2, 6], [1, 3, 4], Array(12).fill(5)]) {
    const p = sizes.map((n, i) => ({ name: 'p' + i, values: Array.from({ length: n }, (_, v) => `${i}-${v}`) })), rows = L.pairwise(p);
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (const a of p[i].values) for (const b of p[j].values)
      assert.ok(rows.some(r => r[i] === a && r[j] === b), `${a} ${b}`);
    assert.ok(rows.length <= sizes.reduce((x, y) => x * y));
  }
});
test('json', () => {
  assert.deepEqual(L.compareJson({ a: 1, b: 2 }, { b: 2, a: 1 }), []);
  assert.deepEqual(L.compareJson({ id: 7, r: [1] }, { id: '7', r: [1, 2] }).map(x => [x.path, x.kind]), [['$.id', 'Type changed'], ['$.r[1]', 'Only in B']]);
  assert.equal(L.compareJson(JSON.parse('{"__proto__":1}'), {}).length, 1); assert.equal(L.compareJson(null, {})[0].kind, 'Type changed');
});
test('counter text', () => {
  for (const n of [1, 2, 3, 10, 11, 50, 99, 100, 101, 255, 1000, 12345]) {
    const t = L.counterText(n); assert.equal(t.length, n);
    for (const m of t.matchAll(/(\d+)\*/g)) assert.equal(m.index + m[0].length, Number(m[1]));
  }
});
test('data and csv', () => {
  const r = L.testPeople(500, 3); assert.equal(r.length, 501); assert.deepEqual(r, L.testPeople(500, 3)); assert.notDeepEqual(r, L.testPeople(500, 4));
  assert.equal(L.toCsv([['a,b', 'c"d', 1]]), '"a,b","c""d",1');
});
test('stats', () => assert.deepEqual(L.textStats('José 👋'), { characters: 6, utf16: 7, bytes: 10, words: 2, lines: 1 }));
test('bug report', () => assert.match(L.bugReport({ title: 'T', steps: '1. one\n2 items added' }), /1\. one\n2\. 2 items added/));
