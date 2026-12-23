// Turns the form fields into the text a phone understands.
const need = (v, msg) => { v = (v || '').trim(); if (!v) throw new Error(msg); return v; };
const enc = encodeURIComponent;
const query = o => { const s = Object.entries(o).filter(([, v]) => v).map(([k, v]) => `${k}=${enc(v)}`).join('&'); return s && '?' + s; };
const phone = (v, msg) => {
  v = need(v, msg);
  if (!/^\+?[\d\s().-]+$/.test(v) || v.replace(/\D/g, '').length < 3 || v.replace(/\D/g, '').length > 15) throw new Error('Check the phone number. Use digits, with the country code first, such as +91.');
  return v.replace(/[^\d+]/g, '');
};
const email = v => { v = need(v, 'Enter the email address.'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Error('Check the email address.'); return v; };
export function link(v) {
  v = need(v, 'Enter the link.').replace(/\s/g, '%20');
  if (!/^[a-z][a-z\d+.-]*:\/\//i.test(v) && !/^(mailto|tel|sms|geo|upi|market|intent):/i.test(v)) v = 'https://' + v;
  let u; try { u = new URL(v); } catch { throw new Error('Check the link. It should look like example.com/page.'); }
  if (/^https?:$/.test(u.protocol) && !/\.|^localhost$|^\[/.test(u.hostname)) throw new Error('Check the link. It should look like example.com/page.');
  return v;
}
const wifi = s => s.replace(/([\\;,:"])/g, '\\$1');
const card = s => (s || '').trim().replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n');
const when = s => s.replace(/[-:]/g, '') + '00';
export const CONTENT = {
  link: f => link(f.url),
  text: f => { if (!f.text || !f.text.trim()) throw new Error('Enter the text.'); return f.text; },
  upi(f) {
    const pa = need(f.vpa, 'Enter the UPI ID.');
    if (!/^[\w.-]{2,256}@[a-z][a-z\d.-]{1,63}$/i.test(pa)) throw new Error('Check the UPI ID. It should look like name@bank.');
    const pn = need(f.payee, 'Enter the name of the person or shop.');
    let am = (f.amount || '').trim().replace(/[₹,\s]/g, '');
    if (am) { if (!/^\d{1,12}(\.\d{1,2})?$/.test(am) || !Number(am)) throw new Error('Check the amount. Use a number such as 250 or 99.50, or leave it empty.'); am = Number(am).toFixed(2); }
    return `upi://pay?pa=${pa}&pn=${enc(pn)}${am && '&am=' + am}&cu=INR${(f.note || '').trim() && '&tn=' + enc(f.note.trim())}`;
  },
  wifi(f) {
    if (!f.ssid) throw new Error('Enter the WiFi name.');
    if (f.security !== 'nopass' && !f.password) throw new Error('Enter the WiFi password, or choose “No password”.');
    return `WIFI:T:${f.security};S:${wifi(f.ssid)};${f.security === 'nopass' ? '' : `P:${wifi(f.password)};`}${f.hidden ? 'H:true;' : ''};`;
  },
  contact(f) {
    const first = card(need(f.first, 'Enter the first name.')), last = card(f.last), L = ['BEGIN:VCARD', 'VERSION:3.0', `N:${last};${first};;;`, `FN:${[first, last].filter(Boolean).join(' ')}`];
    if ((f.mobile || '').trim()) L.push('TEL;TYPE=CELL:' + phone(f.mobile));
    if ((f.mail || '').trim()) L.push('EMAIL:' + email(f.mail));
    if ((f.org || '').trim()) L.push('ORG:' + card(f.org));
    if ((f.job || '').trim()) L.push('TITLE:' + card(f.job));
    if ((f.site || '').trim()) L.push('URL:' + link(f.site));
    if ((f.address || '').trim()) L.push(`ADR:;;${card(f.address)};;;;`);
    return [...L, 'END:VCARD'].join('\r\n');
  },
  whatsapp(f) {
    const n = phone(f.wa, 'Enter the WhatsApp number.');
    if (!/^\+[1-9]\d{7,14}$/.test(n)) throw new Error('Start the WhatsApp number with + and the country code, such as +91 for India.');
    return `https://wa.me/${n.slice(1)}${query({ text: f.wamsg })}`;
  },
  call: f => 'tel:' + phone(f.tel, 'Enter the phone number.'),
  sms: f => `SMSTO:${phone(f.smsto, 'Enter the phone number.')}:${f.smsmsg || ''}`,
  email: f => `mailto:${email(f.to)}${query({ subject: f.subject, body: (f.body || '').replace(/\r?\n/g, '\r\n') })}`,
  map: f => `https://www.google.com/maps/search/?api=1&query=${enc(need(f.place, 'Enter the address or place.'))}`,
  event(f) {
    const t = card(need(f.event, 'Enter the name of the event.'));
    if (!f.start) throw new Error('Choose when the event starts.');
    if (f.end && f.end <= f.start) throw new Error('The end must be after the start.');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', 'SUMMARY:' + t, 'DTSTART:' + when(f.start), ...(f.end ? ['DTEND:' + when(f.end)] : []), ...((f.venue || '').trim() ? ['LOCATION:' + card(f.venue)] : []), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  },
};
