// What does a pairwise set cover, compared with random rows and with changing one option at a time?
import { pairwise, parseParams } from '../src/logic.js';
const P = parseParams('Browser: Chrome, Firefox, Safari\nSystem: Windows, macOS, Android\nPlan: Free, Pro, Team\nLanguage: English, Hindi'), V = P.map(p => p.values);
const all = V.reduce((a, v) => a.flatMap(r => v.map(x => [...r, x])), [[]]);
const groups = k => { const o = new Map(); const go = (s, i) => i.length === k ? o.set(i.map(x => x + s[x]).join('|'), 1) : null; for (const r of all) for (let m = 0; m < 16; m++) { const i = [0, 1, 2, 3].filter(b => m >> b & 1); go(r, i); } return [...o.keys()]; };
const G = { 1: groups(1), 2: groups(2), 3: groups(3) };
export const cover = (rows, k) => G[k].filter(g => rows.some(r => g.split('|').every(x => r[x[0]] === x.slice(1)))).length;
const first = V.map(v => v[0]), oneAtATime = [first, ...V.flatMap((v, i) => v.slice(1).map(x => first.map((y, j) => j === i ? x : y)))];
const raw = pairwise(P), pw = raw.map(r => Array.isArray(r) ? r.map((x, i) => typeof x === 'number' ? V[i][x] : x) : P.map(p => r[p.name]));
let s = 7; const rand = n => (s = s * 16807 % 2147483647) % n;
const show = (n, rows) => console.log(`${n}: ${rows.length} rows, values ${cover(rows, 1)}/${G[1].length}, pairs ${cover(rows, 2)}/${G[2].length}, triples ${cover(rows, 3)}/${G[3].length}`);
show('Everything', all); show('One change at a time', oneAtATime); show('Pairwise', pw);
let two = 0, three = 0, full = 0; const N = 1000; for (let i = 0; i < N; i++) { const pool = [...all], rows = pw.map(() => pool.splice(rand(pool.length), 1)[0]); two += cover(rows, 2); three += cover(rows, 3); full += cover(rows, 2) === G[2].length; }
console.log(`Random rows, same number, average of ${N}: pairs ${(two / N).toFixed(1)}, triples ${(three / N).toFixed(1)}, sets with every pair ${full}`);
console.log(pw.map(r => r.join(', ')).join('\n'));
