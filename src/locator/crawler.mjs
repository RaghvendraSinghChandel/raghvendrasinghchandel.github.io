// Page crawler and locator generator. It runs on your computer, and nothing you type leaves it except to the site you crawl.
// Set up once:  npm install playwright-core
// Run:          node crawler.mjs        Stop: Ctrl+C
import http from 'node:http'; import { randomBytes } from 'node:crypto'; import { spawn } from 'node:child_process';
const FILES = __FILES__;
const collect = __COLLECT__;
let chromium;
for (const m of ['playwright-core', 'playwright', '@playwright/test']) { try { chromium = (await import(m)).chromium; break; } catch {} }
if (!chromium) { console.error('Run this once in the same folder, then start again:\n  npm install playwright-core'); process.exit(1); }

const TOKEN = randomBytes(18).toString('hex'), SKIP_FILE = /\.(pdf|zip|gz|dmg|exe|apk|docx?|xlsx?|pptx?|csv|png|jpe?g|gif|svg|webp|ico|mp[34]|mov|webm|css|js|json|xml|rss|woff2?)$/i;
// Links that could change something or end the session are listed, but never opened.
const RISKY = /(^|[\/?&=._-])(log-?out|sign-?out|log-?off|delete|remove|destroy|unsubscribe|deactivate|cancel|add-to-cart|checkout|approve|revoke)([\/?&=._-]|$)/i;
let job = null;
const fresh = o => ({ phase: 'working', message: 'Opening the browser…', pages: [], skipped: [], failed: [], waiting: 0, login: null, stop: false, ...o });
const sleep = ms => new Promise(r => setTimeout(r, ms));
export function clean(href, base) {
  let u; try { u = new URL(href, base); } catch { return null; } if (!/^https?:$/.test(u.protocol)) return null;
  if (!/^#!?\//.test(u.hash)) u.hash = ''; for (const k of [...u.searchParams.keys()]) if (/^(utm_|gclid|fbclid|ref$)/i.test(k)) u.searchParams.delete(k); return u.href;
}
export function robots(text) { // rules for every crawler ("*"); the longest match wins
  const rules = []; let mine = false, inRules = true;
  for (const raw of text.split(/\r?\n/)) {
    const m = /^\s*(user-agent|allow|disallow)\s*:\s*([^#]*)/i.exec(raw); if (!m) continue; const k = m[1].toLowerCase(), v = m[2].trim();
    if (k === 'user-agent') { if (inRules) mine = false; inRules = false; if (v === '*') mine = true; } else { inRules = true; if (mine && v) rules.push([k === 'allow', v]); }
  }
  return path => { let best = [-1, true]; for (const [ok, v] of rules) { const re = new RegExp('^' + v.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*+/g, '.*').replace(/\$(?!$)/g, '\\$')); if (re.test(path) && (v.length > best[0] || (v.length === best[0] && ok))) best = [v.length, ok]; } return best[1]; };
}
const USER = 'input[autocomplete="username"]:visible,input[type="email"]:visible,input[name*="user" i]:visible,input[id*="user" i]:visible,input[name*="email" i]:visible,input[id*="email" i]:visible,input[name*="login" i]:visible,input[id*="login" i]:visible,input[name*="phone" i]:visible,input[name*="mobile" i]:visible';
async function isLogin(page, status) {
  const pw = await page.locator('input[type="password"]:visible').count(); if (pw === 1) return true; if (pw > 1) return false; // two password boxes: a sign-up form
  return (status === 401 || /(^|[\/.-])(log-?in|sign-?in|auth|sso)([\/.?-]|$)/i.test(page.url())) && await page.locator(USER).count() > 0;
}
const settle = async page => { await page.waitForLoadState('load', { timeout: 8000 }).catch(() => {}); await page.waitForLoadState('networkidle', { timeout: 2500 }).catch(() => {}); };
// A page that fails can show the browser's own error page a moment later, which would break the next page too. Clear it first.
async function open(page, url) {
  for (let n = 0; ; n++) try { return await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 }); } catch (e) {
    for (let k = 0; k < 5; k++) { await sleep(300); try { await page.goto('about:blank', { timeout: 5000 }); break; } catch {} }
    if (n || !/interrupted by another navigation/.test(e.message)) throw e;
  }
}
async function signIn(page, origin, user, pass) {
  if (new URL(page.url()).origin !== origin) throw new Error('The sign-in page changed, so nothing was typed. Start again.');
  const pw = page.locator('input[type="password"]:visible').first(), submit = async f => {
    const form = f.locator('xpath=ancestor::form[1]'), b = form.locator('button[type="submit"]:visible,input[type="submit"]:visible,button:not([type]):visible');
    if (await form.count() && await b.count() === 1) await b.click(); else await f.press('Enter');
  };
  let box = page.locator(USER).first();
  if (!await box.count() && await pw.count()) box = pw.locator('xpath=preceding::input[not(@type) or @type="text" or @type="tel"][1]');
  if (await box.count()) await box.fill(user);
  if (!await pw.count()) { await submit(box); await pw.waitFor({ timeout: 10000 }); if (new URL(page.url()).origin !== origin) throw new Error('The password page is on another address, so the password was not typed. Sign in in the browser window instead.'); }
  await pw.fill(pass); await submit(pw);
  for (let i = 0; i < 40; i++) { await sleep(300); if (!await pw.count().catch(() => 1)) break; }
  await settle(page); if (await isLogin(page, 0)) throw new Error('Sign-in did not work. Check the username and password. If the site wants a code or a CAPTCHA, sign in in the browser window.');
}
const make = (page, c) => c.k === 'testid' ? page.getByTestId(c.v) : c.k === 'role' ? page.getByRole(c.role, { name: c.v, exact: true }) : c.k === 'label' ? page.getByLabel(c.v, { exact: true }) : c.k === 'placeholder' ? page.getByPlaceholder(c.v, { exact: true }) : page.locator(c.v);
async function read(page) {
  const items = await page.evaluate(`(${collect})(document)`);
  // Try each Playwright locator on the live page and keep the first that finds exactly this element.
  for (const [i, x] of items.entries()) {
    let ok = null;
    for (const c of x.pw) try { const at = await make(page, c).evaluateAll(a => a.length === 1 ? window.__locatorItems.indexOf(a[0]) : -1); if (at === i) { ok = c; break; } } catch {}
    x.checked = !!ok; x.pw = [ok || x.pw.at(-1)];
  }
  const links = await page.evaluate(() => [...document.querySelectorAll('a[href],area[href]')].map(a => a.href)); return { items, links };
}
async function crawl(j, o) {
  let browser; try {
    for (const channel of ['chrome', 'msedge', undefined]) { try { browser = await chromium.launch({ headless: o.hidden, channel }); break; } catch (e) { if (!channel) throw new Error('No browser was found. Install Google Chrome, or run: npx playwright-core install chromium'); } }
    j.browser = browser; const ctx = await browser.newContext({ acceptDownloads: false, viewport: { width: 1366, height: 850 } }), page = await ctx.newPage();
    ctx.on('page', p => { if (p !== page) p.close().catch(() => {}); }); page.on('dialog', d => d.dismiss().catch(() => {}));
    const start = clean(o.url), sites = new Set([new URL(start).origin]), queue = [start], seen = new Set(queue), done = new Map(), variants = new Map(), rules = new Map(); let asked = false, signed = false; const behind = [];
    const allowed = async u => { if (o.ignoreRobots) return true; const { origin, pathname, search } = new URL(u); if (!rules.has(origin)) { let t = ''; try { const r = await ctx.request.get(origin + '/robots.txt', { timeout: 8000 }); if (r.ok() && !/html/i.test(r.headers()['content-type'] || '')) t = await r.text(); } catch {} rules.set(origin, robots(t)); } return rules.get(origin)(pathname + search); };
    const add = u => { if (!u || seen.has(u)) return; const x = new URL(u); if (!sites.has(x.origin) || SKIP_FILE.test(x.pathname)) return; seen.add(u); if (RISKY.test(x.pathname + x.search)) return j.skipped.push({ url: u, why: 'could sign out or change data' }); const k = x.origin + x.pathname, n = (variants.get(k) || 0) + 1; variants.set(k, n); if (n > 5 && x.search) return j.skipped.push({ url: u, why: 'same page with other options' }); queue.push(u); };
    const keep = async (url, first) => {
      if (done.has(url)) return; const { items, links } = await read(page); done.set(url, 1); j.pages.push({ url, title: (await page.title()) || url, items });
      if (first && !signed) sites.add(new URL(url).origin); if (sites.has(new URL(url).origin)) links.forEach(l => add(clean(l)));
    };
    while (queue.length && j.pages.length < o.max && !j.stop) {
      const url = queue.shift(), first = !done.size; j.waiting = queue.length; j.message = `Reading ${url}`;
      if (!await allowed(url)) { j.skipped.push({ url, why: 'robots.txt asks crawlers not to open it' }); continue; }
      let status = 0; try { const before = page.url(); const r = await open(page, url); status = r?.status() || 0; if (!r && before.split('#')[0] === url.split('#')[0]) await sleep(500); } catch (e) { if (j.stop) break; j.failed.push({ url, why: /Download/.test(e.message) ? 'it is a download' : /INVALID_AUTH/.test(e.message) ? 'it needs a browser password box, which is not supported' : e.message.split('\n')[0].slice(0, 160) }); continue; }
      await settle(page); const here = clean(page.url());
      const login = await isLogin(page, status);
      if (!login && first) sites.add(new URL(here).origin);
      if (!login && !sites.has(new URL(here).origin)) { j.skipped.push({ url, why: 'it leads to another site' }); continue; }
      if (status >= 400 && !login) { j.failed.push({ url, why: `the site answered ${status}` }); continue; }
      seen.add(here); await keep(here, first && !login);
      if (login && here !== url) behind.push(url);
      if (login && !asked) {
        asked = true; let failed = '';
        for (;;) {
          const origin = new URL(page.url()).origin; j.phase = 'login'; j.message = 'This site asks you to sign in.'; j.login = { origin, url: page.url(), secure: origin.startsWith('https:') || /^http:\/\/(localhost|127\.0\.0\.1)(:|$)/.test(origin), window: !o.hidden, failed };
          const a = await new Promise(r => { j.answer = r; }); j.answer = null; j.phase = 'working'; j.login = null; if (a.action === 'skip' || j.stop) break; j.message = 'Signing in…';
          try { if (a.action === 'manual') { await settle(page); if (await isLogin(page, 0)) throw new Error('The browser window still shows a sign-in page. Finish signing in there first.'); } else await signIn(page, origin, a.user, a.pass); signed = true; break; } catch (e) { failed = /Timeout/.test(e.message) ? 'The sign-in form did not respond as expected. Try signing in in the browser window.' : e.message; }
        }
        if (signed) { const land = clean(page.url()); if (new URL(land).origin !== new URL(url).origin && !sites.has(new URL(land).origin)) sites.add(new URL(land).origin); seen.add(land); await keep(land); queue.unshift(...behind.filter(u => !done.has(u))); if (!queue.includes(start) && !done.has(start)) queue.unshift(start); }
      }
      await sleep(250);
    }
    j.waiting = queue.length; j.message = j.stop ? 'Stopped.' : queue.length ? `Reached the limit of ${o.max} pages. ${queue.length} more links were found.` : 'Finished.'; j.phase = 'done';
  } catch (e) { j.phase = 'done'; j.message = j.stop ? 'Stopped.' : e.message.split('\n')[0]; } finally { await browser?.close().catch(() => {}); j.browser = null; }
}
const server = http.createServer(async (q, a) => {
  const reply = (code, body, type = 'application/json') => { a.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'", 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' }); a.end(typeof body === 'string' ? body : JSON.stringify(body)); };
  const u = new URL(q.url, 'http://x'), host = `127.0.0.1:${server.address().port}`; if (q.headers.host !== host) return reply(403, { error: 'Not allowed.' });
  if (FILES[u.pathname]) return reply(200, FILES[u.pathname], u.pathname.endsWith('.js') ? 'text/javascript' : u.pathname.endsWith('.css') ? 'text/css' : 'text/html');
  if (q.headers['x-token'] !== TOKEN) return reply(403, { error: 'Open the address shown in the terminal.' }); // stops other web pages from using this program
  try {
    let s = ''; for await (const d of q) { s += d; if (s.length > 1e5) throw new Error('Too large.'); } const b = s ? JSON.parse(s) : {};
    if (u.pathname === '/state') return reply(200, job ? { phase: job.phase, message: job.message, waiting: job.waiting, login: job.login, skipped: job.skipped, failed: job.failed, pages: job.pages.map(p => ({ url: p.url, title: p.title, n: p.items.length })) } : { phase: 'idle' });
    if (u.pathname === '/page') return reply(200, job?.pages[Number(u.searchParams.get('i'))] || { error: 'No such page.' });
    if (u.pathname === '/start') {
      if (job && job.phase !== 'done') throw new Error('A crawl is already running.'); let url = String(b.url || '').trim(); if (url && !/^[a-z]+:\/\//i.test(url)) url = (/^(localhost|127\.|192\.168\.|10\.)/.test(url) ? 'http://' : 'https://') + url;
      if (!clean(url)) throw new Error('Check the address. It should look like https://example.com.'); job = fresh(); crawl(job, { url, max: Math.min(500, Math.max(1, Number(b.max) || 50)), hidden: !!b.hidden, ignoreRobots: !!b.ignoreRobots }); return reply(200, {});
    }
    if (u.pathname === '/login') { if (!job?.answer) throw new Error('No sign-in is waiting.'); job.answer({ action: b.action, user: String(b.user || ''), pass: String(b.pass || '') }); return reply(200, {}); }
    if (u.pathname === '/stop') { if (job) { job.stop = true; job.answer?.({ action: 'skip' }); await job.browser?.close().catch(() => {}); } return reply(200, {}); }
    reply(404, { error: 'Not found.' });
  } catch (e) { reply(400, { error: e.message }); }
});
server.listen(Number(process.env.PORT) || 0, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${server.address().port}/#${TOKEN}`; console.log(`Open this address in your browser:\n  ${url}\nPress Ctrl+C to stop.`);
  if (!process.env.NO_OPEN) { const [c, ...x] = process.platform === 'darwin' ? ['open'] : process.platform === 'win32' ? ['cmd', '/c', 'start', ''] : ['xdg-open']; spawn(c, [...x, url], { stdio: 'ignore' }).on('error', () => {}); }
});
process.on('SIGINT', async () => { await job?.browser?.close().catch(() => {}); process.exit(0); });
