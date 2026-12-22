// A plain zip with nothing squeezed, enough to hand a year of invoices to someone
const T = Uint32Array.from({ length: 256 }, (_, n) => { for (let i = 0; i < 8; i++) n = n & 1 ? 3988292384 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const v of b) c = T[(c ^ v) & 255] ^ c >>> 8; return ~c >>> 0; };
const le = (...a) => a.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => v >>> i * 8 & 255));
export const zip = files => {
  const out = [], dir = []; let at = 0; const add = (a, b) => { a.push(b); return b.length; };
  for (const [name, data] of files) { const n = new TextEncoder().encode(name), b = typeof data === 'string' ? new TextEncoder().encode(data) : data, h = [[20, 2], [2048, 2], [0, 2], [0, 2], [23690, 2], [crc(b), 4], [b.length, 4], [b.length, 4], [n.length, 2], [0, 2]], p = at;
    at += add(out, Uint8Array.from([80, 75, 3, 4, ...le(...h), ...n])) + add(out, b); dir.push(Uint8Array.from([80, 75, 1, 2, 20, 0, ...le(...h, [0, 2], [0, 2], [0, 2], [0, 4], [p, 4]), ...n])); }
  const size = dir.reduce((a, d) => a + d.length, 0); return new Blob([...out, ...dir, Uint8Array.from([80, 75, 5, 6, ...le([0, 4], [dir.length, 2], [dir.length, 2], [size, 4], [at, 4], [0, 2])])], { type: 'application/zip' });
};
