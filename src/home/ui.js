import { BUGS, check, total, PRICE } from './hunt.js'; import { LISTS, QUIZ } from './content.js'; import { daily, extra, dayOf, streak } from './daily.js';
const $ = id => document.getElementById(id), make = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } } };
const rupees = n => (n < 0 ? '−' : '') + '₹' + Math.abs(n).toLocaleString('en-IN');

// Find the bugs
const ids = BUGS.map(b => b.id); let saved = store.get('hunt', []), found = new Set(Array.isArray(saved) ? saved.filter(x => ids.includes(x)) : []), coupons = 0, hint = -1, shown = false;
function log(fresh = []) {
  $('score').textContent = `${found.size} of ${BUGS.length} found`; $('meter').value = found.size;
  $('log').replaceChildren(...BUGS.filter(b => found.has(b.id) || shown).sort((a, b) => fresh.includes(b.id) - fresh.includes(a.id)).map(b => {
    const li = make('li', '', fresh.includes(b.id) ? 'new' : ''), p = make('p', b.why); li.append(make('b', b.title), make('small', found.has(b.id) ? b.how : `${b.how} · not found yet`), p); if (b.tool) { const a = make('a', b.tool[1]); a.href = b.tool[0]; li.append(a); } return li; }));
  $('empty').hidden = found.size > 0 || shown; $('hint').hidden = $('answers').hidden = found.size === BUGS.length || shown; $('again').hidden = !found.size && !shown;
}
function report(list) { const fresh = list.filter(x => !found.has(x)); fresh.forEach(x => found.add(x)); store.set('hunt', [...found]); if (fresh.length) $('tip').textContent = ''; log(fresh); return fresh; }
const verdict = (fresh, had) => found.size === BUGS.length && fresh.length ? 'You found all nine. Good testing!' : fresh.length ? `Bug found: ${fresh.map(x => BUGS.find(b => b.id === x).title).join('. ')}.` : had ? 'You already have this bug. Try something different.' : 'The form followed its rules this time. Try another value.';
const price = () => { const t = $('h-tickets').value.trim(); $('h-total').textContent = /^-?\d+$/.test(t) && +t <= 10 ? rupees(total(+t, coupons)) : '–'; };
function say(kind, lines, note) { $('reply').className = kind; $('reply').replaceChildren(...lines.map(x => make('p', x)), make('p', note, 'verdict')); }
$('hunt').addEventListener('submit', e => {
  e.preventDefault(); const r = check({ name: $('h-name').value, age: $('h-age').value, email: $('h-email').value, tickets: $('h-tickets').value, coupons }), fresh = report(r.found), b = r.booking;
  say(b ? 'ok' : 'no', b ? [`Booked for “${b.name}”, age ${b.age}. Tickets: ${b.tickets}. Total: ${rupees(b.total)}. Sent to ${b.email}.`] : r.errors, verdict(fresh, r.found.length));
});
$('apply').addEventListener('click', () => { if ($('h-coupon').value.trim().toUpperCase() !== 'SAVE10') return say('no', ['This coupon is not valid.'], 'The only coupon is SAVE10.'); coupons++; price(); const had = coupons > 1, fresh = report(had ? ['coupon'] : []); say('ok', ['Coupon applied: 10% off.'], had ? verdict(fresh, true) : 'The form followed its rules this time.'); });
$('h-tickets').addEventListener('input', price);
$('hint').addEventListener('click', () => { const left = BUGS.filter(b => !found.has(b.id)); hint = (hint + 1) % left.length; $('tip').textContent = 'Hint: ' + left[hint].hint; });
$('answers').addEventListener('click', () => { shown = true; $('tip').textContent = ''; log(); });
$('again').addEventListener('click', () => { found = new Set(); store.set('hunt', []); shown = false; hint = -1; coupons = 0; $('hunt').reset(); $('reply').replaceChildren(); $('reply').className = ''; $('tip').textContent = ''; price(); log(); $('h-name').focus(); });

