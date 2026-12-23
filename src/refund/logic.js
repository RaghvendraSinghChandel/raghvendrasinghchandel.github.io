// Dates, letters and next steps for Refund Help. Runs only in the browser. Rules last checked 23 December 2026.
const DAY = 86400000;
const parse = s => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); if (!m) return null;
  const d = new Date(Date.UTC(+m[1], m[2] - 1, +m[3]));
  return d.toISOString().slice(0, 10) === s ? d : null;
};
const iso = d => d.toISOString().slice(0, 10);
export const addDays = (s, n) => iso(new Date(+parse(s) + n * DAY));
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / DAY);
export function addMonths(s, n) {
  const d = parse(s), last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n + 1, 0));
  last.setUTCDate(Math.min(d.getUTCDate(), last.getUTCDate())); return iso(last);
}
export function addWorkingDays(s, n) { // Monday to Friday; public holidays are not counted
  let d = s; while (n > 0) { d = addDays(d, 1); const w = parse(d).getUTCDay(); if (w && w !== 6) n--; } return d;
}
export const showDate = (s, lang) => new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parse(s));
export const money = n => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

export function check(f, today, lang) {
  const hi = lang === 'hi', bad = (e, h) => { throw new Error(hi ? h : e); };
  if (!f.company.trim()) bad('Enter the name of the company or bank.', 'कंपनी या बैंक का नाम लिखें।');
  if (!(Number(f.amount) > 0)) bad('Enter the amount in rupees.', 'रकम रुपये में लिखें।');
  if (!parse(f.date)) bad('Choose the date.', 'तारीख चुनें।');
  if (f.date > today) bad('The date can’t be in the future.', 'तारीख आज के बाद की नहीं हो सकती।');
  if (f.complained) {
    if (!parse(f.complained) || f.complained > today) bad('Check the date of your first complaint.', 'पहली शिकायत की तारीख जाँचें।');
    if (f.complained < f.date) bad('Your first complaint can’t be before the date of the problem.', 'पहली शिकायत, समस्या की तारीख से पहले की नहीं हो सकती।');
  }
}

// The company's own time limit for this case, if a rule sets one.
export function deadline(f) {
  if (f.kind === 'upi-person') return addDays(f.date, 1);
  if (f.kind === 'upi-shop') return addDays(f.date, 5);
  if (f.kind === 'flight-card') return addDays(f.date, 7);
  if (f.kind === 'flight-agent') return addWorkingDays(f.date, 14);
  if (f.kind === 'order' && f.complained) return addMonths(f.complained, 1);
  return null;
}
export const isUpi = f => f.kind.startsWith('upi');
export const compensation = (f, today) => isUpi(f) ? Math.max(0, daysBetween(deadline(f), today)) * 100 : 0;

