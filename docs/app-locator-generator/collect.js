// Reads the screen of a native app from its XML: uiautomator dump, or the page source from Appium (Android or iOS).
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const decode = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? m);
export function parseXml(xml) {
  const root = { tag: '', a: {}, kids: [], up: null }; let at = root, n = 0;
  for (const m of xml.matchAll(/<(\/?)([\w.$:-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g)) {
    if (m[1]) { if (at.up) at = at.up; continue; }
    const a = {}; for (const x of m[3].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) a[x[1]] = decode(x[2] ?? x[3]);
    const e = { tag: m[2], a, kids: [], up: at, i: n++ }; at.kids.push(e); if (!m[4]) at = e;
  }
  return root;
}
const flat = e => e.kids.flatMap(k => [k, ...flat(k)]), norm = s => (s || '').replace(/\s+/g, ' ').trim(), yes = v => v === 'true';
export function screen(xml) {
  const root = parseXml(xml), all = flat(root), ios = all.some(e => e.tag.startsWith('XCUIElementType'));
  if (ios) return { platform: 'ios', nodes: all.filter(e => e.tag.startsWith('XCUIElementType')).map(e => ({ e, cls: e.tag, id: '', desc: e.a.name || '', text: e.a.label || '', shown: e.a.visible !== 'false' })) };
  const nodes = all.filter(e => e.a.bounds || e.a.class).map(e => {
    const b = (e.a.bounds || '').match(/-?\d+/g)?.map(Number) || [0, 0, 1, 1];
    return { e, cls: e.a.class || e.tag, id: e.a['resource-id'] || '', desc: e.a['content-desc'] || '', text: e.a.text || '', pkg: e.a.package || '', b, shown: b[2] > b[0] && b[3] > b[1] && e.a.displayed !== 'false',
      click: yes(e.a.clickable) || yes(e.a['long-clickable']) || /\.(ListView|GridView|ExpandableListView)$/.test(e.up?.a.class || ''), // a ListView takes the taps for its rows
      check: yes(e.a.checkable), scroll: yes(e.a.scrollable), pass: yes(e.a.password), sel: yes(e.a.selected) || yes(e.a.checked), on: e.a.enabled !== 'false', edit: /EditText|AutoComplete/.test(e.a.class || e.tag) };
  });
  return { platform: 'android', nodes };
}
const KIND = [[/ImageButton|FloatingAction|Button$/, 'Button'], [/Edit|TextField|SearchField|TextView$/, 'Input'], [/CheckBox/, 'Checkbox'], [/Radio/, 'Radio'], [/Switch|Toggle/, 'Switch'], [/Seek|Slider/, 'Slider'], [/Spinner|Picker/, 'Select'], [/Image/, 'Image'], [/Cell/, 'Cell'], [/Link/, 'Link'], [/StaticText/, 'Text']];
export function collectApp(xml, limit = 400) {
  const { platform, nodes } = screen(xml), count = f => { let n = 0; for (const x of nodes) if (f(x)) n++; return n; }, items = [];
  const of = new Map(nodes.map(x => [x.e, x])), inside = x => { const o = []; const go = e => { for (const k of e.kids) { const y = of.get(k); if (y && (y.click || y.check || y.edit)) continue; if (y) o.push(y); go(k); } }; go(x.e); return o; };
  const parentClick = x => { for (let e = x.e.up; e; e = e.up) if (of.get(e)?.click) return true; return false; };
  if (platform === 'ios') {
    for (const x of nodes) {
      const t = x.cls.replace('XCUIElementType', ''); if (!x.shown || !(/^(Button|TextField|SecureTextField|SearchField|TextView|Switch|Slider|Link|Cell|Image|StaticText|Picker|PickerWheel|SegmentedControl|Toggle|Tab|CheckBox|MenuItem)$/.test(t)) || (/^(Image|StaticText)$/.test(t) && !x.desc && !x.text)) continue;
      const same = nodes.filter(y => y.cls === x.cls), short = s => s && s.length <= 80 && !/\n/.test(s), ph = x.e.a.placeholderValue;
      const loc = short(x.desc) && count(y => y.desc === x.desc) === 1 ? { k: 'acc', v: x.desc } : short(x.desc) && same.filter(y => y.desc === x.desc).length === 1 ? { k: 'typed', cls: x.cls, attr: 'name', v: x.desc } : short(x.text) && same.filter(y => y.text === x.text).length === 1 ? { k: 'typed', cls: x.cls, attr: 'label', v: x.text } : short(ph) && same.filter(y => y.e.a.placeholderValue === ph).length === 1 ? { k: 'typed', cls: x.cls, attr: 'placeholderValue', v: ph } : { k: 'inst', cls: x.cls, n: same.indexOf(x) };
      items.push({ kind: t === 'SecureTextField' ? 'Input' : KIND.find(k => k[0].test(t))?.[1] || 'Element', hint: [x.desc, x.text, ph || ''].filter(Boolean).map(s => s.slice(0, 80)), loc }); if (items.length >= limit) break;
    }
    return { platform, items };
  }
  for (const x of nodes) {
    const active = x.click || x.check || x.edit; if (!x.shown || !(active || norm(x.text) || norm(x.desc)) || (!active && parentClick(x) && !x.id)) continue;
    const kids = active && !x.edit && !norm(x.text) && !norm(x.desc) ? inside(x) : [], label = kids.find(y => norm(y.text)) || kids.find(y => norm(y.desc)), own = x.edit ? '' : x.text;
    const c = [], short = s => s && s.length <= 100 && !/\n/.test(s), add = (l, f) => { if (count(f) === 1) c.push(l); };
    if (x.id) add({ id: x.id }, y => y.id === x.id); if (short(x.desc)) add({ desc: x.desc }, y => y.desc === x.desc); if (short(own)) add({ text: own }, y => y.text === own);
    if (x.id && short(own)) add({ id: x.id, text: own }, y => y.id === x.id && y.text === own); if (x.id && short(x.desc)) add({ id: x.id, desc: x.desc }, y => y.id === x.id && y.desc === x.desc);
    // the tap lands in the same place when the label inside a button or row is used
    if (label && short(label.text)) add({ text: label.text }, y => y.text === label.text); else if (label && short(label.desc)) add({ desc: label.desc }, y => y.desc === label.desc);
    const peers = nodes.filter(y => x.id ? y.id === x.id : y.cls === x.cls); c.push(x.id ? { id: x.id, n: peers.indexOf(x) } : { cls: x.cls, n: peers.indexOf(x) });
    const t = x.cls.split('.').pop(), kind = x.edit ? 'Input' : KIND.find(k => k[0].test(t) && !(k[1] === 'Input' && !x.edit))?.[1] || (x.click ? /Tab/.test(t) ? 'Tab' : label && x.b[2] - x.b[0] > 600 ? 'Row' : 'Button' : 'Text');
    items.push({ kind, hint: [x.desc, own, x.id.split('/').pop().replace(/_(btn|button)$/, ''), label ? label.text || label.desc : '', x.e.a.hint || ''].filter(s => norm(s)).map(s => s.slice(0, 80)), loc: c[0] }); if (items.length >= limit) break;
  }
  return { platform, items };
}
