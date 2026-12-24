// The same text, measured four ways.
const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
for (const t of ['Asha', 'José', 'Jose\u0301', 'नमस्ते', '👋', '👍🏽', '🇮🇳', '👨‍👩‍👧']) console.log(JSON.stringify(t), 'seen', [...seg.segment(t)].length, '| code points', [...t].length, '| UTF-16 units', t.length, '| UTF-8 bytes', Buffer.byteLength(t));
console.log('José typed two ways, equal?', 'José' === 'Jose\u0301', '| after normalize:', 'José' === 'Jose\u0301'.normalize('NFC'));
