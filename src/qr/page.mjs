import { CODES, LANGS as SITE, pathOf } from '../refund/pages.mjs';
export const TEXT = Object.fromEntries(await Promise.all(CODES.map(async c => [c, (await import(`./lang/${c}.js`)).default])));
export const qrPath = c => c === 'en' ? '/qr-code-generator/' : `/qr-code-generator/${c}/`;
const TEL = 'type="tel" placeholder="+91"', RAW = 'autocapitalize="none" spellcheck="false"', URL_ = 'inputmode="url" autocapitalize="none"', MAIL = 'inputmode="email" autocapitalize="none"', TIME = 'type="datetime-local"';
export function qrMain(code) {
  const t = TEXT[code], f = t.f, o = t.opt;
  const i = (name, label, attr = '') => `<label>${label}<input name="${name}" autocomplete="off" ${attr}></label>`;
  const a = (name, label) => `<label>${label}<textarea name="${name}"></textarea></label>`;
  const row = (...x) => `<div class="row">${x.join('')}</div>`;
  const fields = {
    link: i('url', f.url, URL_ + ' placeholder="example.com/menu"'),
    upi: row(i('vpa', f.vpa, RAW + ' placeholder="name@bank"'), i('payee', f.payee)) + row(i('amount', f.amount + o, `inputmode="decimal" placeholder="${f.amountPh}"`), i('note', f.note + o, 'maxlength="80"')),
    text: a('text', f.text),
    wifi: row(i('ssid', f.ssid, RAW), i('password', f.password, RAW)) + `<label>${f.security}<select name="security"><option value="WPA">${f.wpa}</option><option value="WEP">${f.wep}</option><option value="nopass">${f.nopass}</option></select></label><label class="tick"><input type="checkbox" name="hidden"> ${f.hidden}</label>`,
    contact: row(i('first', f.first), i('last', f.last + o)) + row(i('mobile', f.phone + o, TEL), i('mail', f.email + o, MAIL)) + row(i('org', f.org + o), i('job', f.job + o)) + i('site', f.site + o, URL_) + i('address', f.address + o),
    whatsapp: i('wa', f.wa, TEL) + a('wamsg', f.msg + o),
    call: i('tel', f.phone, TEL),
    sms: i('smsto', f.phone, TEL) + a('smsmsg', f.msg + o),
    email: row(i('to', f.to, MAIL), i('subject', f.subject + o)) + a('body', f.msg + o),
    map: i('place', f.place, 'placeholder="India Gate, New Delhi"'),
    event: i('event', f.event) + row(i('start', f.start, TIME), i('end', f.end + o, TIME)) + i('venue', f.venue + o),
  };
  const langs = CODES.map(c => c === code ? `<b lang="${c}">${SITE[c].label}</b>` : `<a href="${qrPath(c)}" lang="${c}" hreflang="${c}">${SITE[c].label}</a>`).join('');
  return `<h1>${t.h1}</h1><p class="lead">${t.lead}</p><nav class="langs" aria-label="Language">${langs}</nav>
<form id="tool" novalidate><label>${t.kind}<select id="type">${Object.keys(fields).map(k => `<option value="${k}">${t.types[k]}</option>`).join('')}</select></label>${Object.entries(fields).map(([k, x], n) => `<fieldset data-type="${k}" aria-label="${t.types[k]}"${n ? ' hidden disabled' : ''}>${x}</fieldset>`).join('')}<button>${t.go}</button><p id="err" role="alert"></p></form>
<section id="result" hidden><canvas id="qr" role="img" aria-label="${t.alt}"></canvas><p id="dense" class="note" hidden>${t.dense}</p><div id="actions"><button type="button" id="png">${t.png}</button><button type="button" id="svg">${t.svg}</button></div><p class="note">${t.hint}</p><details><summary>${t.contains}</summary><pre id="payload"></pre></details></section>
${t.body.map(([h, p]) => `<h2>${h}</h2><p>${p}</p>`).join('\n')}${t.ai && `<p class="note">${t.ai}</p>`}<p><a href="${pathOf(code)}">${SITE[code].h1}</a></p>`;
}
