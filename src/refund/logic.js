// Dates, letters and next steps for Refund Help. Runs only in the browser. Rules last checked 23 December 2026.
// Text for each language is in lang/. `t` below is one of those files, `lang` its code.
export const KINDS = ['order', 'upi-person', 'upi-shop', 'flight-card', 'flight-agent', 'other'];
export const DATE_LABEL = [0, 1, 1, 2, 2, 3];
const DAY = 86400000;
const parse = s => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null;
  const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
  return d.toISOString().slice(0, 10) === s ? d : null;
};
const iso = d => d.toISOString().slice(0, 10);
export const addDays = (s, n) => iso(new Date(+parse(s) + n * DAY));
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
export function addMonths(s, n) {
  const d = parse(s), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0));
  last.setUTCDate(Math.min(d.getUTCDate(), last.getUTCDate())); return iso(last);
}
export function addWorkingDays(s, n) { // Monday to Friday; public holidays are not counted
  let d = s; while (n > 0) { d = addDays(d, 1); const w = parse(d).getUTCDay(); if (w && w !== 6) n--; } return d;
}
export const showDate = (s, lang) => new Intl.DateTimeFormat(`${lang}-IN`, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC', numberingSystem: 'latn' }).format(parse(s)).replace(/,/g, '');
export const money = n => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => { if (v[k] === undefined) throw new Error('No value for ' + k); return v[k]; });

export function check(f, today, t) {
  const bad = k => { throw new Error(t.err[k]); };
  if (!f.company.trim()) bad('company');
  if (!(Number(f.amount) > 0)) bad('amount');
  if (!parse(f.date)) bad('date');
  if (f.date > today) bad('future');
  if (f.complained) {
    if (!parse(f.complained) || f.complained > today) bad('first');
    if (f.complained < f.date) bad('order');
  }
}

// The company's own time limit for this case, if a rule sets one.
export function deadline(f) {
  if (f.kind === 'upi-person') return addDays(f.date, 1);
  if (f.kind === 'upi-shop') return addDays(f.date, 5);
  if (f.kind === 'flight-card') return addDays(f.date, 7);
  if (f.kind === 'flight-agent') return addWorkingDays(f.date, 14);
  if (f.kind === 'order' && f.complained) return addMonths(f.complained, 1);
  return null;
}
export const isUpi = f => f.kind.startsWith('upi');
export const compensation = (f, today) => isUpi(f) ? Math.max(0, daysBetween(deadline(f), today)) * 100 : 0;

export function letter(f, today, t, lang) {
  const D = s => showDate(s, lang), due = deadline(f), comp = compensation(f, today), l = t.l, p = [];
  const v = { amt: money(f.amount), co: f.company.trim(), ref: f.ref.trim(), date: D(f.date), comp: money(comp), due: due ? D(due) : '', first: f.complained ? D(f.complained) : '' };
  const add = s => p.push(fill(s, v));
  add(l.subject + (v.ref ? l.ref : '')); add(l.to); add(l.open[KINDS.indexOf(f.kind)]);
  if (f.what.trim()) p.push(f.what.trim());
  if (f.complained) add(l.first);
  if (f.kind === 'order') add(l.order);
  if (isUpi(f)) add(l.upi + (comp ? l.upiComp : ''));
  if (f.kind === 'flight-card') add(l.card);
  if (f.kind === 'flight-agent') add(l.agent);
  add(comp ? l.askComp : l.ask); add(isUpi(f) ? l.endBank : l.endOther);
  p.push(`${f.name.trim() || l.name}\n${D(today)}`);
  return p.join('\n\n');
}

export function steps(f, today, t, lang) {
  const D = s => showDate(s, lang), s = t.s, out = [], due = deadline(f), v = { due: due ? D(due) : '' };
  const add = ([title, text], host) => out.push({ title: fill(title, v), text: fill(text, v), url: host && `https://${host}`, label: host });
  add(s.send);
  if (due && !isUpi(f)) add([s.wait, { 'flight-agent': s.waitAgent, 'flight-card': s.waitCard, order: s.waitOrder }[f.kind]]);
  if (isUpi(f)) {
    const open = addDays(f.complained || today, 30), close = addDays(open, 90);
    v.open = D(open); v.close = D(close);
    add(close < today ? s.rbiLate : f.complained ? s.rbi : [s.rbi[0], s.rbi[1] + s.assume], 'cms.rbi.org.in');
  }
  if (f.kind.startsWith('flight')) add(s.air, 'airsewa.gov.in');
  if (!isUpi(f)) add(s.nch, 'consumerhelpline.gov.in');
  const last = addMonths(f.date, 24); v.last = D(last);
  add(last < today ? [s.com[0], s.comLate] : s.com, 'e-jagriti.gov.in');
  return out;
}
