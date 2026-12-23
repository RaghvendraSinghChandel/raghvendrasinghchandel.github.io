// A JSON reader that keeps numbers exactly as written, and explains and repairs common mistakes.
// Each issue is { from, to, text, msg }: replace from..to with text. No text means there is no safe repair.
export function parseJson(s) {
  let i = 0; const issues = [], open = [];
  const bad = (from, to, msg, text) => issues.push({ from, to, msg, text });
  const ws = () => {
    for (;;) {
      while (i < s.length && /[\s\ufeff]/.test(s[i])) i++;
      const m = /^(\/\/[^\n]*|\/\*[^]*?\*\/)/.exec(s.slice(i, i + 2000));
      if (!m) return; bad(i, i + m[0].length, 'JSON can’t contain comments.', ''); i += m[0].length;
    }
  };
  const QUOTE = /["'“”„‘’`]/, trimEnd = k => { while (k > 0 && /\s/.test(s[k - 1])) k--; return k; };
  function string(isKey) {
    const start = i, q = s[i], single = /['‘’`]/.test(q), smart = /[“”„‘’`]/.test(q);
    const closes = c => q === '"' ? c === '"' : q === "'" ? c === "'" : single ? /['‘’`]/.test(c) : /["“”„]/.test(c);
    if (q !== '"') bad(i, i + 1, smart ? 'Curly quotes don’t work in JSON. Use straight double quotes.' : 'JSON needs double quotes, not single quotes.', '"');
    i++; let v = '';
    const unclosed = at => { bad(at, at, `The text that starts here has no closing quote: ${s.slice(start, start + 20)}`, '"'); v = s.slice(start + 1, at); i = at; };
    for (;;) {
      const c = s[i];
      if (c === undefined || c === '\n') {
        const next = s.slice(i + 1).trimStart()[0], colon = s.slice(start, i).indexOf(':');
        if (isKey && colon > 0) { unclosed(start + colon); break; }
        if (c === undefined || next === undefined || /["}\]]/.test(next)) { unclosed(i - /[\s,}\]]*$/.exec(s.slice(start + 1, i))[0].length); break; }
        bad(i, i + 1, 'A line break inside text must be written as \\n.', '\\n'); v += '\n'; i++; continue;
      }
      if (closes(c)) {
        const rest = s.slice(i + 1), next = /^[ \t]*(.?)/.exec(rest)[1], comma = /,\s*$/.exec(s.slice(start + 1, i));
        if (!isKey && comma && /^[\w$]/.test(rest) && open.at(-1) === '{') { unclosed(start + 1 + comma.index); break; }
        if (!isKey && next && /[^\s,:;}\]"'“‘/]/.test(next)) { bad(i, i + 1, 'A quote inside text must be written as \\".', c === '"' ? '\\"' : c === "'" ? "'" : c); if (c === "'") issues.at(-1).msg = 'This apostrophe ends the text early, because single quotes were used.'; v += c; i++; continue; }
        if (c !== '"') bad(i, i + 1, 'The closing quote must be a straight double quote.', '"');
        i++; break;
      }
      if (c === '"' && q !== '"') { bad(i, i + 1, 'A quote inside text must be written as \\".', '\\"'); v += c; i++; continue; }
      if (c === '\\') {
        const e = s[i + 1], u = /^\\u([\da-f]{4})/i.exec(s.slice(i, i + 6));
        if (u) { v += String.fromCharCode(parseInt(u[1], 16)); i += 6; continue; }
        if (e && '"\\/bfnrt'.includes(e)) { v += { b: '\b', f: '\f', n: '\n', r: '\r', t: '\t' }[e] || e; i += 2; continue; }
        if (e === "'") { bad(i, i + 2, 'JSON has no \\\' escape. Write the apostrophe alone.', "'"); v += e; i += 2; continue; }
        bad(i, i + 1, 'This backslash must be doubled.', '\\\\'); v += '\\'; i++; continue;
      }
      if (c < ' ') bad(i, i + 1, 'A tab or control character inside text must be escaped.', c === '\t' ? '\\t' : c === '\r' ? '' : '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'));
      v += c; i++;
    }
    return { t: 'string', v };
  }
  function value() {
    const c = s[i];
    if (c === '{' || c === '[') return list(c);
    if (QUOTE.test(c)) return string();
    const w = /^[^\s,:;{}[\]"]+/.exec(s.slice(i, i + 5000)), at = i;
    if (!w) { bad(i, i + 1, `A value is missing before “${c}”.`, c === ',' || c === '}' || c === ']' ? 'null' + c : undefined); if (c === ':') i++; return { t: 'literal', raw: 'null' }; }
    i += w[0].length; const x = w[0];
    if (/^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?$/.test(x)) return { t: 'number', raw: x };
    if (/^(true|false|null)$/.test(x)) return { t: 'literal', raw: x };
    const lit = { true: 'true', false: 'false', null: 'null', none: 'null', undefined: 'null', nan: 'null' }[x.toLowerCase()];
    if (lit) { bad(at, i, `Write ${lit}, not ${x}.`, lit); return { t: 'literal', raw: lit }; }
    const n = x.replace(/^\+/, '').replace(/^(-?)0+(?=\d)/, '$1').replace(/^(-?)\./, '$10.').replace(/\.$/, '');
    if (/^[+-]?[\d.]+$/.test(x) && /^-?\d+(\.\d+)?$/.test(n)) { bad(at, i, `${x} is not a valid JSON number.`, n); return { t: 'number', raw: n }; }
    // unquoted text may hold spaces: take it to the next comma, bracket or line end
    const more = /^[^,;{}[\]"\n:]*/.exec(s.slice(i))[0].trimEnd(); i += more.length;
    bad(at, i, 'Text needs double quotes.', JSON.stringify(s.slice(at, i))); return { t: 'string', v: s.slice(at, i) };
  }
  function list(b) {
    const obj = b === '{', end = obj ? '}' : ']', items = [], start = i; open.push(b); i++;
    const done = () => { open.pop(); return { t: obj ? 'object' : 'array', items }; };
    for (let first = true; ; first = false) {
      ws(); let comma = -1;
      if (!first) {
        const prev = trimEnd(i);
        if (s[i] === ',') { comma = i++; ws(); }
        else if (s[i] === ';') { bad(i, i + 1, 'Use a comma here, not a semicolon.', ','); comma = i++; ws(); }
        else if (i < s.length && !/[}\]]/.test(s[i])) bad(prev, prev, 'A comma is missing here.', ',');
      }
      while (s[i] === ',') { bad(i, i + 1, 'There is an extra comma.', ''); i++; ws(); }
      if (i >= s.length || /[}\]]/.test(s[i])) {
        if (comma >= 0) bad(comma, comma + 1, 'Remove the comma after the last item.', '');
        if (s[i] === end) i++;
        else if (i >= s.length) bad(trimEnd(s.length), trimEnd(s.length), `The ${obj ? 'object' : 'list'} opened at character ${start + 1} is never closed.`, end);
        else if (open.at(-2) === (obj ? '[' : '{')) bad(i, i, `Expected ${end} before ${s[i]}.`, end);
        else { bad(i, i + 1, `Expected ${end}, not ${s[i]}.`, end); i++; }
        return done();
      }
      if (!obj) { items.push(value()); continue; }
      let key;
      if (QUOTE.test(s[i])) key = string(true).v;
      else {
        const k = /^[^\s:=,{}[\]"']+/.exec(s.slice(i, i + 500));
        if (!k) { bad(i, i + 1, `A name is expected here, not “${s[i]}”.`); i++; if (s[i - 1] !== ':') { i--; items.push(['', value()]); } continue; }
        key = k[0]; bad(i, i + key.length, `The name ${key} needs double quotes.`, JSON.stringify(key)); i += key.length;
      }
      const after = i; ws();
      if (s[i] === ':') i++; else if (s[i] === '=') { const n = s[i + 1] === '>' ? 2 : 1; bad(i, i + n, 'Use a colon here.', ':'); i += n; } else bad(after, after, `A colon is missing after “${key}”.`, ':');
      ws();
      if (i >= s.length || /[,}\]]/.test(s[i])) { bad(trimEnd(i), trimEnd(i), `“${key}” has no value.`, ' null'); items.push([key, { t: 'literal', raw: 'null' }]); } else items.push([key, value()]);
    }
  }
  ws(); if (i >= s.length) return { node: null, issues: [{ from: 0, to: 0, msg: 'There is no JSON here.' }] };
  const node = value(); ws();
  if (i < s.length) bad(i, s.length, 'There is extra text after the end of the JSON.', /^[}\],\s]+$/.test(s.slice(i)) ? '' : undefined);
  return { node, issues };
}
export function applyFixes(s, fixes) {
  let out = '', at = 0;
  for (const f of fixes.map((x, n) => [x, n]).sort((a, b) => a[0].from - b[0].from || a[0].to - b[0].to || a[1] - b[1]).map(x => x[0])) {
    if (f.from < at) continue; out += s.slice(at, f.from) + f.text; at = f.to;
  }
  return out + s.slice(at);
}
export function pretty(n, pad = '') {
  if (n.t === 'string') return JSON.stringify(n.v); if (n.raw) return n.raw;
  const [a, b] = n.t === 'object' ? '{}' : '[]'; if (!n.items.length) return a + b;
  return `${a}\n${n.items.map(x => `${pad}  ${n.t === 'object' ? `${JSON.stringify(x[0])}: ${pretty(x[1], pad + '  ')}` : pretty(x, pad + '  ')}`).join(',\n')}\n${pad}${b}`;
}
