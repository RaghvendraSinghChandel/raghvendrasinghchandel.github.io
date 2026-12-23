// App crawler and locator generator for Android. It runs on your computer and talks to your phone or emulator through adb.
// Run: node app-crawler.mjs        Stop: Ctrl+C
import http from 'node:http'; import { randomBytes } from 'node:crypto'; import { spawn } from 'node:child_process'; import { existsSync } from 'node:fs'; import { homedir } from 'node:os'; import { join } from 'node:path';
const FILES = __FILES__;
__LIB__
const win = process.platform === 'win32', H = homedir(), ADB = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, join(H, 'Library/Android/sdk'), join(H, 'Android/Sdk'), join(H, 'AppData/Local/Android/Sdk')].filter(Boolean).map(d => join(d, 'platform-tools', win ? 'adb.exe' : 'adb')).find(existsSync) || 'adb';
const sleep = ms => new Promise(r => setTimeout(r, ms)), TOKEN = randomBytes(18).toString('hex');
function adb(args, { input, timeout = 30000 } = {}) {
  return new Promise((ok, no) => {
    const p = spawn(ADB, args), out = [], err = []; const t = setTimeout(() => { p.kill(); no(new Error('The phone did not answer in time.')); }, timeout);
    p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => err.push(d)); p.stdin.on('error', () => {});
    p.on('error', e => { clearTimeout(t); no(new Error(e.code === 'ENOENT' ? 'adb was not found. Install Android Studio or the Android platform tools.' : e.message)); });
    p.on('close', c => { clearTimeout(t); const s = Buffer.concat(out).toString(); if (c && !s) no(new Error(Buffer.concat(err).toString().trim().split('\n')[0] || 'adb failed.')); else ok(s); }); p.stdin.end(input);
  });
}
const quote = s => `'${s.replace(/'/g, "'\\''")}'`;
// Taps that could spend money, send something, delete something or end the session are listed, but never made.
const RISKY = /\b(log ?-?out|sign ?-?out|delete|remove|erase|reset|clear|uninstall|deactivate|disable|pay|buy|purchase|checkout|place order|order now|subscribe|unsubscribe|send|post|publish|share|call|dial|transfer|withdraw|donate|block|report|submit|confirm|accept|agree|allow|install|update|record|save)\b/i;
const LOGIN = /\b(log ?-?in|sign ?-?in|otp|one.time|verification code|mobile number|phone number)\b/i;
let job = null; const fresh = () => ({ phase: 'working', message: 'Opening the app…', pages: [], skipped: [], failed: [], waiting: 0, login: null, stop: false });

