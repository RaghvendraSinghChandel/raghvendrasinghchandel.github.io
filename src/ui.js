import * as L from './logic.js';
const $ = id => document.getElementById(id);
const out = $('out'), err = $('err');
let result = '';
const el = (tag, text) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; };
function table(head, rows) {
  const t = el('table'), h = el('tr'); head.forEach(x => h.append(el('th', x)));
  const th = el('thead'); th.append(h); const tb = el('tbody');
  rows.forEach(r => { const tr = el('tr'); r.forEach(x => tr.append(el('td', x))); tb.append(tr); });
  t.append(th, tb); const box = el('div'); box.className = 'scroll'; box.tabIndex = 0; box.append(t); return box;
}
const show = (text, ...nodes) => { result = text; out.replaceChildren(...nodes); $('actions').hidden = !text; };
const note = text => { const p = el('p', text); p.className = 'note'; return p; };
const num = id => $(id).value.trim() === '' ? NaN : Number($(id).value);
const json = (id, name) => { try { return JSON.parse($(id).value); } catch (e) { throw new Error(`${name} is not valid JSON. ${e.message}`); } };
const brief = v => v === undefined ? '' : JSON.stringify(v).slice(0, 200);
const run = {
  boundary() {
    const r = L.boundaryValues(num('min'), num('max'), num('step'));
    const rows = r.map(x => [x.value, x.why, x.expected]), head = ['Value', 'Why test it', 'Expected'];
    show(L.toCsv([head, ...rows]), table(head, rows));
  },
  pairwise() {
    const p = L.parseParams($('params').value), rows = L.pairwise(p);
    const all = p.reduce((n, x) => n * x.values.length, 1), head = ['#', ...p.map(x => x.name)];
    const body = rows.map((r, i) => [i + 1, ...r]);
    show(L.toCsv([head, ...body]), note(`${rows.length} tests cover every pair. Testing every combination would take ${all.toLocaleString('en')}.`), table(head, body));
  },
  json() {
    const d = L.compareJson(json('a', 'A'), json('b', 'B')), head = ['Path', 'Difference', 'A', 'B'];
    if (!d.length) return show('', note('No differences. A and B hold the same data.'));
    const rows = d.map(x => [x.path, x.kind, brief(x.a), brief(x.b)]);
    show(L.toCsv([head, ...rows]), note(`${d.length} ${d.length === 1 ? 'difference' : 'differences'}`), table(head, rows));
  },
  data() {
    const rows = L.testPeople(num('count'), num('seed') || 0);
    show(L.toCsv(rows), note(rows.length > 21 ? `Showing the first 20 of ${rows.length - 1} rows. Copy and download include them all.` : `${rows.length - 1} rows`), table(rows[0], rows.slice(1, 21)));
  },
  text() {
    const t = L.counterText(num('len')), pre = el('pre', t.length > 2000 ? t.slice(0, 2000) + '…' : t);
    show(t, note(`${t.length.toLocaleString('en')} characters`), pre);
  },
  bug() {
    const f = Object.fromEntries(['title', 'severity', 'where', 'often', 'steps', 'expected', 'actual'].map(k => [k, $(k).value]));
    const t = L.bugReport(f); show(t, el('pre', t));
  },
};
const form = $('tool');
form.addEventListener('submit', e => {
  e.preventDefault(); err.textContent = '';
  try { run[form.dataset.tool](); } catch (x) { show(''); err.textContent = x.message; }
});
$('copy').addEventListener('click', async () => {
  let ok = true; try { await navigator.clipboard.writeText(result); } catch { ok = false; }
  $('copy').textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(() => { $('copy').textContent = 'Copy'; }, 1500);
});
$('save').addEventListener('click', () => {
  const a = el('a'); a.href = URL.createObjectURL(new Blob([(form.dataset.ext === 'csv' ? '\ufeff' : '') + result], { type: 'text/plain;charset=utf-8' }));
  a.download = `${form.dataset.tool}.${form.dataset.ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
if ($('count-in')) {
  const upd = () => { const s = L.textStats($('count-in').value); $('stats').textContent = `${s.characters} characters, ${s.bytes} bytes in UTF-8, ${s.words} words, ${s.lines} lines`; };
  $('count-in').addEventListener('input', upd); upd();
}
