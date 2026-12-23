// The crawler's own page, served from the user's computer.
import { wire, download } from './view.js'; import { TOOLS, generate, className } from './code.js';
const $ = id => document.getElementById(id), TOKEN = location.hash.slice(1); let current = null, count = 0, all = [], timer;
const call = async (path, body) => { const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { 'X-Token': TOKEN, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }), j = await r.json(); if (j.error) throw new Error(j.error); return j; };
const draw = wire(() => current), unique = () => { const used = {}; return all.map(p => { const c = className(p.url); used[c] = (used[c] || 0) + 1; return used[c] > 1 ? c + used[c] : c; }); };
async function pick() { const i = Number($('pages').value); current = { ...await call('/page?i=' + i), cls: unique()[i] }; const n = current.items.filter(x => !x.checked).length; $('info').textContent = `${current.url} · ${current.items.length} elements` + (n ? ` · ${n} could not be confirmed in Playwright` : ''); draw(); }
async function poll() {
  clearTimeout(timer); let s; try { s = await call('/state'); } catch (e) { $('state').textContent = e.message === 'Failed to fetch' ? 'The crawler program has stopped. Start it again in the terminal.' : e.message; return; }
  if (s.phase === 'idle') return; all = s.pages; $('state').textContent = `${s.message} ${s.pages.length} ${s.pages.length === 1 ? 'page' : 'pages'} read${s.phase === 'done' ? '.' : `, ${s.waiting} waiting.`}`;
  $('go').disabled = s.phase !== 'done'; $('stop').hidden = s.phase === 'done';
  const L = s.login; if (L && $('login').hidden) { $('where').textContent = L.origin; $('unsafe').hidden = L.secure; $('manual').hidden = !L.window; $('bad').textContent = L.failed; $('login').hidden = false; $('user').focus(); } if (!L) $('login').hidden = true;
  if (s.pages.length < count) { count = 0; $('pages').replaceChildren(); }
  for (; count < s.pages.length; count++) { const p = s.pages[count], u = new URL(p.url), o = document.createElement('option'); o.value = count; o.textContent = `${u.pathname}${u.search}${u.hash} — ${p.title.slice(0, 60)} (${p.n})`; $('pages').append(o); if (!count) await pick(); }
  $('result').hidden = !count; const notes = [...s.failed.map(x => ['Could not open', x]), ...s.skipped.map(x => ['Skipped', x])]; $('notes').hidden = !notes.length; $('notecount').textContent = `Pages not read (${notes.length})`; $('notelist').replaceChildren(...notes.slice(0, 300).map(([k, x]) => { const li = document.createElement('li'); li.textContent = `${k}: ${x.url} (${x.why})`; return li; }));
  if (s.phase !== 'done') timer = setTimeout(poll, 700);
}
$('tool').addEventListener('submit', async e => { e.preventDefault(); $('err').textContent = ''; try { await call('/start', { url: $('url').value, max: $('max').value, hidden: $('hide').checked, ignoreRobots: $('mine').checked }); current = null; count = 0; $('pages').replaceChildren(); $('result').hidden = true; poll(); } catch (x) { $('err').textContent = x.message; } });
const answer = async b => { $('login').hidden = true; $('pass').value = ''; try { await call('/login', b); } catch (x) { $('err').textContent = x.message; } setTimeout(poll, 300); };
$('login').addEventListener('submit', e => { e.preventDefault(); if (!$('user').value || !$('pass').value) { $('bad').textContent = 'Enter the username and the password.'; return; } answer({ action: 'fill', user: $('user').value, pass: $('pass').value }); });
$('manual').addEventListener('click', () => answer({ action: 'manual' })); $('skip').addEventListener('click', () => answer({ action: 'skip' }));
$('stop').addEventListener('click', async () => { $('login').hidden = true; await call('/stop', {}); poll(); }); $('pages').addEventListener('change', pick);
$('every').addEventListener('click', async () => { const t = $('tool-name').value, c = unique(), out = []; for (let i = 0; i < all.length; i++) { const p = { ...await call('/page?i=' + i), cls: c[i] }, m = t === 'python' ? '#' : '//'; out.push(`${m} ===== ${c[i]}.${TOOLS[t].ext} =====\n${generate(t, p, $('style').value)}`); } download(`all-pages.${t}.txt`, out.join('\n')); });
poll(); document.documentElement.dataset.ready = '1';
