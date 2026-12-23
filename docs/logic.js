// Pure functions shared by the pages and the tests. Nothing here touches the network.
export function boundaryValues(min, max, step = 1) {
  if (![min, max, step].every(Number.isFinite)) throw new Error('Enter a number in every box.');
  if (step <= 0) throw new Error('The step must be more than 0.');
  if (min > max) throw new Error('The minimum must not be more than the maximum.');
  const dp = Math.max(...[min, max, step].map(n => {
    const [m, e] = String(n).toLowerCase().split('e');
    return Math.max(0, (m.split('.')[1] || '').length - Number(e || 0));
  }));
  const r = n => Number(n.toFixed(Math.min(dp, 100)));
  const mid = r(min + Math.floor((max - min) / step / 2) * step);
  const rows = [
    [r(min - step), 'Just below the minimum'], [min, 'Minimum'], [r(min + step), 'Just above the minimum'],
    [mid, 'Middle of the range'],
    [r(max - step), 'Just below the maximum'], [max, 'Maximum'], [r(max + step), 'Just above the maximum'],
  ];
  const seen = new Set();
  return rows.filter(([v]) => !seen.has(v) && seen.add(v))
    .map(([value, why]) => ({ value, why, expected: value >= min && value <= max ? 'Accept' : 'Reject' }));
}

export function parseParams(text) {
  const params = text.split('\n').map(l => l.trim()).filter(Boolean).map(line => {
    const i = line.indexOf(':');
    if (i < 1) throw new Error(`Write each line as "Name: value, value". Check this line: ${line}`);
    const values = [...new Set(line.slice(i + 1).split(',').map(v => v.trim()).filter(Boolean))];
    if (!values.length) throw new Error(`"${line.slice(0, i)}" has no values.`);
    return { name: line.slice(0, i).trim(), values };
  });
  if (params.length < 2) throw new Error('Add at least two lines.');
  if (params.length > 12 || params.some(p => p.values.length > 15)) throw new Error('The limit is 12 lines with 15 values each.');
  return params;
}

// Greedy pairwise: each row is seeded with an uncovered pair, then filled to cover as many more as possible.
export function pairwise(params) {
  const key = (i, a, j, b) => i < j ? `${i}.${a}|${j}.${b}` : `${j}.${b}|${i}.${a}`;
  const left = new Map();
  for (let i = 0; i < params.length; i++) for (let j = i + 1; j < params.length; j++)
    params[i].values.forEach((_, a) => params[j].values.forEach((_, b) => left.set(key(i, a, j, b), [i, a, j, b])));
  const rows = [];
  while (left.size) {
    const [i, a, j, b] = left.values().next().value;
    const row = Array(params.length).fill(-1);
    row[i] = a; row[j] = b;
    for (let k = 0; k < params.length; k++) {
      if (row[k] >= 0) continue;
      let best = 0, score = -1;
      params[k].values.forEach((_, v) => {
        let s = 0;
        row.forEach((w, m) => { if (w >= 0 && left.has(key(k, v, m, w))) s++; });
        if (s > score) { score = s; best = v; }
      });
      row[k] = best;
    }
    for (let x = 0; x < row.length; x++) for (let y = x + 1; y < row.length; y++) left.delete(key(x, row[x], y, row[y]));
    rows.push(row.map((v, k) => params[k].values[v]));
  }
  return rows;
}

export function compareJson(a, b, path = '$') {
  const type = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
  if (type(a) !== type(b)) return [{ path, kind: 'Type changed', a, b }];
  if (type(a) !== 'object' && type(a) !== 'array') return a === b ? [] : [{ path, kind: 'Value changed', a, b }];
  const out = [], has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p = Array.isArray(a) ? `${path}[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? `${path}.${k}` : `${path}[${JSON.stringify(k)}]`;
    if (!has(b, k)) out.push({ path: p, kind: 'Missing in B', a: a[k] });
    else if (!has(a, k)) out.push({ path: p, kind: 'Only in B', b: b[k] });
    else out.push(...compareJson(a[k], b[k], p));
  }
  return out;
}

export function toCsv(rows) {
  return rows.map(r => r.map(v => /[",\r\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v)).join(',')).join('\r\n');
}

// Text that shows its own length: in "*5*8*11*" each number is the position of the star after it.
export function counterText(n) {
  if (!Number.isInteger(n) || n < 1 || n > 1000000) throw new Error('Enter a whole number from 1 to 1,000,000.');
  const parts = []; let pos = n;
  while (pos > 0) {
    let s = `${pos}*`;
    if (s.length > pos) s = '*'.repeat(pos);
    parts.push(s); pos -= s.length;
  }
  return parts.reverse().join('');
}

export function textStats(t) {
  return { characters: [...t].length, utf16: t.length, bytes: new TextEncoder().encode(t).length,
    words: (t.trim().match(/\S+/g) || []).length, lines: t ? t.split(/\r\n|\r|\n/).length : 0 };
}

const FIRST = ['Asha', 'Ravi', 'Meera', 'Arjun', 'Fatima', 'Daniel', 'Chen', 'Sofia', "D'Arcy", 'José', 'Anne-Marie', 'Li', 'Zoë', 'Kabir', 'Olga', 'Tom'];
const LAST = ['Sharma', 'Patel', "O'Brien", 'García', 'Khan', 'Smith', 'Nguyễn', 'Müller', 'Iyer', 'Wu', 'van der Berg', 'Singh', 'Rossi', 'Das'];
export function testPeople(count, seed = 1) {
  if (!Number.isInteger(count) || count < 1 || count > 5000) throw new Error('Enter a whole number from 1 to 5,000.');
  let s = seed >>> 0;
  const rnd = n => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) % n; };
  const two = n => String(n).padStart(2, '0');
  const rows = [['id', 'first_name', 'last_name', 'email', 'date_of_birth', 'signup_date', 'active']];
  for (let i = 1; i <= count; i++) {
    const day = () => two(1 + rnd(28)), mon = () => two(1 + rnd(12));
    rows.push([i, FIRST[rnd(FIRST.length)], LAST[rnd(LAST.length)], `user${i}@example.com`,
      `${1950 + rnd(55)}-${mon()}-${day()}`, `${2020 + rnd(6)}-${mon()}-${day()}`, rnd(4) ? 'true' : 'false']);
  }
  return rows;
}

export function bugReport(f) {
  const v = k => (f[k] || '').trim() || '(not filled in)';
  const steps = (f.steps || '').split('\n').map(x => x.trim().replace(/^\d+[.)]\s+/, '')).filter(Boolean);
  return `# ${v('title')}\n\n**Severity:** ${v('severity')}\n**Where:** ${v('where')}\n**How often:** ${v('often')}\n\n## Steps to reproduce\n${steps.length ? steps.map((x, i) => `${i + 1}. ${x}`).join('\n') : '(not filled in)'}\n\n## Expected result\n${v('expected')}\n\n## Actual result\n${v('actual')}\n`;
}