class Phone {
  constructor(serial, pkg) { this.s = serial; this.pkg = pkg; }
  sh(cmd, o) { return adb(['-s', this.s, 'shell', cmd], o); }
  async dump() {
    for (let n = 0; n < 5; n++) { const x = await adb(['-s', this.s, 'exec-out', 'uiautomator dump /dev/tty'], { timeout: 25000 }).catch(() => ''); const m = /<\?xml[^]*<\/hierarchy>/.exec(x); if (m) return m[0]; await sleep(700); }
    throw new Error('The screen could not be read. It may be playing a video or an animation.');
  }
  async launch(clean) {
    if (clean) await this.sh(`am force-stop ${this.pkg}`);
    const a = (await this.sh(`cmd package resolve-activity --brief -c android.intent.category.LAUNCHER ${this.pkg}`)).trim().split(/\s+/).pop();
    if (!a.includes('/')) throw new Error('This app has no screen that can be opened from the launcher.'); await this.sh(`am start -W -n ${quote(a)}`); await sleep(1200);
  }
  tap([l, t, r, b]) { return this.sh(`input tap ${(l + r) >> 1} ${(t + b) >> 1}`); }
  back() { return this.sh('input keyevent 4'); }
  async hideKeyboard() { if (/mInputShown=true/.test(await this.sh('dumpsys input_method | grep mInputShown'))) { await this.back(); await sleep(500); } }
  async type(s) { if (/[^\x20-\x7e]/.test(s)) throw new Error('adb can only type plain English letters, digits and symbols. Type it on the phone instead.'); for (const p of s.match(/[^ ]+| /g) || []) await adb(['-s', this.s, 'shell'], { input: `input text ${quote(p === ' ' ? '%s' : p)}\nexit\n` }); } // sent through stdin, so it never shows in the process list
  async activity() { return /(?:mCurrentFocus|topResumedActivity|mResumedActivity)[^\n]*?\s[\w.]+\/([\w.$]+)/.exec(await this.sh('dumpsys activity activities | grep -E "topResumedActivity|mResumedActivity"'))?.[1] || ''; }
}
const tidy = s => norm(s).replace(/\d+/g, '#').slice(0, 60);
async function look(ph) {
  const xml = await ph.dump(), { nodes } = screen(xml), act = await ph.activity(), pkg = nodes.find(x => x.pkg && x.pkg !== 'com.android.systemui')?.pkg || '', inScroll = x => { for (let e = x.e.up; e; e = e.up) if (e.a.scrollable === 'true') return true; return false; };
  const fixed = [], ids = new Set(), texts = new Set(), heads = []; let title = '';
  for (const x of nodes) { if (!x.shown || x.edit) continue; const t = tidy(x.text) || tidy(x.desc); if (inScroll(x)) { if (x.id) ids.add(x.id); if (t) texts.add(t); } else { if (x.id) fixed.push(x.id); if (t) fixed.push(t); if (norm(x.text) && !x.click) heads.push(norm(x.text).slice(0, 50)); } if (x.sel && t) fixed.push('on:' + t); else if (x.sel && x.id) fixed.push('on:' + x.id); }
  const box = nodes.filter(x => x.scroll && x.b[3] - x.b[1] > 300).sort((a, b) => (b.b[3] - b.b[1]) - (a.b[3] - a.b[1]))[0]; title = heads[0] || norm(nodes.find(x => x.shown && !x.edit && norm(x.text))?.text) || norm(nodes.find(x => x.shown && norm(x.desc))?.desc);
  return { xml, nodes, act, pkg, box, heads, title: title.slice(0, 50), key: act + '|' + [...new Set(fixed)].sort().join('|'), ids, texts };
}
const overlap = (a, b) => { if (!a.size || !b.size) return a.size === b.size ? 1 : 0; let n = 0; for (const x of a) if (b.has(x)) n++; return n / Math.min(a.size, b.size); };
const same = (p, v) => p.key === v.key && (p.ids.size || v.ids.size ? overlap(p.ids, v.ids) >= .5 : overlap(p.texts, v.texts) >= .3);
const where = x => { const a = []; for (let e = x.e; e.up; e = e.up) a.push(e.a.class); return a.join('<'); };
// One name for a thing to tap, and one name for the group of alike rows it belongs to
const toggles = x => { const go = e => e.a.checkable === 'true' || /Switch|CheckBox|RadioButton|ToggleButton/.test(e.a.class || '') || e.kids.some(go); return go(x.e); };
const label = x => { const q = [x.e]; while (q.length) { const e = q.shift(), t = norm(e.a.text) || norm(e.a['content-desc']); if (t) return t; q.push(...e.kids); } return ''; };
const mark = x => [x.id, x.cls, label(x)].join('~'), group = x => x.id + '~' + where(x);
async function crawl(j, o) {
  const ph = new Phone(o.serial, o.pkg), pages = []; let asked = false, rootAt = 0, taps = 0; const begin = Date.now();
  const swipe = (v, up) => { const [l, t, r, b] = v.box.b, x = (l + r) >> 1, h = b - t; return ph.sh(`input swipe ${x} ${up ? b - (h >> 2) : t + (h >> 2)} ${x} ${up ? t + (h >> 2) : b - (h >> 2)} 500`).then(() => sleep(600)); };
  const see = async () => { for (let n = 0; n < 4; n++) { const v = await look(ph); if (!/permissioncontroller|packageinstaller/.test(v.pkg)) return v; const no = v.nodes.find(x => x.click && /deny|don.t allow/i.test(x.id + ' ' + label(x))); j.skipped.push({ url: label(v.nodes.find(x => norm(x.text)) || v.nodes[0]).slice(0, 80), why: 'the app asked for a permission, and the crawler said no' }); if (no) await ph.tap(no.b); else await ph.back(); await sleep(900); } return look(ph); };
  const merge = (p, v) => { v.ids.forEach(x => p.ids.add(x)); v.texts.forEach(x => p.texts.add(x)); let fresh = 0;
    const got = collectApp(v.xml).items; for (const x of got) { const k = JSON.stringify(x.loc); if (p.seen.has(k)) continue; p.seen.add(k); p.out.items.push(x); fresh++; }
    for (const x of v.nodes) { if (!x.click || !x.shown || !x.on || x.edit || x.check || x.sel || /Switch|SeekBar|Spinner|Radio|CheckBox/.test(x.cls)) continue; const k = mark(x), g = group(x); if (p.tried.has(k)) continue; p.tried.add(k); if (toggles(x)) { const n = label(x); j.skipped.push({ get url() { return `${p.out.title}: ${n}`.slice(0, 120); }, why: 'it switches a setting on or off' }); continue; } if (/^(navigate up|back|go back|close)$/i.test(label(x))) continue; const name = label(x) || x.id.split('/').pop() || x.cls.split('.').pop();
      if (RISKY.test(`${label(x)} ${x.id.split('/').pop().replace(/_/g, ' ')}`)) { j.skipped.push({ get url() { return `${p.out.title}: ${name}`.slice(0, 120); }, why: 'could change data, send something or sign out' }); continue; }
      const n = (p.groups.get(g) || 0) + 1; p.groups.set(g, n); if (n > o.alike) { p.more++; continue; } p.todo.push({ k, name }); } return fresh; };
  const record = async (v, path) => {
    const act = v.act.split('.').pop(), p = { key: v.key, ids: new Set(), texts: new Set(), seen: new Set(), tried: new Set(), groups: new Map(), todo: [], path, root: rootAt, heads: v.heads, more: 0, out: { title: v.title || act, url: act, items: [] } };
    pages.push(p); j.pages.push(p.out); merge(p, v);
    // An app name shown on top of every screen is no title, so prefer the first heading that few screens share.
    if (pages.length > 1) for (const q of pages) q.out.title = q.heads.find(h => pages.filter(z => z.heads.includes(h)).length <= Math.max(1, pages.length / 3)) || q.out.title; let last = v, n = 0;
    while (last.box && n < 6 && !j.stop) { await swipe(last, true); const w = await see(); if (w.pkg !== o.pkg || !merge(p, w)) { last = w; n++; break; } last = w; n++; }
    for (let k = 0; k < n && last.box && !j.stop; k++) await swipe(last, false);
    return p;
  };
  const known = v => pages.find(p => p.root === rootAt && same(p, v)) || pages.find(p => same(p, v));
  const find = async (k, now) => { let v = now || await see(); for (let n = 0; n < 8; n++) { const x = v.nodes.find(y => y.click && y.shown && mark(y) === k); if (x) return x; if (!v.box) return null; if (n === 0) { for (let i = 0; i < 3; i++) await swipe(v, false); } else await swipe(v, true); const w = await see(); if (n > 1 && w.xml === v.xml) return null; v = w; } return null; };
  const isLogin = v => v.nodes.filter(x => x.pass && x.shown).length === 1 || (v.nodes.some(x => x.edit && x.shown) && v.nodes.filter(x => x.edit && x.shown).length <= 2 && LOGIN.test(v.nodes.filter(x => x.shown && !x.edit).map(x => x.text + ' ' + x.desc).join(' . ')));
  const signIn = async (user, pass) => {
    let v = await see(); const start = v.key, go = async () => { await ph.hideKeyboard(); v = await see(); const f = v.nodes.filter(x => x.edit && x.shown), low = Math.max(...f.map(x => x.b[3])), b = v.nodes.filter(x => x.click && x.shown && x.on && !x.edit && x.b[1] >= low - 10); const x = b.find(y => /^(log ?-?in|sign ?-?in|continue|next|submit|proceed)$/i.test(label(y))) || b.find(y => /log.?in|sign.?in|continue|next|submit/i.test(y.id + label(y))); if (x) await ph.tap(x.b); else await ph.sh('input keyevent 66'); await sleep(2500); v = await see(); };
    const fill = async (x, s) => { await ph.tap(x.b); await sleep(500); await ph.sh('input keyevent 123; input keyevent ' + Array(40).fill(67).join(' ')); await ph.type(s); };
    let pw = v.nodes.find(x => x.pass && x.shown), box = v.nodes.filter(x => x.edit && !x.pass && x.shown && (!pw || x.b[1] < pw.b[1])).pop();
    if (box) { await fill(box, user); await ph.hideKeyboard(); v = await see(); pw = v.nodes.find(x => x.pass && x.shown); }
    if (!pw) { await go(); pw = v.nodes.find(x => x.pass && x.shown); if (!pw) throw new Error('No password box appeared. If the app wants a code, sign in on the phone instead.'); }
    await fill(pw, pass); await go(); for (let n = 0; n < 4 && v.nodes.some(x => x.pass && x.shown); n++) { await sleep(1500); v = await see(); }
    if (v.nodes.some(x => x.pass && x.shown) || (v.key === start)) throw new Error('Sign-in did not work. Check the username and password. If the app wants a code, sign in on the phone instead.');
  };
  const login = async () => { asked = true; let failed = ''; for (;;) {
    j.phase = 'login'; j.message = 'This app asks you to sign in.'; j.login = { app: o.pkg, failed }; const a = await new Promise(r => { j.answer = r; }); j.answer = null; j.phase = 'working'; j.login = null; if (a.action === 'skip' || j.stop) return false; j.message = 'Signing in…';
    try { if (a.action === 'manual') { if ((await see()).nodes.some(x => x.pass && x.shown)) throw new Error('The phone still shows a password box. Finish signing in there first.'); } else await signIn(a.user, a.pass); rootAt = pages.length; return true; } catch (e) { failed = e.message; } } };
  try {
    await ph.sh('input keyevent 224'); if (/mDreamingLockscreen=true|mShowingLockscreen=true/.test(await ph.sh('dumpsys window | grep -E "mDreamingLockscreen|mShowingLockscreen" || true'))) throw new Error('Unlock the phone, then start again.');
    await ph.launch(true); let path = [], misses = 0;
    while (!j.stop && pages.length <= o.max && taps < o.max * 15) {
      let v = await see(); j.waiting = pages.reduce((n, p) => n + p.todo.length, 0);
      if (v.pkg !== o.pkg) { if (misses++ > 4) throw new Error('The app closed or opened another app again and again.'); await ph.back(); await sleep(900); v = await see(); if (v.pkg !== o.pkg) await ph.launch(misses > 1); path = null; continue; }
      misses = 0;
      let p = known(v);
      if (!p) { if (pages.length >= o.max) break; j.message = `Reading ${v.title || v.act}`; if (!path) { await ph.launch(true); path = []; const w = await see(); if (w.pkg !== o.pkg) continue; v = w; p = known(v); } if (!p) { p = await record(v, path); if (!asked && isLogin(v)) { if (await login()) { path = []; continue; } } } }
      if (p.root === rootAt && path && path.length < p.path.length) p.path = path;
      const t = p.todo.shift();
      if (t) { const x = await find(t.k, v); if (!x) continue; j.message = `${p.out.title}: tapping ${t.name}`.slice(0, 120); taps++; await ph.tap(x.b); await sleep(1300); path = [...p.path, t.k]; await ph.hideKeyboard(); continue; }
      const next = pages.filter(q => q.todo.length && (q.root === rootAt)).sort((a, b) => a.path.length - b.path.length)[0]; if (!next) break;
      // Go back if that leads to a screen with work left; otherwise start the app again and repeat the taps.
      j.message = `Going back to ${next.out.title}`; let there = false;
      for (let n = 0; n < 2 && !there; n++) { await ph.back(); await sleep(800); const w = await see(); if (w.pkg !== o.pkg) break; const q = known(w); if (q?.todo.length) { there = true; path = q.path; } }
      if (there) continue; await ph.launch(true); let lost = false; for (const k of next.path) { const x = await find(k); if (!x) { lost = true; break; } await ph.tap(x.b); await sleep(1300); await ph.hideKeyboard(); }
      const w = await see(); if (lost || known(w) !== next) { j.failed.push({ url: next.out.title, why: 'the crawler could not get back to this screen, so some buttons were not tried' }); next.todo = []; } path = lost ? null : next.path;
    }
    for (const p of pages) if (p.root !== rootAt) { for (const t of p.todo) j.skipped.push({ url: `${p.out.title}: ${t.name}`, why: 'it is only there before signing in' }); p.todo = []; }
    const left = pages.reduce((n, p) => n + p.todo.length, 0); j.waiting = left; j.message = j.stop ? 'Stopped.' : left ? `Reached the limit. ${left} buttons were not tried.` : 'Finished.'; j.message += ` It took ${Math.round((Date.now() - begin) / 1000)} seconds.`;
  } catch (e) { j.message = j.stop ? 'Stopped.' : e.message; } finally { j.phase = 'done'; }
}
const server = http.createServer(async (q, a) => {
  const reply = (code, body, type = 'application/json') => { a.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'", 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' }); a.end(typeof body === 'string' ? body : JSON.stringify(body)); };
  const u = new URL(q.url, 'http://x'); if (q.headers.host !== `127.0.0.1:${server.address().port}`) return reply(403, { error: 'Not allowed.' });
  if (FILES[u.pathname]) return reply(200, FILES[u.pathname], u.pathname.endsWith('.js') ? 'text/javascript' : u.pathname.endsWith('.css') ? 'text/css' : 'text/html');
  if (q.headers['x-token'] !== TOKEN) return reply(403, { error: 'Open the address shown in the terminal.' }); // stops other web pages from using this program
  try {
    let s = ''; for await (const d of q) { s += d; if (s.length > 1e5) throw new Error('Too large.'); } const b = s ? JSON.parse(s) : {}, devices = async () => (await adb(['devices', '-l'])).split('\n').slice(1).map(l => /^(\S+)\s+(\w+)(.*)$/.exec(l.trim())).filter(Boolean).map(m => ({ serial: m[1], state: m[2], name: /model:(\S+)/.exec(m[3])?.[1].replace(/_/g, ' ') || m[1] }));
    const known = async s => { const d = (await devices()).find(x => x.serial === s); if (!d) throw new Error('This phone is no longer connected.'); if (d.state !== 'device') throw new Error('Unlock the phone and allow USB debugging.'); return s; };
    if (u.pathname === '/devices') return reply(200, { devices: await devices() });
    if (u.pathname === '/apps') { const s = await known(u.searchParams.get('serial')), list = async f => (await adb(['-s', s, 'shell', `pm list packages ${f}`])).split('\n').map(l => l.trim().replace('package:', '')).filter(Boolean).sort(); const open = /\s([\w.]+)\/[\w.$]+/.exec(await adb(['-s', s, 'shell', 'dumpsys activity activities | grep topResumedActivity']))?.[1] || ''; return reply(200, { mine: await list('-3'), system: await list('-s'), open }); }
    if (u.pathname === '/state') return reply(200, job ? { phase: job.phase, message: job.message, waiting: job.waiting, login: job.login, skipped: job.skipped, failed: job.failed, pages: job.pages.map(p => ({ url: p.url, title: p.title, n: p.items.length })) } : { phase: 'idle' });
    if (u.pathname === '/page') return reply(200, job?.pages[Number(u.searchParams.get('i'))] || { error: 'No such screen.' });
    if (u.pathname === '/start') { if (job && job.phase !== 'done') throw new Error('A crawl is already running.'); if (!/^[A-Za-z][\w.]*$/.test(b.pkg || '')) throw new Error('Choose an app.'); const serial = await known(b.serial); job = fresh(); crawl(job, { serial, pkg: b.pkg, max: Math.min(200, Math.max(1, Number(b.max) || 20)), alike: 2 }); return reply(200, {}); }
    if (u.pathname === '/login') { if (!job?.answer) throw new Error('No sign-in is waiting.'); job.answer({ action: b.action, user: String(b.user || ''), pass: String(b.pass || '') }); return reply(200, {}); }
    if (u.pathname === '/stop') { if (job) { job.stop = true; job.answer?.({ action: 'skip' }); } return reply(200, {}); }
    reply(404, { error: 'Not found.' });
  } catch (e) { reply(400, { error: e.message }); }
});
server.listen(Number(process.env.PORT) || 0, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${server.address().port}/#${TOKEN}`; console.log(`Open this address in your browser:\n  ${url}\nPress Ctrl+C to stop.`);
  if (!process.env.NO_OPEN) { const [c, ...x] = process.platform === 'darwin' ? ['open'] : win ? ['cmd', '/c', 'start', ''] : ['xdg-open']; spawn(c, [...x, url], { stdio: 'ignore' }).on('error', () => {}); }
});
