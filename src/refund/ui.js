import * as L from './logic.js';
const lang = document.documentElement.lang, { default: t } = await import(`./lang/${lang}.js`), $ = id => document.getElementById(id);
const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
$('date').max = $('complained').max = today;
const relabel = () => { $('date-label').textContent = t.dates[L.DATE_LABEL[$('kind').selectedIndex]]; }; $('kind').addEventListener('change', relabel); relabel();
$('tool').addEventListener('submit', e => {
  e.preventDefault(); $('err').textContent = ''; $('result').hidden = true;
  const f = Object.fromEntries(['kind', 'company', 'amount', 'date', 'complained', 'ref', 'what', 'name'].map(k => [k, $(k).value]));
  try { L.check(f, today, t); } catch (x) { $('err').textContent = x.message; return; }
  $('letter').value = L.letter(f, today, t, lang);
  const c = L.compensation(f, today); $('comp').hidden = !c; $('comp').textContent = L.fill(t.comp, { comp: L.money(c) });
  $('steps').replaceChildren(...L.steps(f, today, t, lang).map(s => {
    const li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('p'); b.textContent = s.title; p.textContent = s.text + ' ';
    if (s.url) { const a = document.createElement('a'); a.href = s.url; a.textContent = s.label; p.append(a); }
    li.append(b, p); return li;
  }));
  $('result').hidden = false; $('result').focus();
});
$('copy').addEventListener('click', async () => {
  let ok = true; try { await navigator.clipboard.writeText($('letter').value); } catch { ok = false; }
  $('copy').textContent = ok ? t.copied : t.copyFail; setTimeout(() => { $('copy').textContent = t.copy; }, 1500);
});
$('mail').addEventListener('click', () => {
  const [first, ...rest] = $('letter').value.split('\n'); const i = first.indexOf(':');
  location.href = `mailto:?subject=${encodeURIComponent(first.slice(i + 1).trim())}&body=${encodeURIComponent(rest.join('\r\n').trim())}`;
});
document.documentElement.dataset.ready = '1';