export function letter(f, today, lang) {
  const hi = lang === 'hi', D = s => showDate(s, lang), due = deadline(f), late = due && due < today, comp = compensation(f, today);
  const amt = money(f.amount), ref = f.ref.trim(), co = f.company.trim(), what = f.what.trim(), name = f.name.trim() || (hi ? '[आपका नाम]' : '[Your name]');
  const p = [];
  if (hi) {
    p.push(`विषय: ${amt} की वापसी${ref ? ` (संदर्भ: ${ref})` : ''}`, `${co} की शिकायत टीम,`);
    p.push({
      order: `मैंने ${D(f.date)} को आपसे ऑनलाइन ऑर्डर किया था। मुझे ${amt} वापस मिलने हैं, जो अभी तक नहीं मिले।`,
      'upi-person': `${D(f.date)} को मेरे UPI भुगतान में ${amt} खाते से कट गए, लेकिन पाने वाले को नहीं मिले। पैसे मुझे अब तक वापस नहीं मिले।`,
      'upi-shop': `${D(f.date)} को दुकान या वेबसाइट को किए UPI भुगतान में ${amt} खाते से कट गए, लेकिन उन्हें भुगतान की पुष्टि नहीं मिली। पैसे मुझे अब तक वापस नहीं मिले।`,
      'flight-card': `मेरा हवाई टिकट ${D(f.date)} को रद्द हुआ। ${amt} की वापसी मुझे अब तक नहीं मिली।`,
      'flight-agent': `मेरा हवाई टिकट, जो एजेंट या पोर्टल से खरीदा था, ${D(f.date)} को रद्द हुआ। ${amt} की वापसी मुझे अब तक नहीं मिली।`,
      other: `मैंने ${D(f.date)} को आपसे सामान या सेवा ली थी। मुझे ${amt} वापस मिलने हैं, जो अभी तक नहीं मिले।`,
    }[f.kind]);
    if (what) p.push(what);
    if (f.complained) p.push(`मैंने पहली शिकायत ${D(f.complained)} को की थी। समस्या अब भी हल नहीं हुई है।`);
    if (f.kind === 'order') p.push('उपभोक्ता संरक्षण (ई-कॉमर्स) नियम, 2020 के अनुसार शिकायत अधिकारी को 48 घंटे में शिकायत मिलने की पुष्टि करनी होती है और एक महीने में उसे हल करना होता है।');
    if (isUpi(f)) p.push(`RBI के 20 सितंबर 2019 के परिपत्र (RBI/2019-20/67) के अनुसार यह रकम ${D(due)} तक अपने आप वापस होनी चाहिए${late ? ' थी' : ''}। उसके बाद हर दिन की देरी पर ₹100 का मुआवज़ा देना होता है, और इसके लिए ग्राहक को माँग करने की ज़रूरत नहीं है।${comp ? ` आज तक यह ${money(comp)} बनता है।` : ''}`);
    if (f.kind === 'flight-card') p.push(`DGCA के नियमों के अनुसार क्रेडिट कार्ड से खरीदे टिकट की रकम रद्द होने के 7 दिन के अंदर, यानी ${D(due)} तक, वापस होनी चाहिए${late ? ' थी' : ''}।`);
    if (f.kind === 'flight-agent') p.push('DGCA के नियमों के अनुसार एजेंट या पोर्टल से खरीदे टिकट की रकम लौटाने की ज़िम्मेदारी एयरलाइन की है, और यह 14 कार्य दिवसों में पूरी होनी चाहिए।');
    p.push(`कृपया ${amt} वापस करें${comp ? `, ${money(comp)} का मुआवज़ा दें` : ''} और लिखकर बताएँ कि पैसे किस तारीख को आएँगे। अगर आप सहमत नहीं हैं, तो कृपया कारण लिखकर बताएँ।`);
    p.push(isUpi(f) ? 'अगर शिकायत के 30 दिन बाद भी यह हल नहीं हुई, तो मैं RBI लोकपाल के पास जाने का विचार करूँगा/करूँगी।' : 'अगर यह हल नहीं हुई, तो मैं राष्ट्रीय उपभोक्ता हेल्पलाइन और उपभोक्ता आयोग के पास जाने का विचार करूँगा/करूँगी।');
    p.push(`${name}\n${D(today)}`);
  } else {
    p.push(`Subject: Refund of ${amt}${ref ? ` (reference ${ref})` : ''}`, `To the grievance team at ${co},`);
    p.push({
      order: `I placed an online order with you on ${D(f.date)}. I am owed a refund of ${amt} and have not received it.`,
      'upi-person': `On ${D(f.date)} I made a UPI transfer of ${amt}. The money left my account but did not reach the other person, and it has not been returned to me.`,
      'upi-shop': `On ${D(f.date)} I made a UPI payment of ${amt} to a shop or website. The money left my account but the seller did not get confirmation, and it has not been returned to me.`,
      'flight-card': `My flight ticket was cancelled on ${D(f.date)}. I have not received the refund of ${amt}.`,
      'flight-agent': `My flight ticket, bought through an agent or portal, was cancelled on ${D(f.date)}. I have not received the refund of ${amt}.`,
      other: `I bought a product or service from you on ${D(f.date)}. I am owed a refund of ${amt} and have not received it.`,
    }[f.kind]);
    if (what) p.push(what);
    if (f.complained) p.push(`I first complained on ${D(f.complained)}. The problem is still not solved.`);
    if (f.kind === 'order') p.push('Under the Consumer Protection (E-Commerce) Rules, 2020, the grievance officer must acknowledge a complaint within 48 hours and resolve it within one month.');
    if (isUpi(f)) p.push(`Under the RBI circular of 20 September 2019 (RBI/2019-20/67), this amount ${late ? 'should have been' : 'must be'} returned automatically by ${D(due)}. After that date, compensation of ₹100 is due for each day of delay, without the customer having to ask.${comp ? ` To date this comes to ${money(comp)}.` : ''}`);
    if (f.kind === 'flight-card') p.push(`Under DGCA rules, the refund for a ticket bought by credit card ${late ? 'was' : 'is'} due within 7 days of cancellation, which is ${D(due)}.`);
    if (f.kind === 'flight-agent') p.push('Under DGCA rules, the airline is responsible for refunding a ticket bought through an agent or portal, and the refund must be completed within 14 working days.');
    p.push(`Please refund ${amt}${comp ? ` and pay the compensation of ${money(comp)}` : ''}, and tell me in writing the date the money will arrive. If you disagree, please give your reasons in writing.`);
    p.push(isUpi(f) ? 'If this is not solved within 30 days of my complaint, I will consider going to the RBI Ombudsman.' : 'If this is not solved, I will consider going to the National Consumer Helpline and the Consumer Commission.');
    p.push(`${name}\n${D(today)}`);
  }
  return p.join('\n\n');
}

