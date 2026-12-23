// The invoice as PDF/A-3. When it is complete, the e-invoice data sits inside it as factur-x.xml
import { invoice, esc } from './core.js?v=28a6e27a9b';
import { xml, ready } from './cii.js?v=28a6e27a9b';

export const load = { file: async f => new Uint8Array(await (await fetch(new URL('./fonts/' + f, import.meta.url))).arrayBuffer()) };
// ---------- fonts: which letter is which drawing, and how wide ----------
const parse = b => {
  const d = new DataView(b.buffer, b.byteOffset, b.length), T = {}; for (let i = 0; i < d.getUint16(4); i++) { const o = 12 + i * 16; T[String.fromCharCode(...b.slice(o, o + 4))] = d.getUint32(o + 8); }
  const c = T.cmap, map = new Map(); let s = 0; for (let i = 0; i < d.getUint16(c + 2); i++) { const o = c + d.getUint32(c + 8 + i * 8); if (d.getUint16(o) === 4) s = o; }
  const n = d.getUint16(s + 6) / 2; for (let i = 0; i < n; i++) { const end = d.getUint16(s + 14 + i * 2), st = d.getUint16(s + 16 + n * 2 + i * 2), dl = d.getUint16(s + 16 + n * 4 + i * 2), ro = s + 16 + n * 6 + i * 2, r = d.getUint16(ro); for (let u = st; u <= end && u < 65535; u++) { const g = r ? d.getUint16(ro + r + (u - st) * 2) : u; if (g || !r) map.set(u, r && !g ? 0 : (g + dl) & 65535); } }
  const em = d.getUint16(T.head + 18), k = d.getUint16(T.hhea + 34), w = g => Math.round(d.getUint16(T.hmtx + Math.min(g, k - 1) * 4) * 1000 / em), q = v => Math.round(v * 1000 / em);
  return { b, map, w, up: q(d.getInt16(T.hhea + 4)), down: q(d.getInt16(T.hhea + 6)), box: [36, 38, 40, 42].map(o => q(d.getInt16(T.head + o))) };
};
let F; const fonts = () => F ||= Promise.all(['r.ttf', 'b.ttf'].map(load.file)).then(([r, b]) => ({ r: parse(r), b: parse(b) })).catch(e => { F = null; throw e; });
const plainText = t => t.normalize('NFC').replace(/[\u202f\u00a0]/g, ' ').replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '').replace(/ +/g, ' ');
export const canPdf = async x => { const f = await fonts(); return [...plainText(Object.values(invoice(x)).filter(v => typeof v === 'string').join(''))].every(c => c === '\n' || f.r.map.get(c.codePointAt(0))); };

// ---------- a small sRGB profile, so colours mean the same everywhere ----------
const icc = () => {
  const a4 = n => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255], s = t => [...t].map(c => c.charCodeAt(0)), fx = v => a4(Math.round(v * 65536)), xyz = v => [...s('XYZ '), 0, 0, 0, 0, ...v.flatMap(fx)], pad = a => { while (a.length % 4) a.push(0); return a; };
  const curve = [...s('curv'), 0, 0, 0, 0, ...a4(256), ...Array.from({ length: 256 }, (_, i) => { const v = i / 255, y = Math.round((v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4) * 65535); return [y >> 8, y & 255]; }).flat()], name = s('sRGB\0');
  const tags = [['desc', [...s('desc'), 0, 0, 0, 0, ...a4(name.length), ...name, ...Array(78).fill(0)]], ['cprt', [...s('text'), 0, 0, 0, 0, ...s('No copyright, use freely\0')]], ['wtpt', xyz([.9642, 1, .8249])], ['rXYZ', xyz([.4361, .2225, .0139])], ['gXYZ', xyz([.3851, .7169, .0971])], ['bXYZ', xyz([.1431, .0606, .7141])], ['rTRC', curve], ['gTRC', curve], ['bTRC', curve]];
  let at = 128 + 4 + tags.length * 12; const dir = [], body = []; for (const [n, d] of tags) { const l = d.length; pad(d); if (n === 'gTRC' || n === 'bTRC') { dir.push(...s(n), ...a4(at - curve.length), ...a4(l)); continue; } dir.push(...s(n), ...a4(at), ...a4(l)); body.push(...d); at += d.length; }
  return Uint8Array.from([...a4(at), 0, 0, 0, 0, 2, 16, 0, 0, ...s('mntrRGB XYZ '), 7, 234, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, ...s('acsp'), ...Array(28).fill(0), ...[.9642, 1, .8249].flatMap(fx), ...Array(48).fill(0), ...a4(tags.length), ...dir, ...body]);
};
const squeeze = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
const hex = n => n.toString(16).padStart(4, '0').toUpperCase();

