// Everyone gets the same questions on the same date, worked out from the date itself, so no server is needed.
export const PER_DAY = 5;
export const dayOf = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
function shuffle(list, seed) { const a = [...list]; let s = seed >>> 0; const next = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const mix = (q, seed) => { const o = shuffle(q.o, seed); return { ...q, o, a: o.indexOf(q.o[q.a]) }; };
// The whole bank is used before any question comes back.
export function daily(pool, day) { const days = Math.floor(pool.length / PER_DAY), round = Math.floor(day / days), at = (day % days) * PER_DAY; return shuffle(pool, round * 7919 + 1).slice(at, at + PER_DAY).map((q, i) => mix(q, day * 31 + i)); }
export function extra(pool, today, seed) { const used = new Set(today.map(q => q.q)); return shuffle(pool.filter(q => !used.has(q.q)), seed).slice(0, PER_DAY).map((q, i) => mix(q, seed + i + 1)); }
export const streak = (old, day) => old?.day === day ? old.streak : old?.day === day - 1 ? old.streak + 1 : 1;
