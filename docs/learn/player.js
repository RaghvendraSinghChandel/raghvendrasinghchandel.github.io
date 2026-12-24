// Coding questions: runs the chosen solution and shows it one step at a time.
import { PROBLEMS, PATTERNS, lines, parse } from './problems.js';
const $ = id => document.getElementById(id), make = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
let p, steps = [], at = 0, lang = 'java', timer = null; try { lang = localStorage.getItem('lang') || lang; } catch { /* private window */ } if (!['java', 'python', 'javascript'].includes(lang)) lang = 'java';
const stop = () => { clearInterval(timer); timer = null; $('play').textContent = 'Play'; };
function code() { $('code').replaceChildren(...lines(p, lang).map(l => { const e = make('span', l.code || ' '); e.dataset.tags = l.tags.join(' '); return e; })); document.querySelectorAll('#langs [data-id]').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === lang)); }
function draw() {
  const s = steps[at], names = {}; for (const [n, i] of Object.entries(s.marks)) (names[i] ??= []).push(n);
  let first; for (const e of $('code').children) { const on = e.dataset.tags.split(' ').includes(s.tag); e.classList.toggle('on', on); if (on) first ??= e; } const box = $('code'); if (first && (first.offsetTop < box.scrollTop || first.offsetTop + 40 > box.scrollTop + box.clientHeight)) box.scrollTop = first.offsetTop - 40;
  $('where').textContent = `Step ${at + 1} of ${steps.length}`; $('note').textContent = s.note;
  $('cells').replaceChildren(...s.cells.map((c, i) => { const d = make('div', null, 'cell' + (s.on.includes(i) ? ' on' : s.done.includes(i) ? ' done' : '')); d.append(make('small', (names[i] || []).join(', ')), make('b', c === ' ' ? '␣' : c), make('small', i)); return d; }));
  $('vars').replaceChildren(...Object.entries(s.vars).map(([k, v]) => { const d = make('div'); d.append(make('dt', k), make('dd', String(v))); return d; }));
  $('slide').max = steps.length - 1; $('slide').value = at; $('slide').setAttribute('aria-valuetext', `Step ${at + 1}: ${s.note}`); $('back').disabled = at === 0; $('next').disabled = at === steps.length - 1; if (at === steps.length - 1) stop();
}
const go = n => { at = Math.max(0, Math.min(steps.length - 1, n)); draw(); };
function run() { stop(); $('err').textContent = ''; try { steps = p.run(...parse(p, [...$('inputs').querySelectorAll('input')].map(i => i.value))).steps; go(0); return true; } catch (e) { $('err').textContent = e.message; return false; } }
function open(id, focus) {
  p = PROBLEMS.find(x => x.id === id) || PROBLEMS[0]; $('which').value = p.id; $('p-name').textContent = p.name; $('p-ask').textContent = p.ask; $('fit').textContent = ''; document.querySelectorAll('#patterns button').forEach(b => { b.disabled = false; b.className = 'alt'; });
  $('inputs').replaceChildren(...p.input.map(f => { const l = make('label', f.label), i = make('input'); i.value = f.value; i.autocomplete = 'off'; i.spellcheck = false; i.autocapitalize = 'none'; l.append(i); return l; })); $('cost').textContent = p.cost; code(); run(); if (focus) { $('player').scrollIntoView(); $('p-name').focus({ preventScroll: true }); }
}
$('which').addEventListener('change', () => { open($('which').value); history.replaceState(null, '', '?q=' + p.id); });
$('patterns').addEventListener('click', e => { const id = e.target.dataset.id; if (!id) return; const ok = id === p.pattern; document.querySelectorAll('#patterns button').forEach(b => { if (ok) b.disabled = true; if (b.dataset.id === id) b.classList.add(ok ? 'right' : 'wrong'); }); $('fit').textContent = ok ? `Yes. ${p.idea}` : `Not this one. ${PATTERNS[id].name}: ${PATTERNS[id].when} Try another.`; });
$('run').addEventListener('submit', e => { e.preventDefault(); if (run() && innerWidth < 900) $('cells').scrollIntoView({ block: 'center' }); });
$('langs').addEventListener('click', e => { if (!e.target.dataset.id) return; lang = e.target.dataset.id; try { localStorage.setItem('lang', lang); } catch { /* private window */ } code(); draw(); });
$('copy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(lines(p, lang).map(l => l.code).join('\n') + '\n'); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copying blocked'; } setTimeout(() => { $('copy').textContent = 'Copy'; }, 1500); });
$('back').addEventListener('click', () => { stop(); go(at - 1); }); $('next').addEventListener('click', () => { stop(); go(at + 1); }); $('slide').addEventListener('input', () => { stop(); go(+$('slide').value); });
$('play').addEventListener('click', () => { if (timer) return stop(); if (at === steps.length - 1) go(0); $('play').textContent = 'Pause'; timer = setInterval(() => go(at + 1), 1400); });
document.addEventListener('click', e => { const id = e.target.dataset?.go; if (id) { open(id, true); history.replaceState(null, '', '?q=' + id); } });
document.querySelectorAll('.step').forEach(x => { x.hidden = false; }); $('player').hidden = false; open(new URLSearchParams(location.search).get('q')); document.documentElement.dataset.ready = '1';
