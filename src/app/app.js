// The app crawler's own page, served from the user's computer.
import { wire, download } from './view.js'; import { TOOLS, generate, className } from './code.js';
const $ = id => document.getElementById(id), TOKEN = location.hash.slice(1); let current = null, count = 0, all = [], timer;
const call = async (path, body) => { const r = await fetch(path, { method: body ? 'POST' : 'GET', headers: { 'X-Token': TOKEN, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }), j = await r.json(); if (j.error) throw new Error(j.error); return j; };
for (const o of [...$('tool-name').options]) if (!TOOLS[o.value].on.includes('android')) o.remove();
const draw = wire(() => current), unique = () => { const used = {}; return all.map(p => { const c = className(p.title); used[c] = (used[c] || 0) + 1; return used[c] > 1 ? c + used[c] : c; }); };
const option = (v, t) => { const o = document.createElement('option'); o.value = v; o.textContent = t; return o; };
async function pick() { const i = Number($('pages').value); current = { ...await call('/page?i=' + i), cls: unique()[i] }; $('info').textContent = `${current.url} · ${current.items.length} elements`; draw(); }
async function apps() { $('app').replaceChildren(); $('err').textContent = ''; if (!$('device').value) return; try { const a = await call('/apps?serial=' + encodeURIComponent($('device').value)), g = (n, l) => { const x = document.createElement('optgroup'); x.label = n; x.append(...l.map(p => option(p, p))); return x; }; $('app').append(g('Installed apps', a.mine), g('Built-in apps', a.system)); if ([...a.mine, ...a.system].includes(a.open)) $('app').value = a.open; } catch (e) { $('err').textContent = e.message; } }
async function devices() { try { const { devices: d } = await call('/devices'); $('device').replaceChildren(...d.map(x => option(x.serial, x.name + (x.state === 'device' ? '' : ' (allow USB debugging on the phone)')))); $('none').hidden = d.length > 0; await apps(); } catch (e) { $('err').textContent = e.message; } }
async function poll() {
  clearTimeout(timer); let s; try { s = await call('/state'); } catch (e) { $('state').textContent = e.message === 'Failed to fetch' ? 'The crawler program has stopped. Start it again in the terminal.' : e.message; return; }
  if (s.phase === 'idle') return; all = s.pages; $('state').textContent = `${s.message} ${s.pages.length} ${s.pages.length === 1 ? 'screen' : 'screens'} read${s.phase === 'done' ? '.' : `, ${s.waiting} buttons to try.`}`;
  $('go').disabled = s.phase !== 'done'; $('stop').hidden = s.phase === 'done';
  const L = s.login; if (L && $('login').hidden) { $('where').textContent = L.app; $('bad').textContent = L.failed; $('login').hidden = false; $('user').focus(); } if (!L) $('login').hidden = true;
  if (s.pages.length < count) { count = 0; $('pages').replaceChildren(); }
  for (; count < s.pages.length; count++) { const p = s.pages[count]; $('pages').append(option(count, '')); if (!count) await pick(); } s.pages.forEach((p, i) => { $('pages').options[i].textContent = `${p.title} — ${p.url} (${p.n})`; });
  if (s.phase === 'done' && count) await pick(); $('result').hidden = !count; const notes = [...s.failed.map(x => ['Not finished', x]), ...s.skipped.map(x => ['Not tapped', x])]; $('notes').hidden = !notes.length; $('notecount').textContent = `Not tried (${notes.length})`; $('notelist').replaceChildren(...notes.slice(0, 300).map(([k, x]) => { const li = document.createElement('li'); li.textContent = `${k}: ${x.url} (${x.why})`; return li; }));
  if (s.phase !== 'done') timer = setTimeout(poll, 1000);
}
$('device').addEventListener('change', apps); $('refresh').addEventListener('click', devices);
$('tool').addEventListener('submit', async e => { e.preventDefault(); $('err').textContent = ''; try { await call('/start', { serial: $('device').value, pkg: $('app').value, max: $('max').value }); current = null; count = 0; $('pages').replaceChildren(); $('result').hidden = true; poll(); } catch (x) { $('err').textContent = x.message; } });
const answer = async b => { $('login').hidden = true; $('pass').value = ''; try { await call('/login', b); } catch (x) { $('err').textContent = x.message; } setTimeout(poll, 300); };
$('login').addEventListener('submit', e => { e.preventDefault(); if (!$('user').value || !$('pass').value) { $('bad').textContent = 'Enter the username and the password.'; return; } answer({ action: 'fill', user: $('user').value, pass: $('pass').value }); });
$('manual').addEventListener('click', () => answer({ action: 'manual' })); $('skip').addEventListener('click', () => answer({ action: 'skip' }));
$('stop').addEventListener('click', async () => { $('login').hidden = true; await call('/stop', {}); poll(); }); $('pages').addEventListener('change', pick);
$('every').addEventListener('click', async () => { const t = $('tool-name').value, c = unique(), out = []; for (let i = 0; i < all.length; i++) { const p = { ...await call('/page?i=' + i), cls: c[i] }; out.push(`${t === 'python' ? '#' : '//'} ===== ${c[i]}.${TOOLS[t].ext} =====\n${generate(t, p, $('style').value)}`); } download(`all-screens.${t}.txt`, out.join('\n')); });
await devices(); poll(); document.documentElement.dataset.ready = '1';
