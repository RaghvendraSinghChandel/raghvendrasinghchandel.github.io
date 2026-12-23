import { collect } from './collect.js'; import { className } from './code.js'; import { wire } from './view.js';
const $ = id => document.getElementById(id); let page = null; const draw = wire(() => page);
$('tool').addEventListener('submit', e => {
  e.preventDefault(); $('err').textContent = ''; const url = $('addr').value.trim(), items = collect(new DOMParser().parseFromString($('html').value, 'text/html'));
  if (url && !/^https?:\/\/[^\s]+$/i.test(url)) { $('result').hidden = true; $('err').textContent = 'Check the page address. It should start with https://.'; return; }
  if (!items.length) { $('result').hidden = true; $('err').textContent = 'No links, buttons, fields or headings were found in this HTML.'; return; }
  page = { url, items, cls: className(url) }; $('info').textContent = `${items.length} ${items.length === 1 ? 'element' : 'elements'}`; $('result').hidden = false; draw();
});
document.documentElement.dataset.ready = '1';
