// QR code encoder (ISO/IEC 18004): UTF-8 bytes, versions 1 to 40, error correction M, or L when M is too small.
const ECC = {
  M: { bits: 0, len: [10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28],
    blocks: [1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49] },
  L: { bits: 1, len: [7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30],
    blocks: [1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25] },
};
const aligns = v => {
  if (v === 1) return [];
  const n = Math.floor(v / 7) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6];
  for (let p = v * 4 + 10; r.length < n; p -= step) r.splice(1, 0, p);
  return r;
};
const rawBytes = v => {
  let r = (16 * v + 128) * v + 64;
  if (v > 1) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; }
  return r >> 3;
};
export const capacity = (v, l) => rawBytes(v) - ECC[l].len[v - 1] * ECC[l].blocks[v - 1] - (v < 10 ? 2 : 3);
const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
function divisor(n) {
  const r = Array(n).fill(0); r[n - 1] = 1; let root = 1;
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); }
  return r;
}
function remainder(data, div) {
  const r = div.map(() => 0);
  for (const b of data) { const f = b ^ r.shift(); r.push(0); if (f) div.forEach((c, i) => { r[i] ^= mul(c, f); }); }
  return r;
}
function codewords(bytes, v, l) {
  const size = capacity(v, l) + (v < 10 ? 2 : 3), bits = [];
  const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => put(b, 8)); put(0, 4);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join('').padEnd(8, '0'), 2));
  for (let p = 0xec; data.length < size; p ^= 0xec ^ 0x11) data.push(p);
  const n = ECC[l].blocks[v - 1], e = ECC[l].len[v - 1], short = Math.floor(size / n), extra = size % n, div = divisor(e), blocks = [];
  for (let i = 0, k = 0; i < n; i++) { const d = data.slice(k, k += short + (i >= n - extra ? 1 : 0)); blocks.push({ d, e: remainder(d, div) }); }
  const out = [];
  for (let i = 0; i <= short; i++) for (const b of blocks) if (i < b.d.length) out.push(b.d[i]);
  for (let i = 0; i < e; i++) for (const b of blocks) out.push(b.e[i]);
  return out;
}
const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
function penalty(m) {
  const n = m.length; let p = 0, dark = 0;
  for (const g of [m, m[0].map((_, x) => m.map(r => r[x]))]) for (const row of g) {
    const s = row.map(Number).join('');
    for (const run of s.match(/0{5,}|1{5,}/g) || []) p += run.length - 2;
    const q = `0000${s}0000`;
    for (let i = 0; i + 11 <= q.length; i++) { const w = q.substr(i, 11); if (w === '10111010000' || w === '00001011101') p += 40; }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (m[y][x]) dark++;
    if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3;
  }
  return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}
function build(v, l, words) {
  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(false)), fixed = m.map(r => r.slice());
  const set = (x, y, on) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = !!on; fixed[y][x] = true; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4);
  }
  const a = aligns(v), z = a.length - 1;
  a.forEach((cx, i) => a.forEach((cy, j) => {
    if ((!i && !j) || (!i && j === z) || (i === z && !j)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  if (v > 6) {
    let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const p = n - 11 + i % 3, q = Math.floor(i / 3), on = (b >>> i) & 1; set(p, q, on); set(q, p, on); }
  }
  const format = k => {
    const d = (ECC[l].bits << 3) | k; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = ((d << 10) | r) ^ 0x5412, bit = i => (b >>> i) & 1;
    for (let i = 0; i < 6; i++) set(8, i, bit(i));
    set(8, 7, bit(6)); set(8, 8, bit(7)); set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, true);
  };
  format(0);
  let i = 0;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = (right + 1) & 2 ? k : n - 1 - k;
      if (!fixed[y][x] && i < words.length * 8) { m[y][x] = !!((words[i >> 3] >>> (7 - (i & 7))) & 1); i++; }
    }
  }
  const flip = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASK[k](x, y) === 0) m[y][x] = !m[y][x]; };
  let best = 0, low = Infinity;
  for (let k = 0; k < 8; k++) { flip(k); format(k); const p = penalty(m); if (p < low) { low = p; best = k; } flip(k); }
  flip(best); format(best);
  return m;
}
export function encode(text) {
  const bytes = [...new TextEncoder().encode(text)];
  for (const l of ['M', 'L']) for (let v = 1; v <= 40; v++) if (bytes.length <= capacity(v, l)) return { version: v, level: l, modules: build(v, l, codewords(bytes, v, l)) };
  throw new Error(`This is too long for one QR code. It takes ${bytes.length.toLocaleString('en')} bytes and the limit is 2,953. Shorten it, or put it online and use the link.`);
}
export const EDGE = 4; // empty border the standard asks for, in modules
export function toSvg(modules) {
  const n = modules.length + EDGE * 2;
  const d = modules.flatMap((r, y) => r.flatMap((on, x) => on ? [`M${x + EDGE} ${y + EDGE}h1v1h-1z`] : [])).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="1000" height="1000" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${d}"/></svg>`;
}
