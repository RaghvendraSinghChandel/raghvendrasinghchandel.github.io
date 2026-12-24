import { RUN } from './project.js'; import { LESSONS } from './lessons.js'; import { makeWorld, run } from './mini.js';
const $ = id => document.getElementById(id), all = (s, r = document) => [...r.querySelectorAll(s)];
// Project explorer
const files = all('.file'), links = all('[data-file]'); let step = -1;
const lineOf = (f, text) => all('.src span', f).find(s => s.textContent.includes(text));
function light(f, text, scroll = true) { all('.src .on', f).forEach(s => s.classList.remove('on')); all('.notes button', f).forEach(b => b.setAttribute('aria-pressed', b.dataset.find === text)); const s = lineOf(f, text); if (!s) return; s.classList.add('on'); const p = s.parentElement; if (scroll) p.scrollTop = s.offsetTop - p.clientHeight / 3; }
function openFile(path, text) { for (const f of files) f.hidden = f.dataset.path !== path; for (const a of links) a.dataset.file === path ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); const f = files.find(x => x.dataset.path === path); light(f, text ?? all('.notes button', f)[0].dataset.find); }
for (const li of all('.notes li')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'note-btn'; b.dataset.find = li.dataset.find; b.append(...li.childNodes); li.append(b); b.onclick = () => light(li.closest('.file'), b.dataset.find); }
for (const a of links) a.onclick = e => { e.preventDefault(); tour(-1); openFile(a.dataset.file); };
function tour(n) { step = n; $('tour').hidden = n < 0; $('project').classList.toggle('touring', n >= 0); $('t-open').hidden = n >= 0; if (n < 0) return; const [f, t, say] = RUN[n]; $('t-text').textContent = `${n + 1} of ${RUN.length}. ${say}`; $('t-back').disabled = !n; $('t-next').disabled = n === RUN.length - 1; openFile(f, t); }
$('t-start').onclick = () => { tour(0); $('t-next').focus(); }; $('t-back').onclick = () => tour(step - 1); $('t-next').onclick = () => tour(step + 1); $('t-end').onclick = () => { tour(-1); $('t-start').focus(); };
$('t-open').hidden = false; openFile('playwright.config.ts');
// Practice window
const code = $('code'), gutter = $('gutter'), base = new URL('/playwright-guide/', location.href); let lesson, turn = 0, edits = {};
$('lab').hidden = false;
const numbers = (on = 0, kind = 'on') => { const n = code.value.split('\n').length; gutter.replaceChildren(...Array.from({ length: n }, (_, i) => { const s = document.createElement('span'); s.textContent = i + 1; if (i + 1 === on) s.className = kind; return s; })); code.style.height = Math.min(Math.max(n, 6), 16) * 24 + 40 + 'px'; gutter.scrollTop = code.scrollTop; };
const verdict = (t, k = '') => { $('verdict').textContent = t; $('verdict').className = k; };
const stop = () => { turn++; $('run').textContent = 'Run'; };
function choose(id, focus) { stop(); lesson = LESSONS.find(l => l.id === id) ?? LESSONS[0]; for (const b of all('#l-groups button')) b.setAttribute('aria-pressed', b.dataset.id === lesson.id); $('l-name').textContent = lesson.name; $('l-what').textContent = lesson.what; $('task').textContent = 'Now you: ' + lesson.task; code.value = edits[lesson.id] ?? lesson.code; numbers(); verdict(''); $('log').replaceChildren(); if (focus) { $('l-name').focus({ preventScroll: true }); $('l-name').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); history.replaceState(null, '', '?f=' + lesson.id); } }
for (const b of all('#l-groups button')) b.onclick = () => choose(b.dataset.id, true);
code.oninput = () => { if (code.value === lesson.code) delete edits[lesson.id]; else edits[lesson.id] = code.value; numbers(); }; code.onscroll = () => { gutter.scrollTop = code.scrollTop; };
$('reset').onclick = () => { delete edits[lesson.id]; choose(lesson.id); };
$('copy').onclick = async () => { const t = `import { test, expect } from '@playwright/test';\n\ntest.use({ baseURL: '${base.href}' });\n\ntest('${lesson.name}', async ({ page }) => {\n${code.value.split('\n').map(l => l && '  ' + l).join('\n')}\n});\n`; try { await navigator.clipboard.writeText(t); verdict('Copied. Save it as a .spec.ts file. It tests this same shop on the real site.'); } catch { verdict('The browser blocked copying. Select the code and copy it by hand.'); } };
const mark = el => { const old = el.style.outline, off = el.style.outlineOffset; el.scrollIntoView({ block: 'nearest' }); el.style.outline = '3px solid #d9822b'; el.style.outlineOffset = '2px'; setTimeout(() => { el.style.outline = old; el.style.outlineOffset = off; }, $('slow').checked ? 650 : 200); };
$('run').onclick = async () => { if ($('run').textContent === 'Stop') { stop(); verdict('Stopped.'); return; } const me = ++turn, live = () => me === turn; $('run').textContent = 'Stop'; $('log').replaceChildren(); verdict('Running…'); if (matchMedia('(max-width:899px)').matches) $('frame').parentElement.scrollIntoView({ block: 'start' });
  const world = makeWorld({ frame: $('frame'), base, stopped: () => !live(), speed: () => $('slow').checked ? 600 : 0, mark: e => live() && mark(e), log: t => { if (!live()) return; const li = document.createElement('li'); li.textContent = t; $('log').append(li); } });
  window.__practice = world.net; const r = await run(code.value, world, n => live() && numbers(n)); if (!live()) return; $('run').textContent = 'Run'; turn++;
  if (r.ok) { numbers(); verdict('Passed', 'good'); } else { numbers(r.line, 'badline'); verdict(`Failed${r.line ? ` on line ${r.line}` : ''}. ${r.error}`, 'fail'); } };
code.onkeydown = e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('run').click(); } };
choose(new URLSearchParams(location.search).get('f')); if (new URLSearchParams(location.search).has('f')) $('functions').scrollIntoView();
document.documentElement.dataset.ready = '1';
