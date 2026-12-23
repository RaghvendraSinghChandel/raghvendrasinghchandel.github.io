import * as L from './logic.js';
const $ = id => document.getElementById(id), lang = document.documentElement.lang, hi = lang === 'hi';
const now = new Date(), today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
$('date').max = $('complained').max = today;
const labels = JSON.parse($('labels').textContent);
const relabel = () => { $('date-label').textContent = labels[$('kind').value]; }; $('kind').addEventListener('change', relabel); relabel();
let text = '';
$('tool').addEventListener('submit', e => {
  e.preventDefault(); $('err').textContent = ''; $('result').hidden = true;
  const f = Object.fromEntries(['kind', 'company', 'amount', 'date', 'complained', 'ref', 'what', 'name'].map(k => [k, $(k).value]));
  try { L.check(f, today, lang); } catch (x) { $('err').textContent = x.message; return; }
  text = L.letter(f, today, lang); $('letter').value = text;
  const c = L.compensation(f, today); $('comp').hidden = !c;
  $('comp').textContent = hi ? `देरी का मुआवज़ा: अंदाज़न ${L.money(c)} (₹100 रोज़, आज तक)। यह तभी लागू है जब भुगतान फ़ेल हुआ था।` : `Compensation for the delay: about ${L.money(c)} (₹100 a day, up to today). This applies only if the payment failed.`;
  $('steps').replaceChildren(...L.steps(f, today, lang).map(s => {
    const li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('p'); b.textContent = s.title; p.textContent = s.text + ' ';
    if (s.url) { const a = document.createElement('a'); a.href = s.url; a.textContent = s.label; p.append(a); }
    li.append(b, p); return li;
  }));
  $('result').hidden = false; $('result').focus();
});
$('copy').addEventListener('click', async () => {
  let ok = true; try { await navigator.clipboard.writeText($('letter').value); } catch { ok = false; }
  const old = $('copy').dataset.label; $('copy').textContent = ok ? (hi ? 'कॉपी हो गया' : 'Copied') : (hi ? 'कॉपी नहीं हुआ' : 'Copy failed'); setTimeout(() => { $('copy').textContent = old; }, 1500);
});
$('mail').addEventListener('click', () => {
  const [first, ...rest] = $('letter').value.split('\n'); const i = first.indexOf(':');
  location.href = `mailto:?subject=${encodeURIComponent(first.slice(i + 1).trim())}&body=${encodeURIComponent(rest.join('\r\n').trim())}`;
});
