// API executor helper. Sends requests for the API executor page, so the browser's CORS rule doesn't get in the way.
// Run: node api-helper.mjs     Stop: Ctrl+C
// It listens only on this computer, accepts requests only from the site below, and stores nothing.
import http from 'node:http'; import https from 'node:https'; import zlib from 'node:zlib';
const SITE = process.env.SITE || 'https://raghvendrasinghchandel.github.io', PORT = 8799, MAX = 20 * 1024 * 1024;
const UNZIP = { gzip: zlib.gunzipSync, 'x-gzip': zlib.gunzipSync, deflate: zlib.inflateSync, br: zlib.brotliDecompressSync };
function send(r, hops = 0) {
  return new Promise((ok, no) => {
    const u = new URL(r.url); if (!/^https?:$/.test(u.protocol)) throw new Error('Only http and https addresses work here.');
    const headers = {}; for (const [k, v] of r.headers) headers[k] = k in headers ? [].concat(headers[k], v) : v;
    const has = n => Object.keys(headers).some(k => k.toLowerCase() === n);
    if (!has('accept')) headers.Accept = '*/*'; if (!has('user-agent')) headers['User-Agent'] = 'api-executor-helper';
    const body = r.body === null ? null : Buffer.from(r.body); if (body && !has('content-length')) headers['Content-Length'] = body.length;
    const q = (u.protocol === 'https:' ? https : http).request(u, { method: r.method, headers, rejectUnauthorized: !r.insecure }, a => {
      const to = a.headers.location;
      if (r.follow && to && [301, 302, 303, 307, 308].includes(a.statusCode)) {
        a.resume(); if (hops >= 20) return no(new Error('Too many redirects.'));
        const next = new URL(to, u), n = { ...r, url: next.href };
        if (next.origin !== u.origin) n.headers = n.headers.filter(h => !/^(authorization|cookie|host)$/i.test(h[0])); // never pass sign-in details to another site
        if (a.statusCode === 303 && r.method !== 'HEAD' || a.statusCode < 303 && r.method === 'POST') { n.method = 'GET'; n.body = null; n.headers = n.headers.filter(h => !/^content-/i.test(h[0])); }
        return send(n, hops + 1).then(ok, no);
      }
      const parts = []; let size = 0;
      a.on('data', d => { size += d.length; if (size > MAX) { q.destroy(); no(new Error('The response is larger than 20 MB.')); } else parts.push(d); });
      a.on('error', no); a.on('end', () => {
        let b = Buffer.concat(parts); const z = UNZIP[(a.headers['content-encoding'] || '').toLowerCase()];
        try { if (z && b.length) b = z(b, { maxOutputLength: MAX }); } catch (e) { return no(new Error('The compressed response could not be opened: ' + e.message)); }
        const h = []; for (let i = 0; i < a.rawHeaders.length; i += 2) h.push([a.rawHeaders[i], a.rawHeaders[i + 1]]);
        ok({ status: a.statusCode, statusText: a.statusMessage, headers: h, url: u.href, redirected: hops > 0, body: b.toString('base64') });
      });
    });
    q.setTimeout(r.timeout || 60000, () => q.destroy(new Error('The API took too long to answer.')));
    q.on('error', e => no(new Error(e.code === 'ENOTFOUND' ? `There is no server called ${u.hostname}.` : e.code === 'ECONNREFUSED' ? `${u.host} refused the connection. Is it running?` : e.message || e.code)));
    q.end(body ?? undefined);
  });
}
http.createServer(async (q, a) => {
  const reply = (code, o) => { a.writeHead(code, { 'Content-Type': 'application/json' }); a.end(JSON.stringify(o)); };
  // Both checks matter: they stop other web pages from using this program to reach your network.
  if (q.headers.origin !== SITE || ![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(q.headers.host)) return reply(403, { error: 'Not allowed.' });
  a.setHeader('Access-Control-Allow-Origin', SITE); a.setHeader('Vary', 'Origin');
  if (q.method === 'OPTIONS') { a.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Private-Network': 'true' }); return a.end(); }
  if (q.url === '/ping') return reply(200, { helper: 1 });
  if (q.url !== '/send' || q.method !== 'POST') return reply(404, { error: 'Not found.' });
  try {
    const parts = []; let n = 0; for await (const d of q) { n += d.length; if (n > MAX) throw new Error('The request is larger than 20 MB.'); parts.push(d); }
    const r = JSON.parse(Buffer.concat(parts)), x = await send(r); console.log(`${r.method} ${new URL(r.url).origin}  ${x.status}`); reply(200, x);
  } catch (e) { reply(200, { error: e.message }); }
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is busy. The helper may already be running.` : e.message); process.exit(1); })
  .listen(PORT, '127.0.0.1', () => console.log(`API executor helper is ready for ${SITE}\nPress Ctrl+C to stop it.`));
