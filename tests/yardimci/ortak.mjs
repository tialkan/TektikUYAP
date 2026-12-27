import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import zlib from 'node:zlib';

export const DEPO_KOKU = path.resolve(import.meta.dirname, '../..');
export const EKLENTI = path.resolve(process.env.TEKTIK_EKLENTI || DEPO_KOKU); // başka bir kopyayı sınamak için
export const kaynak = (yol) => fs.readFileSync(path.join(EKLENTI, yol), 'utf8');
export const geciciDizin = (ad) => fs.mkdtempSync(path.join(process.env.TEKTIK_TMP || os.tmpdir(), `tektik-${ad}-`));

/** Klasik betikleri tek bağlamda çalıştırır. Üst düzey const'lar genel nesneye düşmediği için adlar ifadeyle okunur. */
export function baglam(dosyalar, genel = {}) {
  const ctx = vm.createContext({ console, TextEncoder, TextDecoder, URL, Blob, setTimeout, clearTimeout, ...genel });
  for (const d of dosyalar) vm.runInContext(kaynak(d), ctx, { filename: d });
  return { ctx, al: (ifade) => vm.runInContext(ifade, ctx) };
}

/** ZIP'i merkezi dizinden okur; CRC, boyut ve yerel başlık tutarlılığını da denetler. STORE ve DEFLATE tanır. */
export function zipOku(b) {
  let s = b.length - 22;
  while (s >= 0 && b.readUInt32LE(s) !== 0x06054b50) s--;
  if (s < 0) throw new Error('ZIP sonu kaydı yok');
  const n = b.readUInt16LE(s + 10); let p = b.readUInt32LE(s + 16); const liste = [];
  if (p + b.readUInt32LE(s + 12) !== s) throw new Error('merkezi dizin boyutu/konumu yanlış');
  for (let i = 0; i < n; i++) {
    if (b.readUInt32LE(p) !== 0x02014b50) throw new Error('merkezi kayıt imzası yanlış');
    const adU = b.readUInt16LE(p + 28), ekU = b.readUInt16LE(p + 30), yorumU = b.readUInt16LE(p + 32), yer = b.readUInt32LE(p + 42), boy = b.readUInt32LE(p + 20);
    const ad = b.subarray(p + 46, p + 46 + adU);
    if (b.readUInt32LE(yer) !== 0x04034b50) throw new Error('yerel kayıt imzası yanlış');
    if (!b.subarray(yer + 30, yer + 30 + b.readUInt16LE(yer + 26)).equals(ad)) throw new Error('yerel ve merkezi ad farklı');
    // Yerel başlık merkezi kayıtla aynı olmalı; akış kipinde (bit 3) CRC ve boyut sonradan yazılır, karşılaştırılmaz
    const akis = b.readUInt16LE(p + 8) & 8;
    for (const [ya, me, n] of [[6, 8, 'bayrak'], [8, 10, 'yöntem']]) if (b.readUInt16LE(yer + ya) !== b.readUInt16LE(p + me)) throw new Error('yerel ve merkezi ' + n + ' farklı');
    for (const k of [14, 18, 22]) if (!akis && b.readUInt32LE(yer + k) !== b.readUInt32LE(p + k + 2)) throw new Error('yerel ve merkezi CRC/boyut farklı');
    const bas = yer + 30 + b.readUInt16LE(yer + 26) + b.readUInt16LE(yer + 28), ham = b.subarray(bas, bas + boy);
    const veri = b.readUInt16LE(p + 10) === 8 ? zlib.inflateRawSync(ham) : ham;
    if (veri.length !== b.readUInt32LE(p + 24) || zlib.crc32(veri) !== b.readUInt32LE(p + 16)) throw new Error('boyut ya da CRC yanlış: ' + ad);
    liste.push({ ad: ad.toString('utf8'), utf8: !!(b.readUInt16LE(p + 8) & 0x800), veri });
    p += 46 + adU + ekU + yorumU;
  }
  return liste;
}
