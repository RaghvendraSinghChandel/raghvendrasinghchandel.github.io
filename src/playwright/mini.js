// A small copy of the parts of Playwright that the lessons use. It works on a page inside a frame.
const LIMIT = 3000, norm = s => (s ?? '').replace(/\s+/g, ' ').trim(), pause = ms => new Promise(r => setTimeout(r, ms));
const ROLE = { button: 'button,input[type=button],input[type=submit],[role=button]', heading: 'h1,h2,h3,h4,h5,h6,[role=heading]', listitem: 'li,[role=listitem]', list: 'ul,ol,[role=list]', checkbox: 'input[type=checkbox],[role=checkbox]', textbox: 'input:not([type]),input[type=text],input[type=email],textarea,[role=textbox]', searchbox: 'input[type=search],[role=searchbox]', combobox: 'select,[role=combobox]', option: 'option,[role=option]', link: 'a[href],[role=link]', alert: '[role=alert]', status: '[role=status]', tooltip: '[role=tooltip]' };
const visible = e => { if (!e.isConnected) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && e.ownerDocument.defaultView.getComputedStyle(e).visibility !== 'hidden'; };
const rendered = e => e.getClientRects().length > 0 && e.ownerDocument.defaultView.getComputedStyle(e).visibility !== 'hidden';
const isRe = x => Object.prototype.toString.call(x) === '[object RegExp]';
const hit = (text, want, exact) => { text = norm(text); if (isRe(want)) { want.lastIndex = 0; return want.test(text); } want = norm(want); return exact ? text === want : text.toLowerCase().includes(want.toLowerCase()); };
const labelText = e => [...(e.labels ?? [])].map(l => { const c = l.cloneNode(true); c.querySelectorAll('input,select,textarea').forEach(x => x.remove()); return norm(c.textContent); }).join(' ');
const nameOf = e => e.getAttribute('aria-label') || labelText(e) || norm(e.textContent) || e.value || '';
const say = v => { if (isRe(v)) return String(v); try { return typeof v === 'string' ? `'${v}'` : JSON.stringify(v); } catch { return String(v); } };
export class PracticeError extends Error {}
const fail = m => { throw new PracticeError(m); };
export const globRe = g => isRe(g) ? g : new RegExp('^' + String(g).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\/?/g, '\0').replace(/\*/g, '[^/]*').replace(/\?/g, '.').replace(/\0/g, '.*') + '$');
const strict = (obj, label) => new Proxy(obj, { get(t, k) { if (k in t || typeof k === 'symbol' || k === 'then' || k === 'toJSON') return t[k]; fail(`This practice window doesn’t know ${label}.${String(k)}. Check the spelling. If it is right, try it in a real project.`); } });
export function makeWorld({ frame, base, log = () => {}, mark = () => {}, speed = () => 0, stopped = () => false }) {
  const pending = new Set(), routes = [], waiting = [], dialogs = [];
  const doc = () => frame.contentDocument, alive = () => { if (stopped()) fail('Stopped.'); };
  const track = (name, fn) => { const p = (async () => { alive(); await null; return fn(); })(), item = { name }; pending.add(item); p.catch(() => {}); const done = () => pending.delete(item); p.then(done, done); return p; };
  const tick = () => pause(speed());
  async function poll(test, message, limit = LIMIT) { const start = Date.now(); for (;;) { alive(); const r = test(); if (r) return Date.now() - start; if (Date.now() - start > limit) fail(typeof message === 'function' ? message(limit) : message); await pause(40); } }
  const took = ms => ms > 150 ? ` after waiting ${(ms / 1000).toFixed(1)} s` : '';
  class Loc {
    constructor(find, label) { Object.defineProperties(this, { find: { value: find }, label: { value: label } }); }
    sub(fn, label) { return wrap(new Loc(() => { const seen = new Set(); for (const r of this.find()) for (const e of fn(r)) seen.add(e); return [...seen]; }, `${this.label}.${label}`)); }
    getByRole(role, o = {}) { const css = ROLE[role] ?? fail(`This practice window doesn’t know the role ${say(role)}. It knows ${Object.keys(ROLE).join(', ')}.`); return this.sub(r => [...r.querySelectorAll(css)].filter(e => rendered(e) && (!('name' in o) || o.name === undefined || hit(nameOf(e), o.name, o.exact)) && (o.checked === undefined || e.checked === o.checked)), `getByRole(${say(role)}${o.name !== undefined ? `, { name: ${say(o.name)} }` : ''})`); }
    getByLabel(t, o = {}) { return this.sub(r => [...r.querySelectorAll('input,select,textarea,[aria-label]')].filter(e => hit(e.getAttribute('aria-label') || labelText(e), t, o.exact)), `getByLabel(${say(t)})`); }
    getByPlaceholder(t, o = {}) { return this.sub(r => [...r.querySelectorAll('[placeholder]')].filter(e => hit(e.placeholder, t, o.exact)), `getByPlaceholder(${say(t)})`); }
    getByText(t, o = {}) { return this.sub(r => { const m = e => !/^(SCRIPT|STYLE|HEAD|TITLE)$/.test(e.tagName) && hit(e.textContent, t, o.exact); return [...r.querySelectorAll('body *')].filter(e => m(e) && ![...e.children].some(m)); }, `getByText(${say(t)})`); }
    getByTestId(t) { return this.sub(r => [...r.querySelectorAll('[data-testid]')].filter(e => isRe(t) ? t.test(e.dataset.testid) : e.dataset.testid === t), `getByTestId(${say(t)})`); }
    locator(css) { return this.sub(r => { try { return [...r.querySelectorAll(css)]; } catch { fail(`${say(css)} is not a CSS selector that this window understands.`); } }, `locator(${say(css)})`); }
    pick(fn, label) { return wrap(new Loc(() => fn(this.find()), `${this.label}.${label}`)); }
    filter(o = {}) { for (const k in o) if (!['hasText', 'hasNotText', 'has'].includes(k)) fail(`This practice window doesn’t know the filter option ${k}.`); return this.pick(a => a.filter(e => (o.hasText === undefined || hit(e.textContent, o.hasText)) && (o.hasNotText === undefined || !hit(e.textContent, o.hasNotText)) && (!o.has || o.has.find().some(x => e.contains(x) && x !== e))), `filter(${o.hasText !== undefined ? `{ hasText: ${say(o.hasText)} }` : '…'})`); }
    first() { return this.pick(a => a.slice(0, 1), 'first()'); } last() { return this.pick(a => a.slice(-1), 'last()'); } nth(n) { return this.pick(a => { const e = a.at(n); return e ? [e] : []; }, `nth(${n})`); }
    one() { const a = this.find(); if (a.length > 1) fail(`strict mode violation: ${this.label} matches ${a.length} elements. Say which one you mean.`); return a[0]; }
    async ready(verb, enabled = true) { let why = 'nothing matches'; const ms = await poll(() => { const e = this.one(); if (!e) { why = 'nothing matches'; return false; } if (!visible(e)) { why = 'the element is not visible'; return false; } if (enabled && e.disabled) { why = 'the element is disabled'; return false; } return true; }, l => `${verb} gave up after ${l / 1000} s: ${why}. Looked for ${this.label}.`); const e = this.one(); mark(e); await tick(); log(`${verb} ${this.label}${took(ms)}`); return e; }
    click() { return track('click()', async () => (await this.ready('click')).click()); }
    dblclick() { return track('dblclick()', async () => { const e = await this.ready('dblclick'); e.click(); e.click(); e.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })); }); }
    fill(v) { return track('fill()', async () => { if (typeof v !== 'string') fail('fill() needs text in quotes.'); const e = await this.ready('fill'); if (!/^(INPUT|TEXTAREA)$/.test(e.tagName) || e.type === 'checkbox') fail(`${this.label} is not a text field.`); e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); }
    clear() { return this.fill(''); }
    press(key) { return track('press()', async () => { const e = await this.ready('press', false); e.focus(); const go = e.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); if (go && key === 'Enter') { if (e.tagName === 'BUTTON') e.click(); else e.form?.requestSubmit(); } e.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true })); }); }
    set(on, verb) { return track(verb + '()', async () => { const e = await this.ready(verb); if (e.type !== 'checkbox') fail(`${this.label} is not a checkbox.`); if (e.checked !== on) e.click(); }); }
    check() { return this.set(true, 'check'); } uncheck() { return this.set(false, 'uncheck'); }
    selectOption(v) { return track('selectOption()', async () => { const e = await this.ready('selectOption'); if (e.tagName !== 'SELECT') fail(`${this.label} is not a drop-down list.`); const f = () => [...e.options].find(o => typeof v === 'string' ? o.value === v || norm(o.label) === v : v.label !== undefined ? norm(o.label) === v.label : v.value !== undefined ? o.value === v.value : o.index === v.index); await poll(f, `selectOption gave up after ${LIMIT / 1000} s: there is no option ${say(v)}.`); e.value = f().value; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return [e.value]; }); }
    hover() { return track('hover()', async () => { const e = await this.ready('hover', false); e.dispatchEvent(new MouseEvent('mouseover', { bubbles: true })); e.dispatchEvent(new MouseEvent('mouseenter')); }); }
    waitFor({ state = 'visible' } = {}) { return track('waitFor()', async () => { const t = { visible: () => { const e = this.one(); return e && visible(e); }, hidden: () => { const e = this.one(); return !e || !visible(e); }, attached: () => this.find().length > 0, detached: () => !this.find().length }[state] ?? fail(`waitFor() knows visible, hidden, attached and detached, not ${say(state)}.`); const ms = await poll(t, `waitFor gave up after ${LIMIT / 1000} s: ${this.label} is not ${state}.`); log(`waitFor ${state} ${this.label}${took(ms)}`); }); }
    now(name, fn) { return track(name + '()', async () => { const v = fn(); log(`${name}() → ${say(v)}, without waiting`); return v; }); }
    read(name, fn) { return track(name + '()', async () => { await poll(() => this.one(), `${name} gave up after ${LIMIT / 1000} s: nothing matches ${this.label}.`); const v = fn(this.one()); log(`${name}() → ${say(v)}`); return v; }); }
    count() { return this.now('count', () => this.find().length); } allTextContents() { return this.now('allTextContents', () => this.find().map(e => e.textContent)); } allInnerTexts() { return this.now('allInnerTexts', () => this.find().map(e => e.innerText)); }
    isVisible() { return this.now('isVisible', () => { const e = this.one(); return !!e && visible(e); }); } isHidden() { return this.now('isHidden', () => { const e = this.one(); return !e || !visible(e); }); }
    textContent() { return this.read('textContent', e => e.textContent); } innerText() { return this.read('innerText', e => e.innerText); } inputValue() { return this.read('inputValue', e => e.value); } getAttribute(n) { return this.read('getAttribute', e => e.getAttribute(n)); } isChecked() { return this.read('isChecked', e => e.checked); } isEnabled() { return this.read('isEnabled', e => !e.disabled); } isDisabled() { return this.read('isDisabled', e => !!e.disabled); }
  }
  const wrap = l => strict(l, 'locator');
  const root = new Loc(() => doc() ? [doc()] : [], 'page');
  const load = url => new Promise(r => { frame.addEventListener('load', () => r(), { once: true }); if (url) frame.src = url; else frame.contentWindow.location.reload(); });
  const page = { };
  for (const k of ['getByRole', 'getByLabel', 'getByPlaceholder', 'getByText', 'getByTestId', 'locator']) page[k] = (...a) => root[k](...a);
  Object.assign(page, {
    goto: u => track('page.goto()', async () => { const url = new URL(u, base); if (url.origin !== base.origin || !/\/shop\.html$/.test(url.pathname)) fail('The practice window can only open shop.html.'); await load(url.href); log(`goto ${u}`); await tick(); }),
    reload: () => track('page.reload()', async () => { await load(); log('reload'); await tick(); }),
    title: () => track('page.title()', async () => doc().title), url: () => frame.contentWindow.location.href,
    waitForTimeout: ms => track('page.waitForTimeout()', async () => { await pause(Math.min(ms, 10000)); log(`slept ${ms} ms, needed or not`); }),
    route: (g, h) => track('page.route()', async () => { routes.unshift([globRe(g), h]); log(`route ${g}`); }),
    unroute: g => track('page.unroute()', async () => { for (let i = routes.length; i--;) if (String(routes[i][0]) === String(globRe(g))) routes.splice(i, 1); }),
    waitForResponse: g => { const f = typeof g === 'function' ? g : r => globRe(g).test(r.url()); return track('page.waitForResponse()', () => new Promise((ok, no) => { const item = [f, r => { clearTimeout(t); ok(r); }], t = setTimeout(() => { waiting.splice(waiting.indexOf(item), 1); no(new PracticeError(`waitForResponse gave up after ${LIMIT / 1000} s: no matching reply came.`)); }, LIMIT); waiting.push(item); })); },
    on: (e, f) => { if (e !== 'dialog') fail(`This practice window only knows page.on('dialog'), not ${say(e)}.`); dialogs.push(f); }, keyboard: strict({ press: k => new Loc(() => [doc().activeElement], 'the focused element').press(k) }, 'keyboard'),
  }); page.once = page.on;
  const reply = (status, body, url) => ({ url: () => url, status: () => status, ok: () => status >= 200 && status < 300, json: async () => JSON.parse(body), text: async () => body });
  const net = { fetch: async u => { const url = new URL(u, base).href, h = routes.find(([re]) => re.test(url)); let res; const real = async () => { const r = await fetch(url); return [r.status, await r.text()]; };
      if (h) { let out; const answer = new Promise((ok, no) => { const route = strict({ fulfill: async (o = {}) => { log(`answered ${u} with ${o.status ?? 200}`); ok([o.status ?? 200, o.json !== undefined ? JSON.stringify(o.json) : o.body ?? '']); }, abort: async () => { log(`dropped ${u}`); no(new TypeError('Failed to fetch')); }, continue: async () => { log(`let ${u} through`); real().then(ok, no); }, request: () => ({ url: () => url, method: () => 'GET' }) }, 'route'); try { Promise.resolve(h[1](route, route.request())).catch(no); } catch (e) { no(e); } }); out = await answer; res = out; } else res = await real();
      const r = reply(...res, url); for (const w of [...waiting]) if (w[0](r)) { waiting.splice(waiting.indexOf(w), 1); w[1](r); } return { ok: r.ok(), status: res[0], json: r.json, text: r.text }; },
    confirm: text => { if (!dialogs.length) { log(`dialog “${text}” → Cancel, because nothing handles it`); return false; } let yes = false; for (const f of dialogs) f({ message: () => text, type: () => 'confirm', accept: async () => { yes = true; }, dismiss: async () => { yes = false; } }); log(`dialog “${text}” → ${yes ? 'OK' : 'Cancel'}`); return yes; } };
  const textOf = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) ? '' : norm(e.textContent);
  function expect(target) {
    const isLoc = target instanceof Loc, isPage = target === thePage;
    const make = not => { const m = {};
      const later = (name, test, want, got) => (...a) => track(`expect().${name}()`, async () => { const ms = await poll(() => { const r = test(...a); return r === null ? false : !!r !== not; }, l => `${not ? 'not.' : ''}${name} gave up after ${l / 1000} s. Expected ${not ? 'not ' : ''}${want(...a)}, found ${got()}.`, a.at(-1)?.timeout ? Math.min(a.at(-1).timeout, 10000) : LIMIT); if (isLoc) { const e = target.find()[0]; if (e && visible(e)) mark(e); } await tick(); log(`passed: ${not ? 'not.' : ''}${name}${took(ms)}`); });
      if (isLoc) { const one = f => (...a) => { const e = target.one(); return e ? f(e, ...a) : null; }, list = f => w => { if (!Array.isArray(w)) return one(f)(w); const a = target.find(); return a.length === w.length && a.every((e, i) => f(e, w[i])); }, got = f => () => { const a = target.find(); return a.length ? a.map(f).map(say).join(', ') : `nothing for ${target.label}`; }, full = (e, w) => isRe(w) ? hit(textOf(e), w) : textOf(e) === norm(w), show = v => say(v);
        const state = (f, word) => [f, () => word, got(e => visible(e) ? e.disabled ? 'a disabled element' : e.type === 'checkbox' ? e.checked ? 'a ticked box' : 'an empty box' : 'a visible element' : 'a hidden element')];
        Object.assign(m, { toBeVisible: later('toBeVisible', () => { const e = target.one(); return !!e && visible(e); }, ...state(0, 'a visible element').slice(1)), toBeHidden: later('toBeHidden', () => { const e = target.one(); return !e || !visible(e); }, ...state(0, 'nothing to see').slice(1)), toBeEnabled: later('toBeEnabled', ...state(one(e => !e.disabled), 'an enabled element')), toBeDisabled: later('toBeDisabled', ...state(one(e => !!e.disabled), 'a disabled element')), toBeChecked: later('toBeChecked', ...state(one(e => e.checked), 'a ticked box')),
          toHaveText: later('toHaveText', list(full), show, got(textOf)), toContainText: later('toContainText', list((e, w) => isRe(w) ? hit(textOf(e), w) : textOf(e).includes(norm(w))), show, got(textOf)), toHaveValue: later('toHaveValue', one((e, w) => isRe(w) ? w.test(e.value) : e.value === w), show, got(e => e.value)), toHaveCount: later('toHaveCount', n => target.find().length === n, n => `${n}`, () => target.find().length), toHaveAttribute: later('toHaveAttribute', one((e, n, v) => v === undefined ? e.hasAttribute(n) : isRe(v) ? v.test(e.getAttribute(n)) : e.getAttribute(n) === v), (n, v) => `${n}=${say(v)}`, () => 'something else') });
      } else if (isPage) { const where = () => frame.contentWindow.location.href; Object.assign(m, { toHaveTitle: later('toHaveTitle', w => isRe(w) ? w.test(doc().title) : norm(doc().title) === norm(w), say, () => say(doc().title)), toHaveURL: later('toHaveURL', w => isRe(w) ? w.test(where()) : where() === new URL(w, base).href, say, where) });
      } else { const now = (name, test, word = 'expected') => w => { if (!!test(w) === not) fail(`${not ? 'not.' : ''}${name}: ${word} ${say(w)}, found ${say(target)}.`); log(`passed: ${not ? 'not.' : ''}${name}`); }, same = (a, b) => a === b || (a && b && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])));
        if (target instanceof Promise) fail('expect() was given a promise. Write await before the value.');
        Object.assign(m, { toBe: now('toBe', w => Object.is(target, w)), toEqual: now('toEqual', w => same(target, w)), toContain: now('toContain', w => target.includes(w)), toHaveLength: now('toHaveLength', w => target.length === w), toBeGreaterThan: now('toBeGreaterThan', w => target > w), toBeLessThan: now('toBeLessThan', w => target < w), toBeTruthy: now('toBeTruthy', () => target), toBeFalsy: now('toBeFalsy', () => !target), toMatch: now('toMatch', w => isRe(w) ? w.test(target) : target.includes(w)) }); }
      return m; };
    return strict(Object.assign(make(false), { not: strict(make(true), 'expect().not') }), 'expect()');
  }
  const thePage = strict(page, 'page');
  return { page: thePage, expect, net, pending };
}
const Async = Object.getPrototypeOf(async () => {}).constructor;
// Put a line marker before each statement. If that breaks the code, run it without markers.
export function compile(code) {
  new Async('page', 'expect', '__at', code);
  const lines = code.split('\n'); let fresh = true;
  const out = lines.map((l, i) => { const t = l.trim(), mark = fresh && t && !/^([}\])]|\/\/|\.|else|catch|finally)/.test(t); if (t && !t.startsWith('//')) fresh = /[;{]$/.test(t); return mark ? `__at(${i + 1});${l}` : l; }).join('\n');
  try { return new Async('page', 'expect', '__at', out); } catch { return new Async('page', 'expect', '__at', code); }
}
export async function run(code, world, at = () => {}) {
  let line = 0, fn; try { fn = compile(code); } catch (e) { return { ok: false, line: 0, error: `The code has a mistake in its grammar: ${e.message}.` }; }
  try { await fn(world.page, world.expect, n => { line = n; at(n); }); await null; if (world.pending.size) { const names = [...world.pending].map(p => p.name); return { ok: false, line: 0, error: `The code ended while ${names.join(' and ')} was still running. Put await in front of it.` }; } return { ok: true, line }; }
  catch (e) { return { ok: false, line, error: String(e?.message ?? e) }; }
}
