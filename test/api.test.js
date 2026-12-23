import test from 'node:test'; import assert from 'node:assert/strict'; import { analyze, fixAll } from '../src/api/curl.js'; import { parseJson, applyFixes, pretty } from '../src/api/json.js';
const U = 'https://api.example.com/v1', req = s => { const a = analyze(s); assert.deepEqual(a.issues.filter(x => x.level === 'error'), [], s); return a.request; };
const repair = s => { for (let n = 0; n < 20; n++) { const f = parseJson(s).issues.filter(x => x.text !== undefined); if (!f.length) break; s = applyFixes(s, f); } return JSON.parse(s); };
test('valid commands', () => {
  assert.deepEqual(req(`curl ${U}`), { method: 'GET', url: U, headers: [], body: null, follow: false, insecure: false, timeout: 0 });
  let r = req(`curl -sSL -XPUT '${U}?a=1&b=2' \\\n  -H 'Content-Type: application/json' -H "X-A: it's" \\\n -d '{"n": "O'\\''Brien"}' -u user:pä -k`);
  assert.equal(r.method, 'PUT'); assert.equal(r.url, U + '?a=1&b=2'); assert.equal(r.body, `{"n": "O'Brien"}`); assert.ok(r.follow && r.insecure);
  assert.deepEqual(r.headers, [['Content-Type', 'application/json'], ['X-A', "it's"], ['Authorization', 'Basic ' + Buffer.from('user:pä').toString('base64')]]);
  r = req(`curl ${U} -d a=1 -d b=2`); assert.equal(r.method, 'POST'); assert.equal(r.body, 'a=1&b=2'); assert.equal(r.headers[0][1], 'application/x-www-form-urlencoded');
  assert.equal(req(`curl -G ${U} -d a=1 --data-urlencode 'q=x y&z'`).url, U + '?a=1&q=x%20y%26z'); assert.equal(req(`curl -I ${U}`).method, 'HEAD');
  assert.equal(req(`curl --json '{"a":1}' ${U}`).headers[0][1], 'application/json'); assert.equal(req(`curl ${U} --data-raw $'{"a":"it\\'s\\\\n"}' -H 'content-type: application/json'`).body, `{"a":"it's\\n"}`);
  assert.equal(req(`curl "${U}" -d "{\\"a\\": \\"b\\"}"`).body, '{"a": "b"}'); assert.match(req(`curl -F name=Asha ${U}`).body, /name="name"\r\n\r\nAsha\r\n/);
  assert.equal(req(`curl ${U} | jq .`).url, U); assert.equal(req(`curl -H 'Authorization: Bearer a.b-c_d==' ${U}`).headers[0][1], 'Bearer a.b-c_d==');
});
const J = { 'content-type': 'application/json' };
const CASES = [ // broken command, expected method, url, body, headers
  [`crul ${U}`], [`$ curl ${U}`], [`curld -X GET ${U}`], [U], [`curl htps://api.example.com/v1`], [`curl https//api.example.com/v1`], [`curl https:/api.example.com/v1`],
  [`curl -X PSOT ${U}`, 'POST'], [`curl -x`, null], [`curl -X post ${U}`, 'POST'], [`curl --reqest DELETE ${U}`, 'DELETE'], [`curl -request DELETE ${U}`, 'DELETE'], [`curl DELETE ${U}`, 'DELETE'],
  [`curl —request POST ${U}`, 'POST'], [`curl –X POST ${U}`, 'POST'], [`curl --X POST ${U}`, 'POST'], [`curl --request=POST ${U}`, 'POST'],
  [`curl ${U}?a=1&b=2`, 'GET', U + '?a=1&b=2'], [`curl '${U}/a b'`, 'GET', U + '/a%20b'],
  [`curl “${U}” -H ‘Accept: text/html’`, 'GET', U, null, { accept: 'text/html' }],
  [`curl ${U} -H Accept: text/html -H 'X-B: 2'`, 'GET', U, null, { accept: 'text/html', 'x-b': '2' }],
  [`curl ${U} -H 'Accept text/html'`, 'GET', U, null, { accept: 'text/html' }], [`curl ${U} -H 'Authorization=Bearer abc'`, 'GET', U, null, { authorization: 'Bearer abc' }],
  [`curl ${U} -h 'Accept: a/b'`, 'GET', U, null, { accept: 'a/b' }], [`curl ${U} 'Accept: a/b'`, 'GET', U, null, { accept: 'a/b' }], [`curl ${U} -H 'Accept : a/b'`, 'GET', U, null, { accept: 'a/b' }],
  [`curl ${U} -H 'Accept: a/b`, 'GET', U, null, { accept: 'a/b' }], [`curl ${U} -H 'Accept: a/b -H 'X-B: 2'`, 'GET', U, null, { accept: 'a/b', 'x-b': '2' }],
  [`curl ${U} \\\n -H 'Accept: a/b \\\n -H 'X-B: 2' \\\n -H 'X-C: 3'`, 'GET', U, null, { accept: 'a/b', 'x-b': '2', 'x-c': '3' }],
  [`curl -H "Accept: a/b ${U}`, 'GET', U, null, { accept: 'a/b' }],
  [`curl ${U} \\  \n -X POST`, 'POST'], [`curl ${U}\n -X POST`, 'POST'], [`curl ${U} \\\n -X POST \\`, 'POST'], [`curl -X POST ^\n "${U}" ^\n -H "X-B: 2"`, 'POST', U, null, { 'x-b': '2' }], [`curl -X POST \`\n '${U}'`, 'POST'],
  ...[`-d '{"a":1,"b":"x",}'`, `-d "{"a":1,"b":"x"}"`, `-d {"a":1,"b":"x"}`, `-d {"a": 1, "b": "x"}`, `-d "{'a':1,'b':'x'}"`, `-d '{a:1,b:"x"}'`, `-d '{"a":1 "b":"x"}'`, `-d '{"a":1,"b":"x"'`, `-d '{"a":1,"b":"x}'`, `-d '{"a" 1,"b":"x"}'`, `-d '{“a”:1,“b”:“x”}'`, `-d '{"a":1,"b":"x"}}'`, `-d '{"a":1,"b":"x"}`, `-d '{\n "a": 1\n "b": "x"\n}'`, `-d "{\\"a\\":1,\\"b\\":\\"x\\",}"`, `-d '{"a":1,"b":x}'`, `'{"a":1,"b":"x"}'`]
    .map(b => [`curl ${U} -H 'Content-Type: application/json' ${b}`, 'POST', U, { a: 1, b: 'x' }, J]),
  [`curl ${U} -H 'Content-Type: application/json' -d '{"a":"it's ok"}'`, 'POST', U, { a: "it's ok" }, J],
  [`crul --reqest PSOT htp://api.example.com/v1 \\ \n -H “Content-Type application/json” \n -d {'a': True, b: [1,2,],}`.replace('htp', 'htps'), 'POST', U, { a: true, b: [1, 2] }, J],
];
for (const [s, method = 'GET', url = U, body = null, headers = {}] of CASES) test('repairs ' + JSON.stringify(s).slice(0, 110), () => {
  const e = analyze(s).issues.filter(x => x.level === 'error'); assert.ok(e.length); for (const x of e) assert.ok(x.from >= 0 && x.to <= s.length && x.from <= x.to);
  const out = fixAll(s), a = analyze(out); if (!method) return assert.equal(a.request, null);
  assert.deepEqual(a.issues.filter(x => x.level === 'error').map(x => x.msg), [], out);
  assert.equal(a.request.method, method, out); assert.equal(a.request.url, url, out); if (body) assert.deepEqual(JSON.parse(a.request.body), body, out); else assert.equal(a.request.body, null, out);
  const h = Object.fromEntries(a.request.headers.map(([k, v]) => [k.toLowerCase(), v])); for (const k in headers) assert.equal(h[k], headers[k], out);
});
test('points at the right place', () => {
  const s = `curl ${U} \\\n  --heder 'A: b'`, x = analyze(s).issues[0]; assert.equal(s.slice(x.from, x.to), '--heder'); assert.match(x.msg, /--header/);
  const b = `curl ${U} -H 'content-type: application/json' -d '{"a": 1, "b" 2}'`, y = analyze(b).issues[0]; assert.equal(b.slice(0, y.from).slice(-3), '"b"');
});
test('says no when it cannot repair', () => { for (const s of ['', 'curl', 'curl -X POST', `curl ${U} -d @file.json`, `curl ${U} -F f=@a.png`, `curl ${U} -H`, 'curl ftp://x.com/a', `curl ${U} --zzzzzzzz`]) assert.equal(analyze(fixAll(s)).request, null, s); });
test('warnings do not block', () => { const a = analyze(`curl api.example.com -d '{"a":1}'`); assert.equal(a.issues.length, 2); assert.equal(a.request.url, 'https://api.example.com/'); });
test('json repairs', () => {
  for (const [s, v] of [["{'a':'b'}", { a: 'b' }], ['[1,,2]', [1, 2]], ['{"a":[1,2}', { a: [1, 2] }], ['[{"a":1]', [{ a: 1 }]], ['{"a":"say "hi" now"}', { a: 'say "hi" now' }], ['{"a": .5, "b": 007, "c": None}', { a: .5, b: 7, c: null }], ['{"a":"x\ny z"}', { a: 'x\ny z' }], ['{"a":"b, "c":1}', { a: 'b', c: 1 }], ['{"a":1 /* n */, // m\n"b":2}', { a: 1, b: 2 }], ['{"p":"C:\\dir"}', { p: 'C:\\dir' }], ['{"a":}', { a: null }], ['{a=1; b=>2}', { a: 1, b: 2 }]]) assert.deepEqual(repair(s), v, s);
});
test('keeps numbers exact and matches JSON.parse', () => {
  const s = '{"id":12345678901234567890,"n":1.10,"e":[],"o":{},"s":"\\u0905\\n\\"","l":[true,null,{"x":-2e5}]}', p = parseJson(s); assert.deepEqual(p.issues, []);
  assert.match(pretty(p.node), /12345678901234567890/); assert.match(pretty(p.node), /1\.10/); assert.equal(pretty(p.node), JSON.stringify(JSON.parse(s), null, 2).replace('12345678901234567000', '12345678901234567890').replace('"n": 1.1,', '"n": 1.10,').replace('-200000', '-2e5'));
});
test('never hangs or throws on damaged input', () => {
  const base = `curl -X POST '${U}?a=1&b=2' \\\n -H "Content-Type: application/json" -d '{"a":[1,{"b":"it"}],"c":null}'`; let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  for (let n = 0; n < 3000; n++) { let s = base; for (let k = 0; k <= n % 4; k++) { const p = rnd(s.length); s = s.slice(0, p) + ['', '"', "'", '\\', '\n', '{', ',', '“', ' ', '—', ':', '$'][rnd(12)] + s.slice(p + rnd(3)); } analyze(fixAll(s)); }
});
