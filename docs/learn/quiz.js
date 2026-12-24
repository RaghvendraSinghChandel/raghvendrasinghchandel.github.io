// Automation interview questions: filter by level, search, tick what you can answer.
const $ = id => document.getElementById(id), all = [...document.querySelectorAll('.qa')]; let level = 'all', known = {}; try { known = JSON.parse(localStorage.getItem('known')) || {}; } catch { /* start empty */ }
const shown = () => all.filter(d => !d.hidden), text = () => { $('open').textContent = shown().some(d => !d.open) ? 'Open all answers' : 'Close all answers'; };
function draw() {
  const words = $('find').value.trim().toLowerCase().split(/\s+/).filter(Boolean); all.forEach(d => { d.hidden = !((level === 'all' || d.id.startsWith(level + '-')) && words.every(w => d.textContent.toLowerCase().includes(w))); });
  document.querySelectorAll('.level').forEach(s => { s.hidden = !s.querySelector('.qa:not([hidden])'); }); document.querySelectorAll('#levels button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === level)); $('nothing').hidden = shown().length > 0; count(); text();
}
function count() { const s = shown(); $('known').textContent = `You can answer ${s.filter(d => known[d.id]).length} of ${s.length}`; }
for (const d of all) { const l = document.createElement('label'), c = document.createElement('input'); l.className = 'tick'; c.type = 'checkbox'; c.checked = !!known[d.id]; d.classList.toggle('known', c.checked); l.append(c, 'I can answer this'); d.append(l); d.addEventListener('toggle', text); c.addEventListener('change', () => { known[d.id] = c.checked; d.classList.toggle('known', c.checked); try { localStorage.setItem('known', JSON.stringify(known)); } catch { /* private window */ } count(); }); }
$('levels').addEventListener('click', e => { if (e.target.dataset.id) { level = e.target.dataset.id; draw(); } }); $('find').addEventListener('input', draw);
$('open').addEventListener('click', () => { const open = shown().some(d => !d.open); shown().forEach(d => { d.open = open; }); });
$('random').addEventListener('click', () => { const s = shown(), left = s.filter(d => !known[d.id]), from = left.length ? left : s; if (!from.length) return; const d = from[Math.floor(Math.random() * from.length)]; d.open = false; d.scrollIntoView({ block: 'center' }); d.querySelector('summary').focus({ preventScroll: true }); });
$('levels').hidden = $('tools').hidden = false; draw(); document.documentElement.dataset.ready = '1';
