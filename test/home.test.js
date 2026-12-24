import test from 'node:test'; import assert from 'node:assert/strict'; import { BUGS, check, total } from '../src/home/hunt.js'; import { LISTS, QUIZ, ASK } from '../src/home/content.js';
const ok = { name: 'Asha Rao', age: '30', email: 'asha@example.com', tickets: '2' }, f = o => check({ ...ok, ...o });
test('valid bookings and rightly refused values show no bug', () => {
  for (const o of [{}, { age: '19' }, { age: '60' }, { tickets: '1' }, { tickets: '10' }, { name: 'Li' }, { name: 'José Nguyễn' }, { name: 'a'.repeat(40) }]) { const r = f(o); assert.deepEqual([r.errors, r.found], [[], []], JSON.stringify(o)); }
  for (const o of [{ age: '17' }, { age: '61' }, { age: '' }, { age: 'x' }, { age: '1e2' }, { age: '17.5' }, { tickets: '11' }, { tickets: '2.5' }, { tickets: '' }, { name: '' }, { name: 'A' }, { name: '<b>' }, { email: 'asha' }, { email: '' }, { email: '+@' }]) { const r = f(o); assert.equal(r.errors.length, 1, JSON.stringify(o)); assert.deepEqual(r.found, [], JSON.stringify(o)); }
});
test('each bug can be found', () => {
  const by = { edge: { age: '18' }, decimal: { age: '25.5' }, quote: { name: "O'Brien" }, blank: { name: '   ' }, cut: { name: 'a'.repeat(41) }, plus: { email: 'a+b@example.com' }, email: { email: 'asha@' }, negative: { tickets: '-1' } };
  for (const [id, o] of Object.entries(by)) assert.deepEqual(f(o).found, [id]); assert.deepEqual(f({ tickets: '0' }).found, ['negative']); assert.deepEqual(f({ name: 'D’Souza' }).found, ['quote']);
  assert.deepEqual([...Object.keys(by), 'coupon'].sort(), BUGS.map(b => b.id).sort()); assert.equal(f({ name: 'a'.repeat(50) }).booking.name.length, 40); assert.equal(total(2, 1), 450); assert.equal(total(2, 2), 405);
  assert.deepEqual(f({ age: '25.5', name: 'A' }).found, []);
});
test('content is complete', () => { for (const q of QUIZ) assert.ok(q.o[q.a] && q.w && new Set(q.o).size === 4); for (const l of LISTS) assert.equal(new Set(l.items).size, 10); assert.ok(ASK.every(([, l]) => l.every(x => x.length === 2))); });
