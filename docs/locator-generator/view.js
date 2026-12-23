// Shared by the website and the crawler's own page: tool picker, code box, copy and download.
import { TOOLS, generate } from './code.js';
const $ = id => document.getElementById(id);
export const RESULT = `<div class="row"><label>Tool<select id="tool-name">${Object.entries(TOOLS).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('')}</select></label><label>Show as<select id="style"><option value="class">Page class</option><option value="list">List of locators</option></select></label></div><pre id="code" tabindex="0"></pre><div class="bar"><button type="button" class="alt" id="copy">Copy</button><button type="button" class="alt" id="save">Download</button></div>`;
export function wire(current) {
  const text = () => { const p = current(); return p ? generate($('tool-name').value, p, $('style').value) : ''; }, draw = () => { $('code').textContent = text(); };
  $('tool-name').addEventListener('change', draw); $('style').addEventListener('change', draw);
  $('copy').addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(text()); } catch { ok = false; } $('copy').textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(() => { $('copy').textContent = 'Copy'; }, 1500); });
  $('save').addEventListener('click', () => download(`${current().cls}.${TOOLS[$('tool-name').value].ext}`, text()));
  return draw;
}
export function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
