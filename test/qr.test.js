import test from 'node:test'; import assert from 'node:assert/strict'; import { encode, capacity, toSvg } from '../src/qr/qr.js'; import { CONTENT as C } from '../src/qr/content.js';
test('published capacities', () => { for (const [v, l, n] of [[1,'M',14],[1,'L',17],[7,'M',122],[10,'L',271],[40,'M',2331],[40,'L',2953]]) assert.equal(capacity(v, l), n); });
test('sizes and limit', () => {
  assert.equal(encode('hi').modules.length, 21); assert.equal(encode('x'.repeat(2953)).modules.length, 177); assert.throws(() => encode('x'.repeat(2954)), /^Error: long$/);
  assert.match(toSvg(encode('hi').modules), /viewBox="0 0 29 29"/);
});
test('link', () => {
  assert.equal(C.link({ url: ' example.com/a b ' }), 'https://example.com/a%20b'); assert.equal(C.link({ url: 'localhost:3000/x' }), 'https://localhost:3000/x');
  assert.equal(C.link({ url: 'http://x.in/?a=1&b=2#c' }), 'http://x.in/?a=1&b=2#c'); for (const url of ['', 'hello', 'https://']) assert.throws(() => C.link({ url }));
});
test('upi', () => {
  const f = { vpa: 'shop.1@okbank', payee: 'Asha & Sons' };
  assert.equal(C.upi(f), 'upi://pay?pa=shop.1@okbank&pn=Asha%20%26%20Sons&cu=INR');
  assert.equal(C.upi({ ...f, amount: '₹1,50,000.5', note: 'Bill 7' }), 'upi://pay?pa=shop.1@okbank&pn=Asha%20%26%20Sons&am=150000.50&cu=INR&tn=Bill%207');
  for (const amount of ['0', '-5', '1.234', 'abc', '1e5']) assert.throws(() => C.upi({ ...f, amount }), /^Error: amount$/);
  for (const vpa of ['', 'name', 'a@b.c d', 'x@@y']) assert.throws(() => C.upi({ ...f, vpa }), /^Error: vpa(Bad)?$/);
});
test('wifi', () => {
  assert.equal(C.wifi({ ssid: 'My;Net', password: 'a:b\\"c', security: 'WPA', hidden: 'on' }), 'WIFI:T:WPA;S:My\\;Net;P:a\\:b\\\\\\"c;H:true;;');
  assert.equal(C.wifi({ ssid: 'Cafe', password: 'old', security: 'nopass' }), 'WIFI:T:nopass;S:Cafe;;'); assert.throws(() => C.wifi({ ssid: 'Cafe', security: 'WPA' }));
});
test('others', () => {
  assert.match(C.contact({ first: 'Asha', last: 'Rao', org: 'A, B; C', mobile: '+91 98765-43210' }), /N:Rao;Asha;;;\r\nFN:Asha Rao\r\nTEL;TYPE=CELL:\+919876543210\r\nORG:A\\, B\\; C\r\nEND/);
  assert.equal(C.whatsapp({ wa: '+91 98765 43210', wamsg: 'Hi & bye' }), 'https://wa.me/919876543210?text=Hi%20%26%20bye'); assert.throws(() => C.whatsapp({ wa: '9876543210' }), /^Error: waBad$/);
  assert.equal(C.call({ tel: '1915' }), 'tel:1915'); assert.equal(C.sms({ smsto: '+911234567890', smsmsg: 'a:b' }), 'SMSTO:+911234567890:a:b');
  assert.equal(C.email({ to: 'a@example.com', subject: 'Hi you' }), 'mailto:a@example.com?subject=Hi%20you'); assert.match(C.map({ place: '28.61,77.22' }), /query=28.61%2C77.22$/);
  assert.match(C.event({ event: 'Meet', start: '2026-12-25T10:30', end: '2026-12-25T11:00' }), /DTSTART:20261225T103000\r\nDTEND:20261225T110000/); assert.throws(() => C.event({ event: 'x', start: '2026-12-25T10:30', end: '2026-12-25T10:30' }));
});
import fs from 'node:fs'; import { TEXT } from '../src/qr/page.mjs';
const SCRIPT = { hi: 'Devanagari', mr: 'Devanagari', bn: 'Bengali', te: 'Telugu', ta: 'Tamil', gu: 'Gujarati', kn: 'Kannada' };
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => typeof v === 'object' ? flat(v, `${p}${k}.`) : [[p + k, v]]);
const nums = s => (s.match(/\+?\d+(\.\d+)?/g) || []).sort().join(' ');
test('every error has a message', () => {
  const used = [...(fs.readFileSync(new URL('../src/qr/content.js', import.meta.url), 'utf8') + "Error('long')").matchAll(/(?:Error\(|need\([^,]+, |phone\([^,]+, )'(\w+)'/g)].map(m => m[1]);
  assert.deepEqual([...new Set(used)].sort(), Object.keys(TEXT.en.err).sort());
});
for (const [c, t] of Object.entries(TEXT)) test('language ' + c, () => {
  const a = Object.fromEntries(flat(TEXT.en)), b = Object.fromEntries(flat(t));
  assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort());
  for (const k in a) { if (k !== 'ai') { assert.ok(b[k].trim(), k); assert.equal(nums(b[k]), nums(a[k]), k); } assert.doesNotMatch(b[k], /"/, k); }
  if (SCRIPT[c]) { const other = new RegExp(`(?=[\\u0900-\\u0DFF])(?![\\u0964\\u0965])\\P{Script=${SCRIPT[c]}}`, 'u'); for (const k in b) assert.doesNotMatch(b[k], other, k); assert.ok(t.err.password.includes(t.f.nopass)); }
});
