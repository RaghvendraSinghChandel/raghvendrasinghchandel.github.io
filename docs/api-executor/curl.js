// Reads a curl command, says where it is wrong and how to repair it, and turns it into a request.
import { parseJson, applyFixes } from './json.js';
const VALUE = { X: 'request', H: 'header', d: 'data', u: 'user', A: 'user-agent', e: 'referer', b: 'cookie', F: 'form', o: 'output', m: 'max-time', x: 'proxy', c: 'cookie-jar', T: 'upload-file', w: 'write-out', E: 'cert', r: 'range', D: 'dump-header', K: 'config', U: 'proxy-user', C: 'continue-at', y: 'speed-time', Y: 'speed-limit', z: 'time-cond' };
const FLAG = { s: 'silent', S: 'show-error', i: 'include', v: 'verbose', k: 'insecure', L: 'location', G: 'get', I: 'head', f: 'fail', g: 'globoff', O: 'remote-name', J: 'remote-header-name', N: 'no-buffer', '#': 'progress-bar', 0: 'http1.0', 1: 'tlsv1', 4: 'ipv4', 6: 'ipv6', a: 'append', j: 'junk-session-cookies', n: 'netrc', q: 'disable', R: 'remote-time' };
const LV = new Set([...Object.values(VALUE), ...'data-raw data-binary data-ascii data-urlencode json form-string url url-query connect-timeout retry retry-delay retry-max-time key cacert capath cert-type key-type pass resolve connect-to oauth2-bearer max-redirs max-filesize limit-rate interface aws-sigv4 ciphers tls-max noproxy unix-socket keepalive-time output-dir stderr trace trace-ascii proto proto-default proto-redir'.split(' ')]);
const LF = new Set([...Object.values(FLAG), ...'compressed http1.1 http2 http2-prior-knowledge http3 tlsv1.0 tlsv1.1 tlsv1.2 tlsv1.3 anyauth basic digest ntlm negotiate fail-with-body location-trusted no-progress-meter post301 post302 post303 path-as-is tcp-nodelay tcp-fastopen ssl-no-revoke no-keepalive no-alpn raw create-dirs styled-output parallel fail-early trace-time'.split(' ')]);
const LONG = [...LV, ...LF], METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];
const IGNORED = { proxy: 'a proxy', 'proxy-user': 'a proxy', cert: 'client certificates', key: 'client certificates', cacert: 'custom certificates', resolve: '--resolve', 'connect-to': '--connect-to', digest: 'digest sign-in', ntlm: 'NTLM sign-in', negotiate: 'Negotiate sign-in', 'aws-sigv4': 'AWS signing', config: 'config files', 'upload-file': 'file uploads', netrc: 'netrc files', 'unix-socket': 'Unix sockets' };
export function distance(a, b) { // edits, counting two swapped letters as one
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const nearest = (w, list, max) => list.map(x => [distance(w, x), x]).filter(x => x[0] <= max).sort((a, b) => a[0] - b[0])[0]?.[1];
const sq = s => `'${s.replace(/'/g, "'\\''")}'`;

function tokenize(s, bad) {
  const tokens = []; let i = 0;
  const OPT = String.raw`-{1,2}[A-Za-z][\w.-]*`;
  while (i < s.length) {
    const rest = s.slice(i); let m;
    if ((m = /^(\\\r?\n|[ \t\u00a0\u200b\ufeff]+)/.exec(rest))) { i += m[0].length; continue; }
    if ((m = /^\\([ \t]+)(\r?\n|$)/.exec(rest))) { bad(i + 1, i + 1 + m[1].length, 'Remove the spaces after this backslash. A space there ends the command early.', ''); i += m[0].length; continue; }
    if (rest === '\\') { bad(i, i + 1, 'The command ends with a backslash, so curl waits for another line.', ''); break; }
    if ((m = /^(\r?\n)+/.exec(rest))) {
      const next = rest.trimStart();
      if (tokens.length && /^curl\s/i.test(next)) { bad(s.length - next.length, s.length, 'A second command starts here. Only the first one runs.', undefined, 'warning'); break; }
      if (tokens.length && next && new RegExp(`^(${OPT}|[–—]|['"“‘]|https?:)`).test(next)) bad(i, i, 'The command goes on to the next line, so this line must end with a backslash.', ' \\');
      else if (tokens.length && next) { bad(s.length - next.length, s.length, 'This text is after the end of the command and is ignored.', undefined, 'warning'); break; }
      i += m[0].length; continue;
    }
    if (rest[0] === '#') { i += /^[^\n]*/.exec(rest)[0].length; continue; }
    if ((m = /^(&&|\|\|?|;|&(?=\s|$)|\d?>|<)/.exec(rest))) { bad(i, s.length, `Everything from ${m[0]} on belongs to the shell, so it is ignored here.`, undefined, 'warning'); break; }
    const t = { v: '', from: [], to: [], start: i, q: '' }, prev = tokens.at(-1)?.v || '';
    const put = (c, a, b) => { for (let k = 0; k < c.length; k++) { t.from.push(a); t.to.push(b); } t.v += c; };
    const take = (a, b) => { for (let k = a; k < b; k++) put(s[k], k, k + 1); };
    // JSON with no quotes around it, or with double quotes both around and inside
    if (/^(-d|--data(-raw|-binary|-ascii)?|--json)$/.test(prev) && (m = /^(")?\s*[{[]/.exec(rest))) {
      const dq = m[1], e = dq ? /[}\]]\s*"(?=\s|$)/.exec(rest) : new RegExp(String.raw`\s+(${OPT}(?=\s|$)|\\\r?\n|https?:\/\/)|\s*$`).exec(rest);
      const end = e ? i + e.index + (dq ? e[0].length : 0) : s.length, inner = dq ? s.slice(i + 1, end - 1) : s.slice(i, end);
      if (dq ? /(^|[^\\])"/.test(inner) : true) {
        bad(i, end, dq ? 'The body has double quotes both around it and inside it, so the inner ones are lost. Put single quotes around it.' : 'Put single quotes around the JSON body. Without them the shell removes its double quotes.', sq(inner));
        t.q = 'raw'; take(dq ? i + 1 : i, dq ? end - 1 : end); t.end = i = end; tokens.push(t); continue;
      }
    }
    let amp = false;
    while (i < s.length && !/\s/.test(s[i])) {
      const c = s[i], start = i;
      if (c === '\\') { if (/^\\\s*(\n|$)/.test(s.slice(i))) break; if (i + 1 < s.length) put(s[i + 1], i, i + 2); i += 2; continue; }
      const ansi = c === '$' && s[i + 1] === "'";
      if (/["'“”„‘’]/.test(c) || ansi) {
        const smart = /[“”„‘’]/.test(c), q = ansi || /['‘’]/.test(c) ? "'" : '"', fam = smart ? (q === "'" ? /['‘’]/ : /["“”„]/) : null;
        if (ansi) i++; i++; const inner = i; if (!t.v) t.q = ansi ? '$' : q; else t.q ||= 'mixed';
        let closed = false;
        const reopen = at => { bad(start, at, 'This quote is never closed.', s.slice(start, at) + (smart ? c : q)); while (t.v.length && t.from.at(-1) >= at) { t.v = t.v.slice(0, -1); t.from.pop(); t.to.pop(); } i = at; closed = true; };
        while (i < s.length) {
          const x = s[i];
          if (x === '\\' && (ansi || (q === '"' && !smart && /["\\$`\n]/.test(s[i + 1] || '')))) {
            const u = ansi && /^\\(u[\da-f]{1,4}|x[\da-f]{1,2})/i.exec(s.slice(i, i + 6));
            if (u) { put(String.fromCharCode(parseInt(u[1].slice(1), 16)), i, i + u[0].length); i += u[0].length; continue; }
            const y = s[i + 1] ?? ''; put(y === '\n' && !ansi ? '' : ansi ? { n: '\n', t: '\t', r: '\r' }[y] || y : y, i, i + 2); i += 2; continue;
          }
          if (smart ? fam.test(x) && /^(\s|$)/.test(s.slice(i + 1)) : x === q) {
            const inside = s.slice(inner, i), after = s[i + 1] || '';
            const lost = !smart && /\S/.test(after) && new RegExp(String.raw`(\s*\\?\s*)\s(${OPT})\s*$`).exec(inside);
            if (lost) { reopen(inner + lost.index); break; }
            if (q === "'" && !ansi && !smart && /[a-z]$/i.test(inside) && /[a-z]/i.test(after) && /[\s{]/.test(inside)) { bad(i, i + 1, "This apostrophe closes the quoted text early. Inside single quotes, write it as '\\''.", "'\\''"); put(x, i, i + 1); i++; continue; }
            if (smart) { const w = inside.includes('"') || q === "'" ? sq(inside) : `"${inside}"`; bad(start, i + 1, 'Curly quotes don’t work in a command. Use straight quotes.', w); t.q = 'raw'; }
            i++; closed = true; break;
          }
          put(x, i, i + 1); i++;
        }
        if (!closed) {
          const body = s.slice(inner), e = new RegExp(String.raw`\s*(\\?[ \t]*\r?\n\s*|\s)(${OPT}(?=\s|$)|https?:\/\/)`).exec(body);
          reopen(e && e.index ? inner + e.index : inner + body.replace(/[\s\\]+$/, '').length);
        }
        continue;
      }
      if (/[;|<>]/.test(c) && !/^https?:/i.test(t.v)) break;
      if (c === '&') amp = true;
      if (c === '$' && /[A-Za-z_{(]/.test(s[i + 1] || '')) bad(i, i + (/^\$(\w+|\{[^}]*\})/.exec(s.slice(i))?.[0].length || 1), 'This shell variable has no value here. Replace it with the real value.', undefined, 'warning');
      put(c, i, i + 1); i++;
    }
    t.end = i;
    if (amp && !t.q) bad(t.start, t.end, 'Put quotes around this. Without them the shell cuts it at the first &.', sq(t.v));
    if (t.end === t.start) { i++; continue; }
    tokens.push(t);
  }
  return tokens;
}

export function analyze(s) {
  const issues = [], bad = (from, to, msg, text, level = 'error') => issues.push({ from, to, msg, text, level });
  const done = request => ({ issues: issues.sort((a, b) => a.from - b.from), request: issues.some(x => x.level === 'error') ? null : request });
  if (!s.trim()) { bad(0, 0, 'Paste a curl command.'); return done(); }
  if (/[\^`][ \t]*\r?\n/.test(s) || /\^"/.test(s)) {
    const caret = /\^["\r\n ]/.test(s); bad(s.search(/[\^`]/), s.search(/[\^`]/) + 1, `This is written for Windows ${caret ? 'Command Prompt' : 'PowerShell'}.`);
    Object.assign(issues[0], { from: 0, to: s.length, at: s.search(/[\^`]/), text: caret ? s.replace(/\^[ \t]*\r?\n/g, '\\\n').replace(/\^\\\^"/g, '\\"').replace(/\^(.)/g, '$1') : s.replace(/`[ \t]*\r?\n/g, '\\\n') }); return done();
  }
  const T = tokenize(s, bad); if (!T.length) { bad(0, 0, 'Paste a curl command.'); return done(); }
  // replaces characters a..b of a token's value, written so the shell reads it back correctly
  const fix = (t, a, b, msg, text, level) => {
    let from = a < t.v.length ? t.from[a] : t.v.length ? t.to.at(-1) : t.start, to = b > a ? t.to[b - 1] : from;
    if (t.q === "'") { // the four characters '\'' stand for one apostrophe, so replace or insert around all of them
      const esc = p => s.slice(p - 1, p + 3) === "'\\''";
      if (b > a) { if (esc(t.from[a])) from--; if (esc(t.from[b - 1])) to++; } else if (a < t.v.length) { if (esc(from)) to = --from; } else if (a && esc(t.from[a - 1])) to = ++from;
    }
    if (t.q === 'raw' || t.q === 'mixed' || (!t.q && text && /[\s"'&;|<>$\\]/.test(text))) return bad(from, to, msg, t.q === 'raw' ? undefined : text === undefined ? undefined : t.q ? undefined : sq(text), level);
    bad(from, to, msg, text === undefined ? undefined : t.q === "'" ? text.replace(/'/g, "'\\''") : t.q === '"' ? text.replace(/(["\\$`])/g, '\\$1') : t.q === '$' ? text.replace(/(['\\])/g, '\\$1').replace(/\n/g, '\\n') : text, level);
  };
  let k = 0;
  if (T[0].v === '$' || T[0].v === '>') { bad(T[0].start, T[0].end, 'Remove the prompt sign from the start.', ''); k = 1; }
  const c0 = T[k];
  if (c0?.v === 'curl' || c0?.v === 'curl.exe') k++;
  else if (c0 && /^[a-z]{3,6}$/i.test(c0.v) && !METHODS.includes(c0.v.toUpperCase()) && distance(c0.v.toLowerCase(), 'curl') <= 2) { bad(c0.start, c0.end, `“${c0.v}” should be curl.`, 'curl'); k++; }
  else if (c0) bad(c0.start, c0.start, 'The command must start with curl.', 'curl ');
  const r = { method: '', url: '', headers: [], body: null, follow: false, insecure: false, timeout: 0 }, data = [], form = [], dataTokens = [];
  let urlToken, get = false, head = false, json = false, notes = new Set();
  const has = n => r.headers.some(h => h[0].toLowerCase() === n), set = (n, v) => { if (!has(n.toLowerCase())) r.headers.push([n, v]); };
  const isOpt = t => t && !t.q && /^-{1,2}[A-Za-z]/.test(t.v) && (LONG.includes(t.v.replace(/^--?/, '')) || VALUE[t.v[1]] || FLAG[t.v[1]]);
  function header(t, at) {
    const h = t.v.slice(at);
    if (!h.trim()) return fix(t, at, t.v.length, 'This header is empty.');
    if (h[0] === '@') return fix(t, at, t.v.length, 'A web page can’t read headers from a file. Write them here.');
    if (/^[^\s:]+;$/.test(h)) return r.headers.push([h.slice(0, -1), '']);
    const m = /^([^\s:=]+)(\s*)(:?)/.exec(h);
    if (!m) return fix(t, at, at + 1, 'A header must start with its name, such as Accept: application/json.');
    const e = at + m[1].length;
    if (!m[3]) { const eq = /^\s*=\s*/.exec(h.slice(m[1].length)), gap = eq || /^\s+/.exec(h.slice(m[1].length)); return fix(t, e, e + (gap?.[0].length || 0), `A colon is missing after “${m[1]}”.`, gap ? ': ' : undefined); }
    if (m[2]) fix(t, e, e + m[2].length, 'Remove the space before the colon.', '');
    if (!/^[!#$%&'*+.^_`|~\w-]+$/.test(m[1])) return fix(t, at, e, `“${m[1]}” is not a valid header name.`);
    const v = h.slice(m[0].length).trim(); if (/[^\x20-\x7e\t\x80-\xff]/.test(v)) return fix(t, e + 1, t.v.length, 'This header has characters that headers can’t carry.');
    if (v) r.headers.push([m[1], v]);
  }
  function url(t, at = 0) {
    if (urlToken) return bad(t.start, t.end, 'There is more than one address. Keep one.');
    urlToken = t; let u = t.v.slice(at);
    const m = /^([a-z]{3,6})(:\/\/|:\/|;\/\/|\/\/|:)(?=[^/])/i.exec(u), sch = m?.[1].toLowerCase();
    const near = m && (/^https?$/.test(sch) ? sch : m[2].includes('/') ? !/^(s?ftps?|wss?|file|smtps?)$/.test(sch) && nearest(sch, ['https', 'http'], sch.length > 4 ? 2 : 1) : '');
    if (near && (m[2] !== '://' || sch !== near)) { fix(t, at, at + m[0].length, `The address should start with ${near}://.`, near + '://'); u = near + '://' + u.slice(m[0].length); }
    else if (!/^[a-z][a-z\d+.-]*:\/\//i.test(u)) { const p = /^(localhost|127\.|10\.|192\.168\.)/.test(u) ? 'http://' : 'https://'; fix(t, at, at, `The address has no ${p}, so ${p} is used.`, p, 'warning'); u = p + u; }
    else if (!/^https?:/i.test(u)) return fix(t, at, t.v.length, 'Only http and https addresses work here.');
    for (const x of u.matchAll(/\s/g)) { const p = at + x.index - (u.length - (t.v.length - at)); fix(t, p, p + 1, 'An address can’t contain a space.', '%20'); }
    try { const p = new URL(u.trim().replace(/\s/g, '%20')); if (!p.hostname) throw 0; r.url = p.href; if (p.username) { set('Authorization', 'Basic ' + b64(`${decodeURIComponent(p.username)}:${decodeURIComponent(p.password)}`)); p.username = p.password = ''; r.url = p.href; } } catch { fix(t, at, t.v.length, 'This is not a valid address.'); }
  }
  function option(name, t, at) {
    const v = t.v.slice(at); let x;
    if (IGNORED[name]) return notes.add(IGNORED[name]);
    switch (name) {
      case 'request': {
        const up = v.toUpperCase(); r.method = up; if (METHODS.includes(v)) return;
        const n = METHODS.includes(up) ? up : nearest(up, METHODS, 2); if (n) { r.method = n; return fix(t, at, t.v.length, `“${v}” should be ${n}.`, n); }
        if (!/^[A-Z]+$/.test(v)) fix(t, at, t.v.length, 'This is not a valid method.'); return;
      }
      case 'header': return header(t, at);
      case 'url': return url(t, at);
      case 'data': case 'data-binary': case 'data-ascii': case 'json': if (v[0] === '@') return fix(t, at, t.v.length, 'A web page can’t read a file by its name. Paste the file’s content here.'); // falls through
      case 'data-raw': if (name === 'json') json = true; dataTokens.push([t, at]); return data.push([v, name === 'json']);
      case 'data-urlencode': x = /^([^=@]*)([=@])([^]*)$/.exec(v); if (x?.[2] === '@') return fix(t, at, t.v.length, 'A web page can’t read a file by its name.'); return data.push([x ? (x[1] ? x[1] + '=' : '') + encodeURIComponent(x[3]) : encodeURIComponent(v)]);
      case 'url-query': return (r.query ||= []).push(v);
      case 'form': case 'form-string': x = /^([^=]+)=([^]*)$/.exec(v); if (!x) return fix(t, at, t.v.length, 'A form field must look like name=value.'); if (name === 'form' && /^[@<]/.test(x[2])) return fix(t, at, t.v.length, 'File uploads don’t work here, because a web page can’t read a file by its name.'); return form.push([x[1], name === 'form' ? x[2].replace(/;type=[^;]*$/, '') : x[2]]);
      case 'user': return set('Authorization', 'Basic ' + b64(v.includes(':') ? v : v + ':'));
      case 'oauth2-bearer': return set('Authorization', 'Bearer ' + v);
      case 'user-agent': return set('User-Agent', v); case 'referer': return set('Referer', v); case 'range': return set('Range', 'bytes=' + v);
      case 'cookie': return v.includes('=') ? set('Cookie', v) : fix(t, at, t.v.length, 'A web page can’t read a cookie file. Write the cookie as name=value.');
      case 'max-time': return Number(v) > 0 ? r.timeout = Number(v) * 1000 : fix(t, at, t.v.length, 'This must be a number of seconds.');
    }
  }
  const flag = n => { if (IGNORED[n]) notes.add(IGNORED[n]); if (n === 'location' || n === 'location-trusted') r.follow = true; if (n === 'insecure') r.insecure = true; if (n === 'get') get = true; if (n === 'head') head = true; };
  const withValue = (name, t, label) => {
    const v = T[k];
    if (!v || (isOpt(v) && name !== 'data-raw')) return bad(t.start, t.end, `${label} needs a value after it.`);
    k++;
    if (name === 'header' && !v.q) { // -H Accept: text/html, with no quotes around it
      let e = k; while (T[e] && !isOpt(T[e]) && !/^https?:\/\//.test(T[e].v) && !T[e].q && /^[^\s]*:/.test(v.v)) e++;
      if (e > k) { const raw = T.slice(k - 1, e).map(x => x.v).join(' '); bad(v.start, T[e - 1].end, 'Put quotes around the whole header.', sq(raw)); k = e; const m = /^([^:]+):\s*(.*)$/.exec(raw); if (m) r.headers.push([m[1], m[2]]); return; }
    }
    option(name, v, 0);
  };
  while (k < T.length) {
    const t = T[k++]; let v = t.v;
    if (!t.q && /^[–—−]/.test(v)) { const w = v.replace(/^[–—−-]+/, ''), d = w.length > 1 && LONG.some(x => distance(w, x) <= 1) ? '--' : '-'; bad(t.start, t.end, `This is a long dash from a document. Use ${d}.`, d + w); v = t.v = d + w; }
    if (t.q || v[0] !== '-' || v === '-') {
      if (/^[{[]/.test(v) && !urlToken?.x && t.q) { bad(t.start, t.start, 'The body needs -d before it.', '-d '); dataTokens.push([t, 0]); data.push([v]); }
      else if (/^[A-Za-z][\w-]*:\s/.test(v)) { bad(t.start, t.start, 'The header needs -H before it.', '-H '); header(t, 0); }
      else if (METHODS.includes(v)) { bad(t.start, t.start, 'The method needs -X before it.', '-X '); r.method = v; }
      else if (urlToken && !/^[a-z]+:?\/\//i.test(v)) bad(t.start, t.end, `“${v.slice(0, 40)}” is not expected here. If it belongs to the option before it, put quotes around both parts.`);
      else url(t);
      continue;
    }
    if (v.startsWith('--')) {
      let n = v.slice(2);
      const eq = n.indexOf('=');
      if (eq > 0 && LV.has(n.slice(0, eq))) { bad(t.from[2 + eq], t.to[2 + eq], 'curl needs a space here, not an equals sign.', ' '); option(n.slice(0, eq), t, 3 + eq); continue; }
      if (!LONG.includes(n)) {
        const g = n.length === 1 && (VALUE[n] || FLAG[n]) ? '-' + n : (x => x && '--' + x)(LONG.find(x => x === n.toLowerCase()) || nearest(n.toLowerCase(), LONG, n.length < 5 ? 1 : 2));
        bad(t.start, t.end, g ? `There is no option ${v}. Did you mean ${g}?` : `curl has no option ${v}, or this tool doesn’t know it.`, g); if (!g) continue;
        n = g.startsWith('--') ? g.slice(2) : VALUE[n] || FLAG[n];
      }
      LV.has(n) ? withValue(n, t, '--' + n) : flag(n); continue;
    }
    const w = v.slice(1), long = w.length > 2 && (LONG.includes(w) ? w : w.length > 4 && !/^[XHdu]/.test(w) && nearest(w, LONG, 1));
    if (long) { bad(t.start, t.end, `Long options need two dashes: --${long}.`, '--' + long); LV.has(long) ? withValue(long, t, '--' + long) : flag(long); continue; }
    for (let p = 1; p < v.length; p++) {
      const c = v[p];
      if (VALUE[c]) { if (p + 1 < v.length) option(VALUE[c], t, p + 1); else withValue(VALUE[c], t, '-' + c); break; }
      if (FLAG[c]) { flag(FLAG[c]); continue; }
      const o = c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase(), g = VALUE[o] || (c === 'h' && 'header') ? (c === 'h' ? 'H' : o) : '';
      bad(t.from[p], t.to[p], g ? `There is no option -${c}. Did you mean -${g}?` : `curl has no option -${c}, or this tool doesn’t know it.`, g || undefined);
      if (g) { if (p + 1 < v.length) option(VALUE[g], t, p + 1); else withValue(VALUE[g], t, '-' + g); } break;
    }
  }
  if (!urlToken) bad(s.trimEnd().length, s.trimEnd().length, 'The address of the API is missing.');
  const type = r.headers.find(h => h[0].toLowerCase() === 'content-type')?.[1] || '';
  if (data.length) {
    r.body = data.map((d, i) => (i && !(d[1] && data[i - 1][1]) ? '&' : '') + d[0]).join('');
    const looks = /^\s*[{[]/.test(r.body);
    if (dataTokens.length === 1 && data.length === 1 && r.body.trim() && (json || /json/i.test(type) || (looks && !type))) {
      const [t, at] = dataTokens[0], j = parseJson(r.body);
      if (t.q !== 'raw' || !j.issues.length) for (const x of j.issues) fix(t, at + x.from, at + x.to, 'In the JSON body: ' + x.msg, x.text);
      if (looks && !type && !json && !issues.some(x => x.level === 'error')) bad(t.end, t.end, 'The body looks like JSON, but no header says so. curl will label it as form data.', " -H 'Content-Type: application/json'", 'warning');
    }
    if (get) { r.url += (r.url.includes('?') ? '&' : '?') + r.body; r.body = null; }
    else if (json) { set('Content-Type', 'application/json'); set('Accept', 'application/json'); } else set('Content-Type', 'application/x-www-form-urlencoded');
  }
  if (r.query) r.url += (r.url.includes('?') ? '&' : '?') + r.query.join('&');
  if (form.length) {
    if (data.length) bad(0, 0, 'Use either -d or -F, not both.');
    const b = '----toolbox7MA4YWxkTrZu0gW'; r.headers = r.headers.filter(h => h[0].toLowerCase() !== 'content-type'); set('Content-Type', 'multipart/form-data; boundary=' + b);
    r.body = form.map(([n, v]) => `--${b}\r\nContent-Disposition: form-data; name="${n.replace(/"/g, '%22')}"\r\n\r\n${v}\r\n`).join('') + `--${b}--\r\n`;
  }
  r.method ||= head ? 'HEAD' : r.body !== null ? 'POST' : 'GET'; delete r.query;
  if (notes.size) bad(0, 0, `Not supported here, so it is ignored: ${[...notes].join(', ')}.`, undefined, 'warning');
  return done(r);
}
function b64(s) { let o = ''; for (const b of new TextEncoder().encode(s)) o += String.fromCharCode(b); return btoa(o); }
// Applies every safe repair, checking again after each round because one mistake can hide another.
export function fixAll(s) {
  for (let n = 0; n < 40; n++) {
    const f = analyze(s).issues.filter(x => x.level === 'error' && x.text !== undefined); if (!f.length) break;
    const next = applyFixes(s, f); if (next === s) break; s = next;
  }
  return s;
}
export { applyFixes };
