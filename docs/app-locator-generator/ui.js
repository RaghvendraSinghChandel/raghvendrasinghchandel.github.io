import { collectApp } from './collect.js'; import { className, TOOLS } from './code.js'; import { wire } from './view.js';
const $ = id => document.getElementById(id), opts = [...$('tool-name').options]; let page = null; const draw = wire(() => page);
$('tool').addEventListener('submit', e => {
  e.preventDefault(); $('err').textContent = ''; const { platform, items } = collectApp($('xml').value);
  if (!items.length) { $('result').hidden = true; $('err').textContent = 'No buttons, fields or texts were found. Paste the XML from uiautomator dump, or the page source from Appium.'; return; }
  const was = $('tool-name').value, fit = opts.filter(o => TOOLS[o.value].on.includes(platform)); $('tool-name').replaceChildren(...fit); $('tool-name').value = fit.some(o => o.value === was) ? was : fit[0].value;
  page = { items, cls: className($('name').value) }; $('info').textContent = `${platform === 'ios' ? 'iOS' : 'Android'} · ${items.length} ${items.length === 1 ? 'element' : 'elements'}`; $('result').hidden = false; draw();
});
document.documentElement.dataset.ready = '1';
