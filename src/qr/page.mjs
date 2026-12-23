const i = (name, label, attr = '') => `<label>${label}<input name="${name}" autocomplete="off" ${attr}></label>`;
const a = (name, label, attr = '') => `<label>${label}<textarea name="${name}" ${attr}></textarea></label>`;
const row = (...x) => `<div class="row">${x.join('')}</div>`;
const TYPES = [
  ['link', 'Link or website', i('url', 'Link', 'inputmode="url" autocapitalize="none" placeholder="example.com/menu"')],
  ['upi', 'UPI payment', row(i('vpa', 'UPI ID', 'autocapitalize="none" spellcheck="false" placeholder="name@bank"'), i('payee', 'Name of person or shop')) + row(i('amount', 'Amount in ₹ (optional)', 'inputmode="decimal" placeholder="Empty: the payer types it"'), i('note', 'Note (optional)', 'maxlength="80"'))],
  ['text', 'Text', a('text', 'Text')],
  ['wifi', 'WiFi', row(i('ssid', 'WiFi name', 'autocapitalize="none" spellcheck="false"'), i('password', 'Password', 'autocapitalize="none" spellcheck="false"')) + '<label>Security<select name="security"><option value="WPA">WPA or WPA2 (most routers)</option><option value="WEP">WEP (old routers)</option><option value="nopass">No password</option></select></label><label class="tick"><input type="checkbox" name="hidden"> This network is hidden</label>'],
  ['contact', 'Contact card', row(i('first', 'First name'), i('last', 'Last name (optional)')) + row(i('mobile', 'Phone (optional)', 'type="tel" placeholder="+91"'), i('mail', 'Email (optional)', 'inputmode="email" autocapitalize="none"')) + row(i('org', 'Company (optional)'), i('job', 'Job title (optional)')) + i('site', 'Website (optional)', 'inputmode="url" autocapitalize="none"') + i('address', 'Address (optional)')],
  ['whatsapp', 'WhatsApp chat', i('wa', 'WhatsApp number with country code', 'type="tel" placeholder="+91"') + a('wamsg', 'Message to start with (optional)')],
  ['call', 'Phone call', i('tel', 'Phone number', 'type="tel" placeholder="+91"')],
  ['sms', 'SMS', i('smsto', 'Phone number', 'type="tel" placeholder="+91"') + a('smsmsg', 'Message (optional)')],
  ['email', 'Email', row(i('to', 'Send to', 'inputmode="email" autocapitalize="none"'), i('subject', 'Subject (optional)')) + a('body', 'Message (optional)')],
  ['map', 'Place on a map', i('place', 'Address, place name or coordinates', 'placeholder="India Gate, New Delhi"')],
  ['event', 'Calendar event', i('event', 'Event name') + row(i('start', 'Starts', 'type="datetime-local"'), i('end', 'Ends (optional)', 'type="datetime-local"')) + i('venue', 'Place (optional)')],
];
export const QR = {
  path: '/qr-code-generator/', name: 'QR code generator',
  title: 'Free QR code generator: UPI, link, WiFi, WhatsApp, contact and more',
  desc: 'Make a free QR code for a UPI payment of any amount, a link, WiFi, WhatsApp, a contact card, SMS, email, a map or an event. No sign-up, and the code never expires.',
  main: `<h1>QR code generator</h1><p class="lead">Choose what the code should do and fill in the details. It is free, needs no sign-up and never expires.</p>
<form id="tool" novalidate><label>What is it for?<select id="type">${TYPES.map(([id, n]) => `<option value="${id}">${n}</option>`).join('')}</select></label>${TYPES.map(([id, n, f], k) => `<fieldset data-type="${id}" aria-label="${n}"${k ? ' hidden disabled' : ''}>${f}</fieldset>`).join('')}<button>Make QR code</button><p id="err" role="alert"></p></form>
<section id="result" hidden><canvas id="qr" role="img" aria-label="Your QR code"></canvas><p id="dense" class="note" hidden>This code holds a lot, so its squares are small. Print it large, or shorten the details.</p><div id="actions"><button type="button" id="png">Download PNG</button><button type="button" id="svg">Download SVG</button></div><p class="note">PNG suits phones and WhatsApp. SVG stays sharp at any print size.</p><details><summary>What the code contains</summary><pre id="payload"></pre></details></section>
<h2>Test it before you print</h2><p>Scan the code with your own phone first. For a UPI code, check that the payment app shows the right name before you put it on a counter or send it to anyone. This page checks the form of a UPI ID, but it can’t tell whether the ID exists or whose it is.</p>
<h2>UPI codes and the amount</h2><p>Leave the amount empty and the payer types it, which suits a shop counter. Fill it in for a bill or a fixed fee. You can enter any amount here, but banks and UPI apps set their own limits on a payment. Some apps may also restrict payments to a personal UPI ID when the code has a fixed amount or was opened from a photo. If that happens, leave the amount empty or use the code from your own payment app.</p>
<h2>You never scan a code to receive money</h2><p>Scanning a payment code and entering your UPI PIN sends money out of your account. If someone says you must scan a code to get a refund or a prize, it is a scam. In India, call <b>1930</b> if you have lost money.</p>
<h2>Does the code expire?</h2><p>No. The details are inside the picture itself, so it doesn’t depend on this site. That also means you can’t edit it later. If the link or password changes, make a new code.</p>
<h2>WiFi and contact codes</h2><p>Anyone who scans or photographs a WiFi code can read the password, so use a guest network for visitors. The same is true of the phone number and address in a contact card.</p>
<h2>What happens to your details</h2><p>The code is made in your browser. What you type is not sent to this site or stored by it.</p>`,
};
