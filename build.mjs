import fs from 'node:fs';
import { LANGS, CODES, pathOf, refundMain } from './src/refund/pages.mjs';
import { LOC, APP } from './src/locator/page.mjs';
import { MOB, APP2 } from './src/app/page.mjs';
import { HOME, CHECKS, TALK } from './src/home/page.mjs';
import { AUTO, CODE } from './src/learn/page.mjs';
import { BLOG, LIST, article, latest, pathOfPost } from './src/blog/page.mjs';
import { POSTS } from './src/blog/posts.js';
import { PLAY, SAMPLE_FILES, read, zip } from './src/playwright/page.mjs';
import { collect } from './src/locator/collect.js';
import { API } from './src/api/page.mjs';
import { TEXT as QR, qrPath, qrMain } from './src/qr/page.mjs';
const c = JSON.parse(fs.readFileSync(new URL('config.json', import.meta.url)));
const ads = c.adsenseClient;
if (ads && !/^ca-pub-\d{16}$/.test(ads)) throw new Error('adsenseClient must look like ca-pub- and 16 digits');
if (c.adsenseSlot && !/^\d+$/.test(c.adsenseSlot)) throw new Error('adsenseSlot must be digits only');
const root = new URL('docs/', import.meta.url);
fs.rmSync(root, { recursive: true, force: true }); fs.mkdirSync(root);
const T = [
  { id: 'boundary', slug: 'boundary-value-generator', ext: 'csv', name: 'Boundary value generator', desc: 'Enter a minimum and maximum. Get the values worth testing and what should happen for each.',
    form: `<div class="row"><label>Minimum<input id="min" type="number" step="any" value="18"></label><label>Maximum<input id="max" type="number" step="any" value="60"></label><label>Step<input id="step" type="number" step="any" value="1"></label></div>`, go: 'Get values',
    body: `<h2>Why test the edges</h2><p>Many range bugs come from one wrong comparison. A developer writes “more than 18” when the rule says “18 or more”. An age of 35 works either way, so a test with 35 never finds the mistake. A test with 18 does.</p><h2>How to choose the step</h2><p>The step is the smallest change the field allows. Use 1 for an age or a quantity, and 0.01 for a price in rupees or dollars. With the wrong step you can miss the value right next to the limit.</p><h2>What to add by hand</h2><p>This tool covers the numbers. Also try an empty field, letters, a negative number, leading zeros such as 018, spaces around the value, and a number far larger than the field expects. Then send the same values straight to the API, because a form can block a value that the server still accepts.</p>` },
  { id: 'pairwise', slug: 'pairwise-test-generator', ext: 'csv', name: 'Pairwise test generator', desc: 'List your options, such as browsers, plans and languages. Get a short set of tests that covers every pair.',
    form: `<label>One option per line, as Name: value, value<textarea id="params" class="code" spellcheck="false">Browser: Chrome, Firefox, Safari\nSystem: Windows, macOS, Android\nPlan: Free, Pro, Team\nLanguage: English, Hindi</textarea></label>`, go: 'Make tests',
    body: `<h2>What pairwise testing does</h2><p>The example above has 54 possible combinations. Few teams have time to run them all. Pairwise testing picks a smaller set in which every two values appear together at least once: Safari with Hindi, Android with Pro, and so on.</p><p>It works well when a bug needs only one or two settings to appear. It can miss a bug that needs three particular settings at the same time, so add those tests yourself where the risk is high.</p><h2>Check for impossible rows</h2><p>The tool doesn’t know which values can’t go together. It may pair Safari with Windows, for example. Don’t just delete such a row, because it may be the only one covering some other pair. Change the impossible value to a valid one, then check that the pairs you need are still there.</p><h2>Is this the smallest possible set?</h2><p>Not always. The tool covers every pair, but another method might do it in a test or two fewer.</p>` },
  { id: 'json', slug: 'json-compare', ext: 'csv', name: 'JSON compare', desc: 'Paste two API responses. See which fields are missing, added or different.',
    form: `<div class="row"><label>A (expected)<textarea id="a" class="code" spellcheck="false">{"id": 7, "name": "Asha", "roles": ["admin"], "active": true}</textarea></label><label>B (actual)<textarea id="b" class="code" spellcheck="false">{"active": true, "id": "7", "name": "Asha", "roles": ["admin", "editor"]}</textarea></label></div>`, go: 'Compare',
    body: `<h2>What counts as a difference</h2><p>The order of fields in an object doesn’t matter in JSON, so it is ignored here. The order of items in a list does matter, so lists are compared position by position. If one item is added at the start of a list, every item after it can show as changed.</p><h2>Watch for type changes</h2><p>In the example, the id is the number 7 in A and the text "7" in B. They look the same on a screen, but an app that expects a number can break. The tool reports this as “Type changed”.</p><h2>Very large numbers</h2><p>Browsers can’t hold whole numbers above 9,007,199,254,740,991 exactly. Two different IDs larger than that may look equal here. Compare those as text.</p><h2>Private data</h2><p>The comparison runs in your browser, and what you paste is not sent to this site. Even so, remove passwords and tokens before you paste an API response anywhere.</p>` },
  { id: 'data', slug: 'test-data-generator', ext: 'csv', name: 'Test data generator', desc: 'Make a CSV file of up to 5,000 made-up people, including names that often break forms.',
    form: `<div class="row"><label>Number of rows<input id="count" type="number" min="1" max="5000" value="25"></label><label>Seed<input id="seed" type="number" value="1"></label></div>`, go: 'Make data',
    body: `<h2>Names that find bugs</h2><p>The list mixes simple names with ones that cause trouble: O'Brien has an apostrophe, José and Nguyễn have accents, Anne-Marie has a hyphen, van der Berg has spaces, and Li has only two letters. If your form rejects any of them, real people can’t sign up.</p><h2>Why the emails end in example.com</h2><p>The example.com domain is reserved for documentation and examples. Nobody can own a mailbox there, so a test run can’t email a real person by accident.</p><h2>What the seed is for</h2><p>The same seed always gives the same rows. Put the seed in your bug report, and a teammate can make the same file. Change it to get different people.</p>` },
  { id: 'text', slug: 'text-length-tester', ext: 'txt', name: 'Text length tester', desc: 'Make text of an exact length to test a field limit, or count the characters in your own text.',
    form: `<label>Number of characters<input id="len" type="number" min="1" max="1000000" value="50"></label>`, go: 'Make text',
    extra: `<h2>Count your own text</h2><label class="box">Your text<textarea id="count-in">José 👋</textarea><span id="stats" class="note" aria-live="polite"></span></label>`,
    body: `<h2>How to read the generated text</h2><p>Each number tells you the position of the star that follows it. Paste 300 characters into a field and save. If the saved text ends in 252*256, the last star is character 252 and three more characters follow it, so the field kept 255.</p><h2>Characters and bytes are different</h2><p>An é takes 2 bytes in UTF-8, and many emoji take 4. If the screen limits characters but the database limits bytes, 50 plain letters will save and 50 emoji may not. Test a limit with both.</p><p>Some emoji, such as families and flags, are built from several characters joined together, so they count as more than one here.</p><h2>What to check at the limit</h2><p>Try the limit, one less and one more. When the text is too long, the app should say so. Cutting it off without a message is a bug worth reporting.</p>` },
  { id: 'bug', slug: 'bug-report-generator', ext: 'md', name: 'Bug report generator', desc: 'Fill in a short form. Get a clear bug report in Markdown to paste into GitHub or another tracker.',
    form: `<label>Title<input id="title" placeholder="Checkout: Pay button does nothing after a coupon is removed"></label><div class="row"><label>Severity<select id="severity"><option>Critical</option><option>High</option><option selected>Medium</option><option>Low</option></select></label><label>How often<input id="often" placeholder="5 out of 5 tries"></label></div><label>Where<input id="where" placeholder="Staging, version 2.4.1, Chrome on Android 15"></label><label>Steps, one per line<textarea id="steps" placeholder="Add any item to the cart&#10;Apply a coupon, then remove it&#10;Tap Pay"></textarea></label><div class="row"><label>Expected result<textarea id="expected" placeholder="The payment page opens"></textarea></label><label>Actual result<textarea id="actual" placeholder="Nothing happens, and no error appears"></textarea></label></div>`, go: 'Make report',
    body: `<h2>Write a title that works alone</h2><p>Most people will only see the title in a list. “Pay button broken” could mean anything. “Checkout: Pay button does nothing after a coupon is removed” says where, what and when.</p><h2>Give steps a stranger can follow</h2><p>Start from a known point, such as a signed-out home page, and put one action on each line. Follow your own steps once before you send the report. Bugs that can’t be repeated often stay open for months.</p><h2>Severity is not priority</h2><p>Severity is how much damage the bug does. Priority is how soon the team should fix it. A spelling mistake in the company name on the home page has low severity, but it may still be fixed first.</p>` },
];
const nav = `<header><div class="wrap"><a class="name" href="/">${c.name}</a><a href="/#tools">Tools</a><a href="${CHECKS.path}">Checklists</a><a href="${AUTO.path}">Interview</a><a href="${CODE.path}">Coding</a><a href="${PLAY.path}">Playwright</a><a href="${BLOG}">Blog</a><a href="/about/">About</a></div></header>`;
const foot = `<footer><div class="wrap"><a href="/about/">About</a><a href="/privacy/">Privacy</a><a href="${c.repo}/issues">Report a problem</a></div></footer>`;
const ad = ads && c.adsenseSlot ? `<aside class="ad"><small>Advertisement</small><ins class="adsbygoogle" style="display:block" data-ad-client="${ads}" data-ad-slot="${c.adsenseSlot}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></aside>` : '';
function page(path, title, desc, main, script = '', o = {}) {
  const dir = new URL('.' + path, root); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(new URL('index.html', dir), `<!doctype html>
<html lang="${o.lang || 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${c.url}${path}">
${o.head || ''}<link rel="icon" href="/icon.svg"><link rel="stylesheet" href="/style.css">
${ads ? `<meta name="google-adsense-account" content="${ads}"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ads}" crossorigin="anonymous"></script>` : ''}</head>
<body>${o.nav || nav}<main class="${o.main || 'wrap'}">${main}</main>${o.foot || foot}${script}</body></html>\n`);
}
page('/', `${c.name}: free tools and practice for software testers`, 'Free tools for software testers, a form with bugs to find, test checklists, a quiz and QA interview questions.',
  HOME(`<h2>From the blog</h2>${latest(3)}<p><a href="${BLOG}">All articles</a></p><h2>Also on this site</h2><p><a href="/qr-code-generator/">${QR.en.h1}</a> for UPI payments, links, WiFi and more. Also in ${CODES.filter(x => x !== 'en').map(x => `<a href="${qrPath(x)}" lang="${x}">${LANGS[x].label}</a>`).join(', ')}.</p><p><a href="/refund/">Refund Help</a> writes a complaint when a refund doesn’t arrive, for people in India. Also in ${CODES.filter(x => x !== 'en').map(x => `<a href="${pathOf(x)}" lang="${x}">${LANGS[x].label}</a>`).join(', ')}.</p><p>${c.name} is made by a working QA engineer. <a href="/about/">More about the site</a>, or <a href="${c.repo}/issues">suggest a tool</a>.</p>${ad}`),
  '<script type="module" src="/home/ui.js"></script>', { main: 'home', head: '<link rel="stylesheet" href="/home/home.css">' });
fs.mkdirSync(new URL('home/', root));
for (const f of ['hunt.js', 'content.js', 'daily.js', 'ui.js', 'home.css']) fs.copyFileSync(new URL('src/home/' + f, import.meta.url), new URL('home/' + f, root));
for (const x of [CHECKS, TALK]) page(x.path, `${x.title} | ${c.name}`, x.desc, `${x.main}<h2>Tools</h2><p>${[LOC, MOB, API, ...T].map(t => `<a href="${t.path || `/${t.slug}/`}">${t.name}</a>`).join(', ')}</p>${ad}`);
page(BLOG, `${LIST.title} | ${c.name}`, LIST.desc, LIST.main + ad);
fs.copyFileSync(new URL('src/blog/blog.css', import.meta.url), new URL('blog/blog.css', root));
for (const p of POSTS) { const a = article(p, c, ad); page(pathOfPost(p), p.title, p.desc, a.main, '', { head: a.head }); }
page(PLAY.path, `${PLAY.title} | ${c.name}`, PLAY.desc, PLAY.main(c.repo) + ad, '<script type="module" src="/playwright-guide/ui.js"></script>', { head: '<link rel="stylesheet" href="/playwright-guide/guide.css">' });
for (const f of ['ui.js', 'mini.js', 'lessons.js', 'project.js', 'guide.css', 'shop.html', 'products.json']) fs.copyFileSync(new URL('src/playwright/' + f, import.meta.url), new URL('playwright-guide/' + f, root));
fs.writeFileSync(new URL('playwright-guide/playwright-sample.zip', root), zip(SAMPLE_FILES.map(f => ['playwright-sample/' + f, read(f) + '\n'])));
fs.mkdirSync(new URL('learn/', root));
for (const f of ['problems.js', 'player.js', 'quiz.js', 'learn.css']) fs.copyFileSync(new URL('src/learn/' + f, import.meta.url), new URL('learn/' + f, root));
for (const [x, f] of [[AUTO, 'quiz.js'], [CODE, 'player.js']]) page(x.path, `${x.title} | ${c.name}`, x.desc, x.main + ad, `<script type="module" src="/learn/${f}"></script>`, { head: '<link rel="stylesheet" href="/learn/learn.css">' });
for (const lang of CODES) {
  const t = LANGS[lang];
  page(qrPath(lang), QR[lang].title, QR[lang].desc, qrMain(lang), '<script type="module" src="/qr-code-generator/ui.js"></script>', { lang,
    head: CODES.map(x => `<link rel="alternate" hreflang="${x}" href="${c.url}${qrPath(x)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${c.url}${qrPath('en')}">`,
    nav: `<header><div class="wrap"><a class="name" href="${qrPath(lang)}">${QR[lang].h1}</a><a href="/">${t.nav}</a></div></header>`,
    foot: `<footer><div class="wrap"><a href="/about/">${t.about}</a><a href="/privacy/">${t.privacy}</a><a href="${c.repo}/issues">${t.report}</a></div></footer>` });
}
fs.cpSync(new URL('src/qr/lang/', import.meta.url), new URL('qr-code-generator/lang/', root), { recursive: true });
for (const f of ['qr.js', 'content.js', 'ui.js']) fs.copyFileSync(new URL('src/qr/' + f, import.meta.url), new URL('qr-code-generator/' + f, root));
page(API.path, `${API.title} | ${c.name}`, API.desc, `${API.main}<h2>More tools</h2><p>${T.map(x => `<a href="/${x.slug}/">${x.name}</a>`).join(', ')}</p>`, '<script type="module" src="/api-executor/ui.js"></script>');
for (const f of ['json.js', 'curl.js', 'ui.js']) fs.copyFileSync(new URL('src/api/' + f, import.meta.url), new URL('api-executor/' + f, root));
fs.writeFileSync(new URL('api-executor/api-helper.mjs', root), fs.readFileSync(new URL('src/api/helper.mjs', import.meta.url), 'utf8').replace('__SITE__', c.url));
page(LOC.path, `${LOC.title} | ${c.name}`, LOC.desc, `${LOC.main}<h2>More tools</h2><p>${[MOB, API, ...T].map(x => `<a href="${x.path || `/${x.slug}/`}">${x.name}</a>`).join(', ')}</p>`, '<script type="module" src="/locator-generator/ui.js"></script>');
const src = f => fs.readFileSync(new URL('src/' + f, import.meta.url), 'utf8');
for (const f of ['base.js', 'collect.js', 'code.js', 'view.js', 'ui.js']) fs.writeFileSync(new URL('locator-generator/' + f, root), src('locator/' + f));
// The crawler is one file, so its page, styles and scripts travel inside it.
const inside = { '/': APP, '/style.css': src('style.css'), '/app.js': src('locator/app.js'), '/view.js': src('locator/view.js'), '/code.js': src('locator/code.js'), '/base.js': src('locator/base.js') };
fs.writeFileSync(new URL('locator-generator/crawler.mjs', root), src('locator/crawler.mjs').replace('__FILES__', () => JSON.stringify(inside)).replace('__COLLECT__', () => collect.toString()));
page(MOB.path, `${MOB.title} | ${c.name}`, MOB.desc, `${MOB.main}<h2>More tools</h2><p>${[LOC, API, ...T].map(x => `<a href="${x.path || `/${x.slug}/`}">${x.name}</a>`).join(', ')}</p>`, '<script type="module" src="/app-locator-generator/ui.js"></script>');
const mob = { 'code.js': src('app/code.js').replace('../locator/base.js', './base.js'), 'collect.js': src('app/collect.js'), 'ui.js': src('app/ui.js'), 'base.js': src('locator/base.js'), 'view.js': src('locator/view.js') };
for (const f in mob) fs.writeFileSync(new URL('app-locator-generator/' + f, root), mob[f]);
const inApp = { '/': APP2, '/style.css': src('style.css'), '/app.js': src('app/app.js'), '/view.js': mob['view.js'], '/code.js': mob['code.js'], '/base.js': mob['base.js'] };
fs.writeFileSync(new URL('app-locator-generator/app-crawler.mjs', root), src('app/crawler.mjs').replace('__FILES__', () => JSON.stringify(inApp)).replace('__LIB__', () => mob['collect.js'].replace(/^export /gm, '')));
for (const t of T) page(`/${t.slug}/`, `${t.name} | ${c.name}`, t.desc,
  `<h1>${t.name}</h1><p class="lead">${t.desc}</p><form id="tool" data-tool="${t.id}" data-ext="${t.ext}" novalidate>${t.form}<button>${t.go}</button><p id="err" role="alert"></p></form><div id="out" aria-live="polite"></div><div id="actions" hidden><button type="button" id="copy">Copy</button><button type="button" id="save">Download</button></div>${t.extra || ''}${ad}${t.body}<h2>More tools</h2><p>${[{ slug: 'locator-generator', name: LOC.name }, { slug: 'app-locator-generator', name: MOB.name }, { slug: 'api-executor', name: API.name }, ...T.filter(x => x !== t)].map(x => `<a href="/${x.slug}/">${x.name}</a>`).join(', ')}</p>`,
  '<script type="module" src="/ui.js"></script>');
for (const [lang, t] of Object.entries(LANGS)) {
  page(pathOf(lang), t.title, t.desc, refundMain(lang, t), '<script type="module" src="/refund/ui.js"></script>', { lang,
    head: CODES.map(x => `<link rel="alternate" hreflang="${x}" href="${c.url}${pathOf(x)}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${c.url}/refund/">`,
    nav: `<header><div class="wrap"><a class="name" href="${pathOf(lang)}">Refund Help</a><a href="/">${t.nav}</a></div></header>`,
    foot: `<footer><div class="wrap"><a href="/about/">${t.about}</a><a href="/privacy/">${t.privacy}</a><a href="${c.repo}/issues">${t.report}</a></div></footer>` });
}
for (const f of ['logic.js', 'ui.js']) fs.copyFileSync(new URL('src/refund/' + f, import.meta.url), new URL('refund/' + f, root));
fs.cpSync(new URL('src/refund/lang/', import.meta.url), new URL('refund/lang/', root), { recursive: true });
page('/about/', `About | ${c.name}`, 'Who makes these tools and how to report a problem.',
  `<h1>About</h1><p>${c.name} is made by Raghvendra Singh Chandel, a QA engineer in India who works in manual testing and test automation. The tools and pages were written with help from AI.</p><p>Refund Help is a separate tool on the same site. It is not run by the government, a bank or a law firm.</p><p>Found a mistake, or want another tool? <a href="${c.repo}/issues">Open an issue on GitHub</a>. The code for every tool is there too.</p>`);
page('/privacy/', `Privacy | ${c.name}`, 'What this site does and does not collect.',
  `<h1>Privacy</h1><h2>What you type</h2><p>The tools run in your browser. What you type or paste into them is not sent to this site or stored by it. There are no accounts. The practice pages keep your progress, such as the bugs you find and the items you tick, in your own browser. Clearing this site’s data in the browser removes it. The site and app crawlers run on your own computer, and any login you type there goes only to the site or app you crawl. The API executor sends your request only to the address in your command.</p><h2>Hosting</h2><p>GitHub Pages hosts this site. GitHub may log technical details of each visit, such as your IP address. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub’s privacy statement</a>.</p><h2>Ads and cookies</h2>` +
  (ads ? `<p>This site uses Google AdSense. Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this site or other sites. Google’s advertising cookies let it and its partners do this. You can turn off personalised ads in <a href="https://adssettings.google.com">Google’s Ads Settings</a>, or opt out of some other vendors at <a href="https://www.aboutads.info">aboutads.info</a>. Google explains <a href="https://policies.google.com/technologies/partner-sites">how it uses data from sites that use its services</a>.</p>`
       : `<p>This site shows no ads and sets no cookies of its own today. If ads are added, this page will say so.</p>`));
for (const f of ['logic.js', 'ui.js', 'style.css']) fs.copyFileSync(new URL('src/' + f, import.meta.url), new URL(f, root));
fs.writeFileSync(new URL('icon.svg', root), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0b6b4b"/><path d="M8 17l5 5 11-12" fill="none" stroke="#fff" stroke-width="4"/></svg>');
fs.writeFileSync(new URL('.nojekyll', root), '');
fs.writeFileSync(new URL('robots.txt', root), `User-agent: *\nAllow: /\nSitemap: ${c.url}/sitemap.xml\n`);
fs.writeFileSync(new URL('sitemap.xml', root), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', AUTO.path, CODE.path, CHECKS.path, TALK.path, PLAY.path, BLOG, ...POSTS.map(pathOfPost), LOC.path, MOB.path, API.path, ...T.map(t => `/${t.slug}/`), ...CODES.map(qrPath), ...CODES.map(pathOf), '/about/', '/privacy/'].map(p => `<url><loc>${c.url}${p}</loc></url>`).join('')}</urlset>\n`);
if (ads) fs.writeFileSync(new URL('ads.txt', root), `google.com, ${ads.slice(3)}, DIRECT, f08c47fec0942fa0\n`);
if (c.googleVerifyFile) fs.writeFileSync(new URL(c.googleVerifyFile, root), `google-site-verification: ${c.googleVerifyFile}`);
