// Shared by the web and app locator generators: quoting, words and unique names.
export const js = s => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`;
export const dq = s => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
export const words = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/([a-z\d])([A-Z])/g, '$1 $2').split(/[^A-Za-z\d]+/).filter(Boolean);
const cap = w => w[0].toUpperCase() + w.slice(1).toLowerCase();
export const pascal = w => w.map(cap).join('');
export function names(items) {
  const used = new Map();
  return items.map(x => {
    let w = x.hint.map(words).find(a => a.length && /[A-Za-z]/.test(a.join(''))) || []; w = w.slice(0, 5); while (w.length && /^\d/.test(w[0])) w.push(w.shift()), /^\d/.test(w[0]) && w.every(k => /^\d/.test(k)) && (w = []);
    const kind = words(x.kind); if (w.length && w.slice(-kind.length).join('').toLowerCase() === kind.join('').toLowerCase()) w = w.slice(0, -kind.length);
    let n = pascal([...w, ...kind]); n = n[0].toLowerCase() + n.slice(1); const c = (used.get(n) || 0) + 1; used.set(n, c); let out = c > 1 ? n + c : n; while (c > 1 && used.has(out)) out += 'x'; used.set(out, used.get(out) || 1); return out;
  });
}
export const snake = n => n.replace(/([A-Z])/g, '_$1').replace(/([a-z])(\d)/g, '$1_$2').toUpperCase();
