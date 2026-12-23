import test from 'node:test'; import assert from 'node:assert/strict'; import * as R from '../src/refund/logic.js'; import { LANGS, CODES } from '../src/refund/pages.mjs';
const f = o => ({ kind: 'order', company: 'Acme', amount: '1499', date: '2026-12-01', complained: '', ref: '', what: '', name: '', ...o }), T = '2026-12-23', en = LANGS.en;
const SCRIPT = { hi: 'Devanagari', mr: 'Devanagari', bn: 'Bengali', te: 'Telugu', ta: 'Tamil', gu: 'Gujarati', kn: 'Kannada' };
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' ? flat(v, `${p}${k}.`) : [[p + k, v]]);
const holes = s => [...s.matchAll(/\{\w+\}/g)].map(m => m[0]).sort().join();
const nums = s => [...s.replace(/<[^>]+>/g, '').matchAll(/\d[\d,\/-]*/g)].map(m => m[0].replace(/[,\/-]+$/, '')).sort().join(' ');
test('dates', () => {
  assert.equal(R.addMonths('2026-01-31', 1), '2026-02-28'); assert.equal(R.addMonths('2028-02-29', 24), '2030-02-28'); assert.equal(R.addMonths('2026-12-05', 1), '2027-01-05');
  assert.equal(R.addWorkingDays('2026-12-01', 14), '2026-12-21'); assert.equal(R.addWorkingDays('2026-12-04', 1), '2026-12-07');
});
test('upi compensation starts after the limit', () => {
  assert.equal(R.compensation(f({ kind: 'upi-person' }), '2026-12-02'), 0); assert.equal(R.compensation(f({ kind: 'upi-person' }), '2026-12-03'), 100);
  assert.equal(R.compensation(f({ kind: 'upi-shop' }), '2026-12-06'), 0); assert.equal(R.compensation(f({ kind: 'upi-shop' }), T), 1700); assert.equal(R.compensation(f({}), T), 0);
});
test('ombudsman window', () => {
  const s = R.steps(f({ kind: 'upi-shop', complained: '2026-12-03' }), T, en, 'en').find(x => /Ombudsman/.test(x.title));
  assert.match(s.text, /2 January 2027/); assert.match(s.text, /2 April 2027/);
  assert.ok(R.steps(f({ kind: 'upi-shop', date: '2026-01-01', complained: '2026-01-03' }), T, en, 'en').some(x => /may have closed/.test(x.title)));
});
for (const c of CODES) test('language ' + c, () => {
  const t = LANGS[c], a = Object.fromEntries(flat({ ...en, body: 0 })), b = Object.fromEntries(flat({ ...t, body: 0 }));
  assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort());
  for (const k in a) { if (typeof a[k] !== 'string') continue; assert.equal(holes(b[k]), holes(a[k]), k); if (/^(l|s|comp)/.test(k) && !['label', 'lead', 'letter', 'complained', 'company'].includes(k)) assert.equal(nums(b[k].replace('২০২০', '2020')), nums(a[k]), k); }
  if (SCRIPT[c]) { // letters from another Indian script would be a typing mistake
    const other = new RegExp(`(?=[\\u0900-\\u0DFF])(?![\\u0964\\u0965])\\P{Script=${SCRIPT[c]}}`, 'u');
    for (const [k, v] of flat(t)) assert.doesNotMatch(v, other, k);
  }
  for (const o of [{ company: ' ' }, { amount: '0' }, { date: '' }, { date: '2027-01-01' }, { complained: '2026-11-01' }]) assert.throws(() => R.check(f(o), T, t), e => Object.values(t.err).includes(e.message));
  for (const kind of R.KINDS) for (const complained of ['', '2026-12-05']) for (const date of ['2026-12-01', '2023-01-01']) {
    const s = R.letter(f({ kind, complained, date, ref: 'X1' }), T, t, c) + JSON.stringify(R.steps(f({ kind, complained, date }), T, t, c));
    assert.doesNotMatch(s, /undefined|null|NaN|Invalid|[{]\w+[}]/); assert.match(s, /₹1,499/); assert.match(s, /23 \S+ 2026|\S+ 23, 2026/);
  }
});
