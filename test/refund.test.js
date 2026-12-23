import test from 'node:test'; import assert from 'node:assert/strict'; import * as R from '../src/refund/logic.js';
const f = o => ({ kind: 'order', company: 'Acme', amount: '1499', date: '2026-12-01', complained: '', ref: '', what: '', name: '', ...o }), T = '2026-12-23';
test('dates', () => {
  assert.equal(R.addMonths('2026-01-31', 1), '2026-02-28'); assert.equal(R.addMonths('2028-02-29', 24), '2030-02-28'); assert.equal(R.addMonths('2026-12-05', 1), '2027-01-05');
  assert.equal(R.addWorkingDays('2026-12-01', 14), '2026-12-21'); assert.equal(R.addWorkingDays('2026-12-04', 1), '2026-12-07');
});
test('upi compensation starts after the limit', () => {
  assert.equal(R.compensation(f({ kind: 'upi-person' }), '2026-12-02'), 0); assert.equal(R.compensation(f({ kind: 'upi-person' }), '2026-12-03'), 100);
  assert.equal(R.compensation(f({ kind: 'upi-shop' }), '2026-12-06'), 0); assert.equal(R.compensation(f({ kind: 'upi-shop' }), T), 1700); assert.equal(R.compensation(f({}), T), 0);
});
test('ombudsman window', () => {
  const s = R.steps(f({ kind: 'upi-shop', complained: '2026-12-03' }), T, 'en').find(x => /Ombudsman/.test(x.title));
  assert.match(s.text, /2 January 2027/); assert.match(s.text, /2 April 2027/);
  assert.ok(R.steps(f({ kind: 'upi-shop', date: '2026-01-01', complained: '2026-01-03' }), T, 'en').some(x => /may have closed/.test(x.title)));
});
test('checks', () => {
  for (const o of [{ company: ' ' }, { amount: '0' }, { amount: '' }, { date: '' }, { date: '2027-01-01' }, { complained: '2026-11-01' }]) for (const l of ['en', 'hi']) assert.throws(() => R.check(f(o), T, l));
  R.check(f({ complained: '2026-12-01' }), T, 'en');
});
test('every letter is complete in both languages', () => {
  for (const kind of ['order', 'upi-person', 'upi-shop', 'flight-card', 'flight-agent', 'other']) for (const l of ['en', 'hi']) for (const complained of ['', '2026-12-05']) {
    const t = R.letter(f({ kind, complained }), T, l) + JSON.stringify(R.steps(f({ kind, complained }), T, l)); assert.doesNotMatch(t, /undefined|null|NaN|Invalid/); assert.match(t, /₹1,499/);
  }
});
test('wording follows the limit', () => {
  assert.match(R.letter(f({ kind: 'upi-shop', date: '2026-12-22' }), T, 'en'), /must be returned automatically by 27 December 2026/);
  assert.match(R.letter(f({ kind: 'upi-shop' }), T, 'en'), /should have been returned/);
});
