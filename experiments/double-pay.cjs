// How many orders does one purchase create? Three versions of a small shop, four ways to press Pay twice.
const http = require('node:http'), { chromium } = require('playwright');
let orders = [], keys = new Map();
const html = v => `<button id="pay">Pay</button><p id="msg"></p><script>const cart='cart-1';pay.onclick=async()=>{${v === 'none' ? '' : 'pay.disabled=true;'}try{const r=await fetch('/pay?v=${v}',{method:'POST',headers:{'Idempotency-Key':cart},signal:AbortSignal.timeout(300)});msg.textContent='Order '+(await r.json()).id}catch{msg.textContent='Network problem. Try again.';pay.disabled=false}}</script>`;
let slow = false;
const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), v = u.searchParams.get('v'); if (u.pathname !== '/pay') { r.setHeader('content-type', 'text/html'); return r.end(html(v)); }
  const k = q.headers['idempotency-key']; let id; if (v === 'key' && keys.has(k)) id = keys.get(k); else { orders.push(k); id = orders.length; keys.set(k, id); }
  const wait = slow ? 600 : 100; slow = false; setTimeout(() => r.end(JSON.stringify({ id })), wait); });
const acts = {
  'Double click': async (c, u) => { const p = await c.newPage(); await p.goto(u); await p.dblclick('#pay'); await p.waitForTimeout(400); },
  'Reply is lost, user tries again': async (c, u) => { slow = true; const p = await c.newPage(); await p.goto(u); await p.click('#pay'); await p.waitForFunction(() => msg.textContent.startsWith('Network')); await p.click('#pay'); await p.waitForTimeout(400); },
  'Same cart open in two tabs': async (c, u) => { const [a, b] = [await c.newPage(), await c.newPage()]; await a.goto(u); await b.goto(u); await a.click('#pay'); await b.click('#pay'); await a.waitForTimeout(400); },
  'Two direct API calls': async (c, u) => { await Promise.all([0, 1].map(() => c.request.post(u.replace('/?', '/pay?'), { headers: { 'Idempotency-Key': 'cart-1' } }))); },
};
srv.listen(0, '127.0.0.1', async () => { const b = await chromium.launch(), base = `http://127.0.0.1:${srv.address().port}/?v=`;
  for (const [v, name] of [['none', 'No protection'], ['button', 'Button is disabled after a click'], ['key', 'Server checks an idempotency key too']]) for (const [a, f] of Object.entries(acts)) { orders = []; keys = new Map(); const c = await b.newContext(); await f(c, base + v); await c.close(); console.log(`${name} | ${a}: ${orders.length} order(s)`); }
  await b.close(); srv.closeAllConnections(); srv.close(); });