// Checklists
let ticks = store.get('ticks', {}); if (!ticks || typeof ticks !== 'object') ticks = {}; let list = LISTS[0];
const done = () => list.items.filter((_, i) => ticks[list.id + i]).length, count = () => { $('ticked').textContent = `${done()} of ${list.items.length} checked`; };
function pick(id) {
  list = LISTS.find(l => l.id === id); document.querySelectorAll('#kinds button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === id)); $('list-name').textContent = list.name;
  $('items').replaceChildren(...list.items.map((t, i) => { const li = make('li'), l = make('label', '', 'tick'), c = make('input'); c.type = 'checkbox'; c.checked = !!ticks[list.id + i]; c.addEventListener('change', () => { ticks[list.id + i] = c.checked; store.set('ticks', ticks); count(); }); l.append(c, make('span', t)); li.append(l); return li; })); count(); $('copied').textContent = '';
}
$('kinds').addEventListener('click', e => { if (e.target.dataset.id) pick(e.target.dataset.id); });
$('copy-list').addEventListener('click', async () => { try { await navigator.clipboard.writeText(`## ${list.name}\n\n` + list.items.map((t, i) => `- [${ticks[list.id + i] ? 'x' : ' '}] ${t}`).join('\n') + '\n'); $('copied').textContent = 'Copied'; } catch { $('copied').textContent = 'The browser blocked copying.'; } });
$('clear-list').addEventListener('click', () => { list.items.forEach((_, i) => delete ticks[list.id + i]); store.set('ticks', ticks); pick(list.id); });

// Quiz: five questions a day, then more for practice
const day = dayOf(new Date()), today = daily(QUIZ, day); let set = today, at = 0, right = 0, last = store.get('daily', null);
function ask(focus) {
  const q = set[at]; $('q-count').textContent = `${set === today ? 'Today' : 'Practice'}: question ${at + 1} of ${set.length}`; $('q').textContent = q.q; $('why').replaceChildren(); $('next').hidden = true;
  $('options').replaceChildren(...q.o.map((t, i) => { const b = make('button', t); b.type = 'button'; b.addEventListener('click', () => {
    const ok = i === q.a; right += ok; [...$('options').children].forEach((x, n) => { x.disabled = true; if (n === q.a) x.classList.add('right'); else if (n === i) x.classList.add('wrong'); });
    $('why').append(make('b', ok ? 'Correct. ' : `Not quite. The answer is: ${q.o[q.a]}${/[.!?]$/.test(q.o[q.a]) ? '' : '.'} `), q.w); $('next').textContent = at + 1 < set.length ? 'Next question' : 'See my score'; $('next').hidden = false; $('next').focus({ preventScroll: true }); }); return b; }));
  if (focus) $('q').focus({ preventScroll: true });
}
function finish(focus) {
  const mine = set === today; if (mine && last?.day !== day) { last = { day, right, streak: streak(last, day) }; store.set('daily', last); }
  $('q-count').textContent = mine ? 'Today’s quiz is done' : 'Practice done'; $('q').textContent = `You got ${mine ? last.right : right} of ${set.length} right${mine ? ' today' : ''}.`; $('options').replaceChildren();
  $('why').textContent = `${mine && last.streak > 1 ? `That is ${last.streak} days in a row. ` : ''}Five new questions arrive tomorrow.`; $('next').textContent = 'Practise five more'; $('next').hidden = false; at = set.length; if (focus) $('q').focus({ preventScroll: true });
}
$('next').addEventListener('click', () => { if (at >= set.length) { set = extra(QUIZ, today, Date.now()); at = right = 0; return ask(true); } if (++at < set.length) ask(true); else finish(true); });
$('q-date').textContent = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
price(); log(); pick(LISTS[0].id); if (last?.day === day) finish(); else ask(); document.documentElement.dataset.ready = '1';