export const pdf = async x => {
  const f = await fonts(), v = invoice(x), w = v.w, W = 595, H = 842, M = 46, X2 = 316, out = [], used = { r: new Map(), b: new Map() }; let y;
  const chars = (t, k) => [...plainText(t)].map(c => [f[k].map.get(c.codePointAt(0)), c]).filter(q => q[0]), TR = { r: -.008, b: -.032 };
  const width = (t, z, k = 'r') => chars(t, k).reduce((a, [g]) => a + f[k].w(g) / 1000 + TR[k], 0) * z;
  const text = (t, px, py, z, k = 'r', col = '0 0 0') => { const c = chars(t, k); if (!c.length) return; c.forEach(([g, u]) => used[k].set(g, u)); out.push(`BT ${col} rg /${k} ${z} Tf ${(TR[k] * z).toFixed(2)} Tc ${px.toFixed(1)} ${(H - py).toFixed(1)} Td <${c.map(([g]) => hex(g)).join('')}> Tj ET`); };
  const right = (t, py, z, k) => text(t, W - M - width(t, z, k), py, z, k), pink = '1 .176 .333';
  const line = py => out.push(`0 0 0 RG 1.6 w ${M} ${H - py} m ${W - M} ${H - py} l S`);
  const wrap = (t, z, k, max) => t.split('\n').flatMap(p => { const o = ['']; for (let q of p.split(' ')) { while (width(q, z, k) > max) { let n = q.length - 1; while (n > 1 && width(q.slice(0, n), z, k) > max) n--; if (o.at(-1)) o.push(''); o[o.length - 1] = q.slice(0, n); o.push(''); q = q.slice(n); } const s = (o.at(-1) ? o.at(-1) + ' ' : '') + q; if (width(s, z, k) > max && o.at(-1)) o.push(q); else o[o.length - 1] = s; } return o; });
  const block = (label, lines, px) => { text(label, px, y, 9, 'b', pink); let q = y + 17; lines.forEach((l, i) => wrap(l, i ? 10.5 : 14, i ? 'r' : 'b', W / 2 - M - 10).forEach(t => { text(t, px, q, i ? 10.5 : 14, i ? 'r' : 'b'); q += i ? 14.5 : 18; })); return q; };
  const pill = (t, py, z) => { const tw = width(t, z, 'b'), h = z * 1.34, p = z * .46, L = W - M - tw - 2 * p, R = W - M, r = h / 2, k = r * .5523, b = H - py - z * .31, a = b + h; out.push(`${pink} rg ${L + r} ${b} m ${R - r} ${b} l ${R - r + k} ${b} ${R} ${b + r - k} ${R} ${b + r} c ${R} ${b + r + k} ${R - r + k} ${a} ${R - r} ${a} c ${L + r} ${a} l ${L + r - k} ${a} ${L} ${b + r + k} ${L} ${b + r} c ${L} ${b + r - k} ${L + r - k} ${b} ${L + r} ${b} c f`); text(t, L + p, py, z, 'b', '1 1 1'); };
  let z = 58; while (width(v.title, z, 'b') > W - 2 * M) z--; text(v.title, M - 3, 92, z, 'b'); if (v.no) text(v.no, M - 1, 130, 28, 'b', pink);
  y = 182; line(y - 20);
  const a = block(w.from, [v.me, ...v.addr.split('\n').filter(Boolean), v.tax && w.tax + ' ' + v.tax].filter(Boolean), M), b = block(w.to, [v.who, ...v.caddr.split('\n').filter(Boolean), v.ctax && w.ctax + ' ' + v.ctax].filter(Boolean), X2);
  y = Math.max(a, b) + 14; line(y); y += 22;
  let more = 0; [[w.made, v.made], [w.done, v.done], [w.due, v.due], [w.cref, v.cref]].filter(r => r[1]).forEach(([l, t], i) => { const px = M + i * 170; text(l, px, y, 9, 'b', pink); const s = wrap(t, 11.5, 'b', 158); more = Math.max(more, s.length - 1); s.forEach((s, j) => text(s, px, y + 16 + j * 14, 11.5, 'b')); });
  y += 38 + more * 14; line(y); y += 26;
  text(w.what, M, y - 4, 9, 'b', pink); y += 18; wrap(v.what, 20, 'b', W - 2 * M).forEach(t => { text(t, M, y, 20, 'b'); y += 25; });
  y += 4; line(y); y += 24;
  if (v.rate) { [[w.net, v.net], [`${w.vat} ${v.rate}%`, v.tax_]].forEach(([l, t]) => { text(l, M, y, 12); right(t, y, 12, 'r'); y += 20; }); y += 8; } else y += 8;
  y += 12; text(w.total, M, y, 26, 'b'); pill(v.total, y, 26); y += 30;
  if (v.note) { wrap(v.note, 10, 'r', W - 2 * M).forEach(t => { text(t, M, y, 10); y += 14; }); y += 6; }
  if (!v.quote && !x.c) { line(y); y += 24; text(w.pay, M, y - 2, 9, 'b', pink); text(v.me, M, y + 16, 14, 'b'); text(v.pay, M, y + 34, 14, 'b'); if (v.no) { text(w.ref, X2, y - 2, 9, 'b', pink); text(v.no, X2, y + 16, 14, 'b'); } }
  text('exposure.money', M, H - 34, 8.5, 'r', '.45 .45 .45');

  // ---------- the file around it ----------
  const enc = s => new TextEncoder().encode(s), parts = [], at = []; let size = 0; const put = q => { const c = typeof q === 'string' ? enc(q) : q; parts.push(c); size += c.length; };
  const obj = (d, s) => { at.push(size); put(`${at.length} 0 obj\n${s ? d.replace(/>>$/, `/Length ${s.length}>>`) : d}\n`); if (s) { put('stream\n'); put(s); put('\nendstream\n'); } put('endobj\n'); };
  const data = ready(x) ? enc(xml(x)) : null, day = /^\d{4}-\d\d-\d\d$/.test(x.made || '') ? x.made : '2026-01-01', pd = `(D:${day.replace(/-/g, '')}120000Z)`, z6 = '/Filter/FlateDecode';
  const fx = 'urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#', prop = (n, d) => `<rdf:li rdf:parseType="Resource"><pdfaProperty:name>${n}</pdfaProperty:name><pdfaProperty:valueType>Text</pdfaProperty:valueType><pdfaProperty:category>external</pdfaProperty:category><pdfaProperty:description>${d}</pdfaProperty:description></rdf:li>`;
  const xmp = enc(`<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>\n<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"><pdfaid:part>3</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${esc(`${v.title} ${v.no}`.trim())}</rdf:li></rdf:Alt></dc:title><dc:creator><rdf:Seq><rdf:li>${esc(v.me)}</rdf:li></rdf:Seq></dc:creator></rdf:Description><rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/"><xmp:CreatorTool>Exposure</xmp:CreatorTool><xmp:CreateDate>${day}T12:00:00Z</xmp:CreateDate><xmp:ModifyDate>${day}T12:00:00Z</xmp:ModifyDate></rdf:Description>${data ? `<rdf:Description rdf:about="" xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/" xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#" xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#"><pdfaExtension:schemas><rdf:Bag><rdf:li rdf:parseType="Resource"><pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema><pdfaSchema:namespaceURI>${fx}</pdfaSchema:namespaceURI><pdfaSchema:prefix>fx</pdfaSchema:prefix><pdfaSchema:property><rdf:Seq>${prop('DocumentFileName', 'name of the embedded XML invoice file')}${prop('DocumentType', 'INVOICE')}${prop('Version', 'The actual version of the Factur-X XML schema')}${prop('ConformanceLevel', 'The conformance level of the embedded Factur-X data')}</rdf:Seq></pdfaSchema:property></rdf:li></rdf:Bag></pdfaExtension:schemas></rdf:Description><rdf:Description rdf:about="" xmlns:fx="${fx}"><fx:DocumentType>INVOICE</fx:DocumentType><fx:DocumentFileName>factur-x.xml</fx:DocumentFileName><fx:Version>1.0</fx:Version><fx:ConformanceLevel>EN 16931</fx:ConformanceLevel></rdf:Description>` : ''}</rdf:RDF></x:xmpmeta>\n<?xpacket end="w"?>`);
  put('%PDF-1.7\n'); put(Uint8Array.from([37, 226, 227, 207, 211, 10]));
  const prof = icc();
  obj(`<</Type/Catalog/Pages 2 0 R/Metadata 5 0 R/Lang(${x.lang === 'de' ? 'de-DE' : 'en-GB'})/OutputIntents[<</Type/OutputIntent/S/GTS_PDFA1/OutputConditionIdentifier(sRGB)/Info(sRGB)/DestOutputProfile 6 0 R>>]${data ? '/AF[15 0 R]/Names<</EmbeddedFiles<</Names[(factur-x.xml) 15 0 R]>>>>' : ''}>>`);
  obj('<</Type/Pages/Kids[3 0 R]/Count 1>>');
  obj(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Contents 4 0 R/Resources<</Font<</r 7 0 R/b 11 0 R>>>>>>`);
  obj(`<<${z6}>>`, await squeeze(enc(out.join('\n')))); obj('<</Type/Metadata/Subtype/XML>>', xmp); obj(`<</N 3${z6}>>`, await squeeze(prof));
  for (const [k, n, i] of [['r', 'ExposureSans-Regular', 7], ['b', 'ExposureSans-Bold', 11]]) {
    const q = f[k], g = [...used[k]].sort((a, b) => a[0] - b[0]), u = c => [...Array(c.length)].map((_, j) => hex(c.charCodeAt(j))).join('');
    obj(`<</Type/Font/Subtype/Type0/BaseFont/${n}/Encoding/Identity-H/DescendantFonts[<</Type/Font/Subtype/CIDFontType2/BaseFont/${n}/CIDSystemInfo<</Registry(Adobe)/Ordering(Identity)/Supplement 0>>/FontDescriptor ${i + 1} 0 R/CIDToGIDMap/Identity/DW 0/W[${g.map(([c]) => `${c}[${q.w(c)}]`).join('')}]>>]/ToUnicode ${i + 3} 0 R>>`);
    obj(`<</Type/FontDescriptor/FontName/${n}/Flags 32/FontBBox[${q.box.join(' ')}]/ItalicAngle 0/Ascent ${q.up}/Descent ${q.down}/CapHeight 727/StemV ${k === 'b' ? 140 : 80}/FontFile2 ${i + 2} 0 R>>`);
    obj(`<</Length1 ${q.b.length}${z6}>>`, await squeeze(q.b));
    const rows = []; for (let j = 0; j < g.length; j += 100) { const p = g.slice(j, j + 100); rows.push(`${p.length} beginbfchar\n${p.map(([c, t]) => `<${hex(c)}> <${u(t)}>`).join('\n')}\nendbfchar`); }
    obj(`<<${z6}>>`, await squeeze(enc(`/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo <</Registry (Adobe) /Ordering (UCS) /Supplement 0>> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${rows.join('\n')}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`)));
  }
  if (data) { obj('<</Type/Filespec/F(factur-x.xml)/UF(factur-x.xml)/Desc(E-invoice data)/AFRelationship/Alternative/EF<</F 16 0 R/UF 16 0 R>>>>'); obj(`<</Type/EmbeddedFile/Subtype/text#2Fxml/Params<</Size ${data.length}/ModDate${pd}>>${z6}>>`, await squeeze(data)); }
  let h1 = 2166136261, h2 = 5381; for (const c of parts) for (let i = 0; i < c.length; i += 7) { h1 = Math.imul(h1 ^ c[i], 16777619) >>> 0; h2 = (Math.imul(h2, 33) + c[i]) >>> 0; } const id = [h1, h2, h1 ^ h2, h2 >>> 1].map(n => (n >>> 0).toString(16).padStart(8, '0')).join('');
  const x0 = size, N = at.length + 1; put(`xref\n0 ${N}\n0000000000 65535 f \n${at.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${N}/Root 1 0 R/ID[<${id}><${id}>]>>\nstartxref\n${x0}\n%%EOF\n`);
  const all = new Uint8Array(size); let o = 0; for (const c of parts) { all.set(c, o); o += c.length; } return all;
};
// "Invoice 2026-001 Hotel Miragem.pdf", for whoever saves it
export const fileName = (x, other) => { const v = invoice(x); return `${v.title} ${v.no} ${other}`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/ +/g, ' ').trim() + '.pdf'; };