export function steps(f, today, lang) {
  const hi = lang === 'hi', D = s => `${showDate(s, lang)}`, out = [], due = deadline(f);
  const add = (title, text, url, label) => out.push({ title, text, url, label });
  const from = f.complained || today;
  add(hi ? 'कंपनी या बैंक को शिकायत भेजें' : 'Send the complaint to the company or bank',
    hi ? 'ईमेल से या उनकी वेबसाइट पर भेजें, और शिकायत नंबर सँभालकर रखें। सिर्फ़ फ़ोन करने से सबूत नहीं रहता।' : 'Use email or the form on their website, and keep the complaint number. A phone call alone leaves you no proof.');
  if (due && !isUpi(f)) add(hi ? `${D(due)} तक इंतज़ार करें` : `Give them until ${D(due)}`,
    f.kind === 'flight-agent' ? (hi ? 'यह 14 कार्य दिवस हैं (सोमवार से शुक्रवार)। बीच में सरकारी छुट्टी हो तो तारीख आगे बढ़ेगी।' : 'That is 14 working days, counting Monday to Friday. Public holidays move it later.')
      : f.kind === 'flight-card' ? (hi ? 'यह रद्द होने के बाद 7 दिन हैं।' : 'That is 7 days after the cancellation.') : (hi ? 'यह आपकी शिकायत के बाद एक महीना है।' : 'That is one month after your complaint.'));
  if (isUpi(f)) {
    const open = addDays(from, 30), close = addDays(open, 90);
    if (close < today) add(hi ? 'RBI लोकपाल का समय शायद निकल गया है' : 'The RBI Ombudsman window may have closed',
      hi ? `पहली शिकायत के हिसाब से आखिरी तारीख ${D(close)} थी। अगर बैंक ने बाद में जवाब दिया है, तो 90 दिन उस जवाब से गिने जाते हैं।` : `Counting from your first complaint, the last date was ${D(close)}. If the bank wrote to you later than that, the 90 days run from its last message.`, 'https://cms.rbi.org.in', 'cms.rbi.org.in');
    else add(hi ? 'RBI लोकपाल को शिकायत करें' : 'Complain to the RBI Ombudsman',
      hi ? `अगर बैंक जवाब न दे, तो ${D(open)} के बाद और ${D(close)} तक शिकायत करें। जवाब से खुश न हों, तो 30 दिन रुकने की ज़रूरत नहीं; जवाब की तारीख से 90 दिन मिलते हैं। कोई फ़ीस नहीं है।${f.complained ? '' : ' ये तारीखें मानती हैं कि आप आज शिकायत भेज रहे हैं।'} जानकारी के लिए 14448 पर फ़ोन करें।`
        : `If the bank does not reply, file after ${D(open)} and by ${D(close)}. If it replies and you disagree, you can file straight away, up to 90 days after its reply. It is free.${f.complained ? '' : ' These dates assume you send your complaint today.'} For information, call 14448.`, 'https://cms.rbi.org.in', 'cms.rbi.org.in');
  }
  if (f.kind.startsWith('flight')) add(hi ? 'AirSewa पर शिकायत करें' : 'Complain on AirSewa',
    hi ? 'यह नागरिक उड्डयन मंत्रालय का शिकायत पोर्टल है। PNR और टिकट की कॉपी साथ रखें।' : 'This is the Ministry of Civil Aviation’s complaint portal. Keep your PNR and ticket ready.', 'https://airsewa.gov.in', 'airsewa.gov.in');
  if (!isUpi(f)) add(hi ? 'राष्ट्रीय उपभोक्ता हेल्पलाइन: 1915' : 'Call the National Consumer Helpline on 1915',
    hi ? 'फ़ोन सुबह 8 से रात 8 बजे तक चलता है। वेबसाइट या WhatsApp (8800001915) से भी शिकायत कर सकते हैं।' : 'Lines are open 8 am to 8 pm. You can also use the website or WhatsApp on 8800001915.', 'https://consumerhelpline.gov.in', 'consumerhelpline.gov.in');
  const last = addMonths(f.date, 24);
  add(hi ? 'आखिरी रास्ता: उपभोक्ता आयोग' : 'Last resort: the Consumer Commission',
    last < today ? (hi ? 'आम तौर पर 2 साल के अंदर शिकायत करनी होती है, और वह समय निकल गया लगता है। देरी का ठोस कारण हो तो आयोग फिर भी सुन सकता है।' : 'The usual limit is 2 years, and it seems to have passed. The Commission can still accept a late complaint if you show a good reason.')
      : (hi ? `आम तौर पर समस्या होने के 2 साल के अंदर, यानी करीब ${D(last)} तक, शिकायत कर सकते हैं। ₹5 लाख तक की खरीद पर फ़ीस नहीं लगती।` : `You usually have 2 years from when the problem arose, so until about ${D(last)}. There is no filing fee for purchases up to ₹5 lakh.`), 'https://e-jagriti.gov.in', 'e-jagriti.gov.in');
  return out;
}
