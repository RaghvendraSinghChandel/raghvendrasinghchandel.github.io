// Turns the form fields into the text a phone understands. Errors carry a key of `err` in the language files.
const need = (v, msg) => { v = (v || '').trim(); if (!v) throw new Error(msg); return v; };
const enc = encodeURIComponent;
const query = o => { const s = Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${enc(v)}`).join('&'); return s && '?' + s; };
const phone = (v, msg) => {
  v = need(v, msg);
  if (!/^\+?[\d\s().-]+$/.test(v) || v.replace(/\D/g, '').length < 3 || v.replace(/\D/g, '').length > 15) throw new Error('telBad');
  return v.replace(/[^\d+]/g, '');
};
const email = v => { v = need(v, 'email'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Error('emailBad'); return v; };
export function link(v) {
  v = need(v, 'url').replace(/\s/g, '%20');
  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(v) && !/^(mailto|tel|sms|geo|upi|market|intent):/i.test(v)) v = 'https://' + v;
  let u; try { u = new URL(v); } catch { throw new Error('urlBad'); }
  if (/^https?:$/.test(u.protocol) && !/\.|^localhost$|^\[/.test(u.hostname)) throw new Error('urlBad');
  return v;
}
const wifi = s => s.replace(/([\\;,:"])/g, '\\$1');
const card = s => (s || '').trim().replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const when = s => s.replace(/[-:]/g, '') + '00';
export const CONTENT = {
  link: f => link(f.url),
  text: f => { if (!f.text || !f.text.trim()) throw new Error('text'); return f.text; },
  upi(f) {
    const pa = need(f.vpa, 'vpa');
    if (!/^[\w.-]{2,256}@[a-z][a-z\d.-]{1,63}$/i.test(pa)) throw new Error('vpaBad');
    const pn = need(f.payee, 'payee');
    let am = (f.amount || '').trim().replace(/[₹,\s]/g, '');
    if (am) { if (!/^\d{1,12}(\.\d{1,2})?$/.test(am) || !Number(am)) throw new Error('amount'); am = Number(am).toFixed(2); }
    return `upi://pay?pa=${pa}&pn=${enc(pn)}${am && '&am=' + am}&cu=INR${(f.note || '').trim() && '&tn=' + enc(f.note.trim())}`;
  },
  wifi(f) {
    if (!f.ssid) throw new Error('ssid');
    if (f.security !== 'nopass' && !f.password) throw new Error('password');
    return `WIFI:T:${f.security};S:${wifi(f.ssid)};${f.security === 'nopass' ? '' : `P:${wifi(f.password)};`}${f.hidden ? 'H:true;' : ''};`;
  },
  contact(f) {
    const first = card(need(f.first, 'first')), last = card(f.last), L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${last};${first};;;`, `FN:${[first, last].filter(Boolean).join(' ')}`];
    if ((f.mobile || '').trim()) L.push('TEL;TYPE=CELL:' + phone(f.mobile));
    if ((f.mail || '').trim()) L.push('EMAIL:' + email(f.mail));
    if ((f.org || '').trim()) L.push('ORG:' + card(f.org));
    if ((f.job || '').trim()) L.push('TITLE:' + card(f.job));
    if ((f.site || '').trim()) L.push('URL:' + link(f.site));
    if ((f.address || '').trim()) L.push(`ADR:;;${card(f.address)};;;;`);
    return [...L, 'END:VCARD'].join('\r\n');
  },
  whatsapp(f) {
    const n = phone(f.wa, 'wa');
    if (!/^\+[1-9]\d{7,14}$/.test(n)) throw new Error('waBad');
    return `https://wa.me/${n.slice(1)}${query({ text: f.wamsg })}`;
  },
  call: f => 'tel:' + phone(f.tel, 'tel'),
  sms: f => `SMSTO:${phone(f.smsto, 'tel')}:${f.smsmsg || ''}`,
  email: f => `mailto:${email(f.to)}${query({ subject: f.subject, body: (f.body || '').replace(/\r?\n/g, '\r\n') })}`,
  map: f => `https://www.google.com/maps/search/?api=1&query=${enc(need(f.place, 'place'))}`,
  event(f) {
    const t = card(need(f.event, 'event'));
    if (!f.start) throw new Error('start');
    if (f.end && f.end <= f.start) throw new Error('end');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'SUMMARY:' + t, 'DTSTART:' + when(f.start), ...(f.end ? ['DTEND:' + when(f.end)] : []), ...((f.venue || '').trim() ? ['LOCATION:' + card(f.venue)] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  },
};
