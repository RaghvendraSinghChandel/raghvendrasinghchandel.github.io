import { encode, toSvg, EDGE } from './qr.js';
import { CONTENT } from './content.js';
const t = (await import(`./lang/${document.documentElement.lang}.js`)).default;
const $ = id => document.getElementById(id), form = $('tool'), type = $('type'), canvas = $('qr');
let modules;
function pick() { for (const s of form.querySelectorAll('fieldset')) { s.hidden = s.disabled = s.dataset.type !== type.value; } }
function draw() {
  const n = modules.length + EDGE * 2, s = Math.ceil(1000 / n), g = canvas.getContext('2d');
  canvas.width = canvas.height = n * s; g.fillStyle = '#fff'; g.fillRect(0, 0, n * s, n * s); g.fillStyle = '#000';
  modules.forEach((r, y) => r.forEach((on, x) => { if (on) g.fillRect((x + EDGE) * s, (y + EDGE) * s, s, s); }));
}
// Runs on every change, so the picture never shows old details. Errors appear only after the button is pressed.
function make(loud) {
  $('err').textContent = '';
  try {
    const text = CONTENT[type.value](Object.fromEntries(new FormData(form))), q = encode(text);
    modules = q.modules; draw(); $('payload').textContent = text; $('dense').hidden = q.version < 16; $('result').hidden = false;
    if (loud) $('result').scrollIntoView({ block: 'nearest' });
  } catch (e) { $('result').hidden = true; if (loud) $('err').textContent = t.err[e.message] || e.message; }
}
const save = (blob, ext) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `qr-${type.value}.${ext}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
type.addEventListener('change', () => { pick(); make(); });
form.addEventListener('input', e => { if (e.target !== type) make(); });
form.addEventListener('submit', e => { e.preventDefault(); make(true); });
$('png').addEventListener('click', () => canvas.toBlob(b => save(b, 'png')));
$('svg').addEventListener('click', () => save(new Blob([toSvg(modules)], { type: 'image/svg+xml' }), 'svg'));
const fromHash = () => { const h = location.hash.slice(1); if (Object.hasOwn(CONTENT, h)) { type.value = h; pick(); make(); } };
addEventListener('hashchange', fromHash); pick(); fromHash(); make();
document.documentElement.dataset.ready = '1';
