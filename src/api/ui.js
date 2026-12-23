import { analyze, fixAll, applyFixes } from './curl.js';
import { parseJson, pretty } from './json.js';
const $ = id => document.getElementById(id), box = $('curl'), HELPER = 'http://127.0.0.1:8799';
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
let now, before = null, res = null, view = 'tree', running = null;
const btn = (text, f) => { const b = el('button', text, 'alt'); b.type = 'button'; b.addEventListener('click', f); return b; };
function change(text) { before = box.value; box.value = text; check(); }
function check() {
  now = analyze(box.value); const errs = now.issues.filter(x => x.level === 'error'), auto = errs.filter(x => x.text !== undefined);
  $('undo').hidden = before === null; $('fix').hidden = !auto.length || !box.value.trim(); $('send').disabled = !now.request && !running;
  const r = now.request;
  $('state').textContent = r ? `Ready: ${r.method} ${r.url}` : box.value.trim() ? `${errs.length} ${errs.length === 1 ? 'error' : 'errors'} to fix` : 'Paste a curl command.';
  $('issues').replaceChildren(...(box.value.trim() ? now.issues : []).map(x => {
    const s = box.value, at = Math.min(x.at ?? x.from, s.length), a = s.lastIndexOf('\n', at - 1) + 1, z = s.indexOf('\n', at) < 0 ? s.length : s.indexOf('\n', at), to = Math.min(Math.max(x.at === undefined ? x.to : at + 1, at), z);
    const li = el('li', undefined, x.level), code = el('code'), cut = Math.max(a, at - 40);
    li.append(el('b', `${x.level === 'error' ? 'Error' : 'Note'}, line ${s.slice(0, at).split('\n').length}, column ${at - a + 1}: `), x.msg);
    code.append((cut > a ? '…' : '') + s.slice(cut, at), el('mark', s.slice(at, Math.min(to, at + 80)) || '▲'), s.slice(Math.min(to, at + 80), Math.min(z, Math.min(to, at + 80) + 40))); li.append(code);
    if (x.text !== undefined) li.append(btn('Fix this', () => change(applyFixes(box.value, [x]))));
    return li;
  }));
}
const size = n => n < 1024 ? `${n} bytes` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`;
const viaHelper = async r => {
  const x = await fetch(HELPER + '/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r), signal: running.signal }), j = await x.json();
  if (j.error) throw Object.assign(new Error(j.error), { said: true });
  return { ...j, bytes: Uint8Array.from(atob(j.body), c => c.charCodeAt(0)), via: 'through the helper' };
};
const helperOn = async () => { try { return (await (await fetch(HELPER + '/ping', { signal: AbortSignal.timeout(20000) })).json()).helper === 1; } catch { return false; } };
const direct = async r => {
  const x = await fetch(r.url, { method: r.method, headers: r.headers, body: r.body ?? undefined, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: running.signal });
  return { status: x.status, statusText: x.statusText, headers: [...x.headers], url: x.url, redirected: x.redirected, bytes: new Uint8Array(await x.arrayBuffer()), via: 'directly from the browser' };
};
const FORBIDDEN = /^(cookie|user-agent|host|origin|referer|content-length|connection|accept-encoding|date|expect|te|trailer|transfer-encoding|upgrade|via|proxy-.*|sec-.*)$/i;
let useHelper = false;
async function run() {
  if (running) return running.abort('stop');
  check(); const r = now.request; if (!r) return;
  running = new AbortController(); const mine = running, limit = r.timeout || 60000, timer = setTimeout(() => mine.abort('time'), limit), t0 = performance.now();
  $('send').textContent = 'Stop'; $('send').disabled = false; $('response').hidden = $('blocked').hidden = true; $('state').textContent = 'Waiting for the response…';
  const fail = (why, help) => { $('why').textContent = why; $('blocked').hidden = !help; $('state').textContent = help ? 'No response. See below.' : why; if (help) $('blocked').focus(); };
  const dropped = r.headers.map(h => h[0]).filter(h => FORBIDDEN.test(h));
  try {
    let x;
    if (useHelper) { try { x = await viaHelper(r); } catch (e) { if (e.said || mine.signal.aborted) throw e; useHelper = false; } }
    if (!x) {
      if (r.body !== null && /^(GET|HEAD)$/.test(r.method)) { if (await helperOn()) { useHelper = true; x = await viaHelper(r); } else return fail(`A browser can’t send a body with ${r.method}.`, true); }
      else try { x = await direct(r); } catch (e) {
        if (mine.signal.aborted) throw e;
        // GET is safe to repeat. For anything else the API may have acted already, so the person decides.
        if (await helperOn()) { useHelper = true; if (r.method === 'GET') x = await viaHelper(r); else return fail(`The browser was not allowed to read the response, but the helper is now connected. The API may already have carried out this ${r.method}, so check before you press Run again.`, false); }
        else return fail(r.url.startsWith('http:') && location.protocol === 'https:' ? 'This page is secure, and browsers don’t let a secure page call an http:// address. Try https://, or use the helper.' : 'The API may not allow web pages to read it (CORS), the address may be wrong, or you may be offline. The browser doesn’t say which.' + (r.method === 'GET' ? '' : ` The API may still have carried out this ${r.method}, so check before you send it again.`), true);
      }
    }
    x.ms = Math.round(performance.now() - t0); x.dropped = x.via.startsWith('directly') ? dropped : []; show(x); $('state').textContent = `Done: ${r.method} ${r.url}`;
  } catch (e) { fail(mine.signal.reason === 'stop' ? 'Stopped. The API may already have received the request.' : mine.signal.reason === 'time' ? `No response in ${limit / 1000} seconds.` : e.message, false); }
  finally { clearTimeout(timer); running = null; $('send').textContent = 'Run'; $('send').disabled = !now.request; }
}
function show(x) {
  res = x; const type = (x.headers || []).find(h => h[0].toLowerCase() === 'content-type')?.[1] || '';
  try { x.text = new TextDecoder(/charset=["']?([\w-]+)/i.exec(type)?.[1] || 'utf-8', { fatal: true }).decode(x.bytes); } catch { x.text = null; }
  x.node = null; let note = '';
  if (x.text === null) note = 'This response is a file, not text. Use Download to save it.';
  else if (!x.text.trim()) note = 'The response has no body.';
  else if (/json/i.test(type) || /^\s*[{["\d]/.test(x.text)) {
    try { const j = parseJson(x.text); if (!j.issues.length) x.node = j.node; else { const p = j.issues[0].from, up = x.text.slice(0, p); note = `This response is not valid JSON. Line ${up.split('\n').length}, column ${p - up.lastIndexOf('\n')}: ${j.issues[0].msg}`; } } catch { note = 'This JSON is nested too deeply to show as a tree.'; }
  } else note = 'This response is not JSON, so there is no tree.';
  $('jsonbad').textContent = [note, x.dropped?.length ? `The browser did not send: ${x.dropped.join(', ')}. Use the helper if the API needs them.` : ''].filter(Boolean).join(' ');
  $('summary').textContent = x.status ? `${x.status} ${x.statusText || ''}`.trim() + ` · ${x.ms} ms · ${size(x.bytes.length)} · sent ${x.via}` + (x.redirected ? ` · redirected to ${x.url}` : '') : size(x.bytes.length);
  $('summary').className = x.status >= 400 ? 'fail' : '';
  view = x.node ? 'tree' : x.text ? 'raw' : 'headers'; $('response').hidden = false; $('blocked').hidden = true; draw(); $('response').focus();
}
const step = k => typeof k === 'number' ? `[${k}]` : /^[A-Za-z_$][\w$]*$/.test(k) ? '.' + k : `[${JSON.stringify(k)}]`;
function branch(key, n, path) {
  const name = el('button', key === null ? 'response' : String(key), 'key'); name.type = 'button';
  name.addEventListener('click', async e => { e.preventDefault(); let ok = true; try { await navigator.clipboard.writeText(path); } catch { ok = false; } $('path').textContent = ok ? `Copied ${path}` : path; });
  if (!n.items) { const d = el('div', undefined, 'leaf'); d.append(name, ': ', el('span', n.t === 'string' ? JSON.stringify(n.v) : n.raw, n.t)); return d; }
  const d = el('details'), s = el('summary'), c = n.items.length; s.append(name, el('span', n.t === 'object' ? ` {} ${c} ${c === 1 ? 'field' : 'fields'}` : ` [] ${c} ${c === 1 ? 'item' : 'items'}`, 'note')); d.append(s);
  let made = 0; const more = () => { const part = n.items.slice(made, made + 200).map((x, i) => n.t === 'object' ? branch(x[0], x[1], path + step(x[0])) : branch(made + i, x, path + step(made + i))); made += part.length; d.append(...part); if (made < c) { const b = btn(`Show more (${c - made} left)`, () => { b.remove(); more(); }); d.append(b); } };
  d.fill = () => { if (!made && c) more(); }; d.addEventListener('toggle', () => { if (d.open) d.fill(); });
  return d;
}
function openAll() { // breadth first, with a limit so a huge response can't freeze the page
  let q = [...$('view').querySelectorAll('details')], n = 0;
  while (q.length && n < 1500) { const d = q.shift(); d.fill(); d.open = true; n++; for (const c of d.children) if (c.tagName === 'DETAILS' && !q.includes(c)) q.push(c); }
  $('path').textContent = q.length ? 'This response is large, so only the first 1,500 levels were opened.' : '';
}
const content = () => view === 'raw' ? res.text : view === 'headers' ? (res.headers || []).map(h => h.join(': ')).join('\n') : res.node ? pretty(res.node) : res.text;
function draw() {
  for (const b of document.querySelectorAll('[data-view]')) { b.setAttribute('aria-pressed', b.dataset.view === view); b.disabled = /tree|json/.test(b.dataset.view) ? !res.node : b.dataset.view === 'raw' ? !res.text : !res.headers; }
  $('treebar').hidden = view !== 'tree'; $('path').textContent = 'Select a name to copy its path.';
  if (view === 'tree') { const b = branch(null, res.node, '$'); b.id = 'tree'; if (b.fill) { b.fill(); b.open = true; for (const c of b.children) if (c.fill && res.node.items.length < 20) { c.fill(); c.open = true; } } $('view').replaceChildren(b); return; }
  const t = content() || ''; $('view').replaceChildren(el('pre', t.length > 500000 ? t.slice(0, 500000) + '\n… Download to see the rest.' : t));
}
box.addEventListener('input', () => { before = null; check(); });
$('tool').addEventListener('submit', e => { e.preventDefault(); run(); });
$('fix').addEventListener('click', () => { change(fixAll(box.value)); box.focus(); });
$('undo').addEventListener('click', () => { box.value = before; before = null; check(); });
$('broken').addEventListener('click', e => change(e.target.dataset.text));
for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => { view = b.dataset.view; draw(); });
$('open').addEventListener('click', openAll); $('close').addEventListener('click', () => { for (const d of $('view').querySelectorAll('details')) d.open = d.id === 'tree'; });
$('copy').addEventListener('click', async e => { let ok = true; try { await navigator.clipboard.writeText(content() || ''); } catch { ok = false; } e.target.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(() => { e.target.textContent = 'Copy'; }, 1500); });
$('save').addEventListener('click', () => { const a = el('a'), raw = view === 'raw' || res.text === null; a.href = URL.createObjectURL(new Blob([raw ? res.bytes : content() || ''])); a.download = raw && res.text === null ? 'response.bin' : /tree|json/.test(view) ? 'response.json' : 'response.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
$('view-given').addEventListener('click', () => { if ($('given').value.trim()) show({ bytes: new TextEncoder().encode($('given').value) }); });
check(); document.documentElement.dataset.ready = '1';
