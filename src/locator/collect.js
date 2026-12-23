// Runs inside a page (or on pasted HTML). It must not use anything defined outside the function.
export function collect(doc, limit = 500) {
  const win = doc.defaultView, norm = s => (s || '').replace(/\s+/g, ' ').trim(), all = [...doc.querySelectorAll('body *')];
  const shown = new Map(), hidden = e => {
    if (!e || e === doc.documentElement) return false; if (shown.has(e)) return shown.get(e);
    let h = e.hasAttribute('hidden') || /display:\s*none|visibility:\s*hidden/.test(e.getAttribute('style') || '');
    if (win) { const c = win.getComputedStyle(e); h = c.display === 'none' || c.visibility !== 'visible'; if (c.display === 'none') { shown.set(e, true); return true; } if (!h) { shown.set(e, dead(e.parentElement)); return shown.get(e); } shown.set(e, true); return true; }
    h ||= hidden(e.parentElement); shown.set(e, h); return h;
  };
  const dead = e => { for (; e && e !== doc.documentElement; e = e.parentElement) if (win.getComputedStyle(e).display === 'none') return true; return false; };
  const silent = e => !!e.closest('[aria-hidden="true"]');
  const text = (e, top = true) => norm([...e.childNodes].map(n => {
    if (n.nodeType === 3) return n.data; if (n.nodeType !== 1 || /^(script|style|noscript|template)$/i.test(n.tagName) || n.getAttribute('aria-hidden') === 'true' || hidden(n)) return '';
    const v = n.getAttribute('aria-label') || (n.tagName === 'IMG' ? n.getAttribute('alt') : n.tagName.toLowerCase() === 'svg' ? n.querySelector('title')?.textContent : '') || text(n, false);
    return /^(inline|contents)/.test(win ? win.getComputedStyle(n).display : /^(a|b|i|em|strong|span|small|code|u|sup|sub|img|svg|label)$/i.test(n.tagName) ? 'inline' : 'block') ? v : ` ${v} `;
  }).join(''));
  const roleOf = e => {
    const r = norm(e.getAttribute('role')).split(' ')[0]; if (r) return r; const t = e.tagName.toLowerCase(), y = (e.getAttribute('type') || 'text').toLowerCase();
    if (t === 'a') return e.hasAttribute('href') ? 'link' : ''; if (t === 'button') return 'button'; if (/^h[1-6]$/.test(t)) return 'heading'; if (t === 'textarea') return 'textbox';
    if (t === 'select') return e.multiple || e.size > 1 ? 'listbox' : 'combobox'; if (t === 'img') return e.getAttribute('alt') ? 'img' : '';
    if (t === 'input') return { checkbox: 'checkbox', radio: 'radio', range: 'slider', number: 'spinbutton', submit: 'button', button: 'button', reset: 'button', image: 'button', search: e.hasAttribute('list') ? 'combobox' : 'searchbox', text: 0, email: 0, tel: 0, url: 0 }[y] || (/^(text|email|tel|url)$/.test(y) ? e.hasAttribute('list') ? 'combobox' : 'textbox' : '');
    return '';
  };
  const labelOf = e => { const l = e.labels ? [...e.labels] : []; return norm(l.map(x => { const c = x.cloneNode(true); if (x.contains(e)) for (const k of c.querySelectorAll('input,select,textarea,button')) k.remove(); return win && !x.contains(e) ? text(x) : norm(c.textContent); }).join(' ')); };
  const nameOf = e => {
    const by = norm((e.getAttribute('aria-labelledby') || '').split(/\s+/).map(i => i && doc.getElementById(i)).filter(Boolean).map(x => text(x)).join(' ')); if (by) return by;
    const a = norm(e.getAttribute('aria-label')); if (a) return a; const t = e.tagName.toLowerCase(), y = (e.getAttribute('type') || '').toLowerCase();
    if (t === 'input' && /^(submit|button|reset)$/.test(y)) return norm(e.getAttribute('value')) || { submit: 'Submit', reset: 'Reset' }[y] || '';
    if (/^(input|select|textarea)$/.test(t)) return labelOf(e) || norm(e.getAttribute('alt')) || norm(e.getAttribute('title')) || norm(e.getAttribute('placeholder'));
    if (t === 'img') return norm(e.getAttribute('alt')); return text(e) || norm(e.getAttribute('title'));
  };
  const TEST = ['data-testid', 'data-test-id', 'data-test', 'data-cy', 'data-qa'], WANT = 'a[href],button,input:not([type=hidden]),select,textarea,summary,h1,h2,h3,[contenteditable=""],[contenteditable=true],' + ['button', 'link', 'checkbox', 'radio', 'switch', 'tab', 'menuitem', 'option', 'combobox', 'textbox', 'searchbox', 'slider', 'spinbutton'].map(r => `[role=${r}]`).join() + ',' + TEST.map(t => `[${t}]`).join();
  const big = win ? e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; } : () => true;
  const els = [...doc.querySelectorAll(WANT)].filter(e => e.closest('body') && !hidden(e) && (big(e) || /^(checkbox|radio|file)$/.test(e.type))).slice(0, limit);
  const q = s => JSON.stringify(s).replace(/\\n/g, '\\a '), attr = (a, v) => `[${a}="${v.replace(/["\\]/g, '\\$&').replace(/\n/g, '\\a ')}"]`;
  const esc = s => (globalThis.CSS?.escape ? CSS.escape(s) : s.replace(/[^\w-]/g, '\\$&'));
  const only = (css, e) => { try { const r = doc.querySelectorAll(css); return r.length === 1 && r[0] === e; } catch { return false; } };
  const xq = s => !s.includes('"') ? `"${s}"` : !s.includes("'") ? `'${s}'` : `concat(${s.split('"').map(x => `"${x}"`).join(`,'"',`)})`;
  const xonly = (x, e) => { try { const r = doc.evaluate(x, doc, null, 7, null); return r.snapshotLength === 1 && r.snapshotItem(0) === e; } catch { return false; } };
  // ids that a framework makes up on each build or page load are no use in a test
  const steady = v => v && v.length < 60 && !/\d{4,}|[a-f\d]{8,}(?![g-z])|^[:«_]|^(ember|radix|mui|react-|headlessui|ng-|cdk-|gwt|yui|ext-)|[:»]/i.test(v) && !/^\d/.test(v);
  const path = e => {
    let p = ''; for (let n = e; n && n !== doc.documentElement; n = n.parentElement) {
      const t = n.tagName.toLowerCase(), test = TEST.find(a => n.getAttribute(a)); let s = test ? attr(test, n.getAttribute(test)) : steady(n.id) ? '#' + esc(n.id) : n.getAttribute('name') && n === e ? t + attr('name', n.getAttribute('name')) : t;
      if (s === t) { const same = n.parentElement ? [...n.parentElement.children].filter(x => x.tagName === n.tagName) : [n]; if (same.length > 1) s += `:nth-of-type(${same.indexOf(n) + 1})`; }
      p = p ? `${s} > ${p}` : s; if (only(p, e)) return p;
    } return p;
  };
  const roles = new Map(), roleKey = (r, n) => r + '\n' + n.toLowerCase();
  for (const e of all) { const r = roleOf(e); if (r && !hidden(e) && !silent(e)) { const k = roleKey(r, nameOf(e)); roles.set(k, (roles.get(k) || 0) + 1); } }
  const controls = all.filter(e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.tagName)), labels = new Map(); for (const e of controls) { const l = norm(e.getAttribute('aria-label')) || labelOf(e); if (l) labels.set(l, (labels.get(l) || 0) + 1); }
  if (win) win.__locatorItems = els;
  return els.map(e => {
    const tag = e.tagName.toLowerCase(), role = roleOf(e), name = nameOf(e), type = (e.getAttribute('type') || '').toLowerCase(), test = TEST.find(a => e.getAttribute(a)), tv = test && e.getAttribute(test);
    const label = /^(input|select|textarea)$/.test(tag) ? norm(e.getAttribute('aria-label')) || labelOf(e) : '', ph = e.getAttribute('placeholder') || '', nm = e.getAttribute('name') || '', aria = e.getAttribute('aria-label') || '', body = norm(e.textContent);
    const css = path(e), short = body && body.length <= 60, testCss = test && only(attr(test, tv), e) && attr(test, tv), id = steady(e.id) && only('#' + esc(e.id), e) && e.id, named = nm && steady(nm) && only(attr('name', nm), e);
    const extra = [['aria-label', aria], ['placeholder', ph], ['title', e.getAttribute('title')], ['alt', e.getAttribute('alt')], ['value', /^(submit|button|reset|radio)$/.test(type) ? e.getAttribute('value') : '']].filter(x => x[1] && x[1].length <= 80).map(x => tag + attr(...x)).find(x => only(x, e)), href = tag === 'a' && (h => h && !/^(#|javascript)/.test(h) && h.length < 80 && tag + attr('href', h))(e.getAttribute('href')), link = href && only(href, e) && href;
    const pw = [];
    if (testCss) pw.push(test === 'data-testid' ? { k: 'testid', v: tv } : { k: 'css', v: testCss });
    if (role && name && name.length <= 80 && !silent(e) && roles.get(roleKey(role, name)) === 1) pw.push({ k: 'role', role, v: name });
    if (label && labels.get(label) === 1) pw.push({ k: 'label', v: label });
    if (ph && only(attr('placeholder', ph), e)) pw.push({ k: 'placeholder', v: norm(ph) });
    if (id) pw.push({ k: 'css', v: '#' + esc(id) }); if (named) pw.push({ k: 'css', v: attr('name', nm) }); if (extra) pw.push({ k: 'css', v: extra }); if (link) pw.push({ k: 'css', v: link }); pw.push({ k: 'css', v: css });
    const base = testCss ? { by: 'css', v: testCss } : id ? { by: 'id', v: id } : named ? { by: 'name', v: nm } : null;
    const seen = tag === 'a' ? norm(win ? e.innerText : body) : '', links = seen && seen.length <= 60 && [...doc.querySelectorAll('a')].filter(a => norm(win ? a.innerText : a.textContent) === seen).length === 1;
    const xp = short && !/^(input|select|textarea)$/.test(tag) && `//${tag}[normalize-space(.)=${xq(body)}]`, xok = xp && xonly(xp, e);
    const sel = base || (links ? { by: 'link', v: seen } : extra ? { by: 'css', v: extra } : xok ? { by: 'xpath', v: xp } : { by: 'css', v: link || css });
    const plain = base && (base.by === 'id' ? '#' + esc(id) : base.by === 'name' ? attr('name', nm) : base.v);
    const contains = short && !/^(input|select|textarea)$/.test(tag) && [...doc.querySelectorAll(tag)].filter(x => norm(x.textContent).includes(body)).length === 1;
    const cy = plain ? { k: 'get', v: plain } : extra ? { k: 'get', v: extra } : contains ? { k: 'contains', tag, v: body } : { k: 'get', v: link || css };
    const eq = short && !/["']/.test(body) && xonly(`//${tag}[normalize-space(text())=${xq(body)}]`, e);
    const wd = plain || extra || (eq ? `${tag}=${body}` : xok ? xp : link || css);
    const kind = { link: 'Link', button: 'Button', textbox: 'Input', searchbox: 'Input', spinbutton: 'Input', checkbox: 'Checkbox', radio: 'Radio', combobox: tag === 'select' ? 'Select' : 'Input', listbox: 'Select', heading: 'Heading', tab: 'Tab', switch: 'Switch', slider: 'Slider', menuitem: 'MenuItem', option: 'Option', img: 'Image' }[role] || (tag === 'input' || tag === 'textarea' ? 'Input' : 'Element');
    return { tag, kind, name: name.slice(0, 80), hint: [label, ph, tv, aria, name, e.id, nm].filter(Boolean).map(x => x.slice(0, 80)), pw, sel, cy, wd };
  });
}
