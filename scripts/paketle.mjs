#!/usr/bin/env node
// Mağaza paketini üretir: node scripts/paketle.mjs [--cikti DİZİN] [--kok DİZİN] [--etiket v1.2.3]
// Aynı kaynak her makinede bayt bayt aynı ZIP'i verir: sıralı adlar, sabit tarih ve kip, sıkıştırmasız.
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { parseArgs } from 'node:util'; import { crc32 } from 'node:zlib';
const { values: s } = parseArgs({ options: { cikti: { type: 'string' }, kok: { type: 'string' }, etiket: { type: 'string' } } });
const KOK = path.resolve(s.kok || path.join(import.meta.dirname, '..')), CIKTI = path.resolve(s.cikti || path.join(KOK, 'dist'));
const dur = (m) => { console.error('HATA: ' + m); process.exit(1); };

const surum = JSON.parse(fs.readFileSync(path.join(KOK, 'manifest.json'), 'utf8')).version;
const anilan = [...new Set([...fs.readFileSync(path.join(KOK, 'store/WEBSTORE.md'), 'utf8').matchAll(/TektikUYAP-(\d+(?:\.\d+)+)\.zip/g)].map(m => m[1]))];
if (anilan.length !== 1 || anilan[0] !== surum) dur(`sürümler farklı: manifest.json ${surum}, store/WEBSTORE.md ${anilan.join(', ') || '(yok)'}`);
if (s.etiket && s.etiket !== 'v' + surum) dur(`etiket ${s.etiket}, manifest sürümü ${surum}`);

// Yalnız izinli yerler ve türler girer; oralarda başka bir şey varsa sessizce atlamak yerine durulur
const IZINLI = [/^manifest\.json$/, /^LICENSE$/, /^src\/[\w.-]+\.(js|css|html)$/, /^icons\/[\w.-]+\.png$/], COP = /(^|\/)(\.DS_Store|Thumbs\.db|\._[^/]*)$/;
const gez = (y) => { const t = fs.lstatSync(path.join(KOK, y)); return t.isDirectory() ? fs.readdirSync(path.join(KOK, y)).flatMap(a => gez(y + '/' + a)) : [y]; };
const adlar = ['manifest.json', 'LICENSE', 'src', 'icons'].flatMap(gez).filter(a => !COP.test(a)).sort();
for (const a of adlar) if (!IZINLI.some(r => r.test(a)) || !fs.lstatSync(path.join(KOK, a)).isFile()) dur(`pakete girmemesi gereken dosya: ${a}`);

const TARIH = ((2020 - 1980) << 9) | (1 << 5) | 1, yerel = [], merkez = []; let konum = 0;
for (const a of adlar) {
  const ad = Buffer.from(a), veri = fs.readFileSync(path.join(KOK, a)), ortak = Buffer.alloc(26);
  ortak.writeUInt16LE(20, 0); ortak.writeUInt16LE(0x0800, 2); ortak.writeUInt16LE(TARIH, 8); ortak.writeUInt32LE(crc32(veri), 10);
  ortak.writeUInt32LE(veri.length, 14); ortak.writeUInt32LE(veri.length, 18); ortak.writeUInt16LE(ad.length, 22);
  const son = Buffer.alloc(14); son.writeUInt32LE((0o100644 << 16) >>> 0, 6); son.writeUInt32LE(konum, 10);
  yerel.push(Buffer.from('PK\x03\x04', 'latin1'), ortak, ad, veri);
  merkez.push(Buffer.from('PK\x01\x02\x14\x03', 'latin1'), ortak, son, ad); // 0x03: Unix kipi
  konum += 30 + ad.length + veri.length;
}
const m = Buffer.concat(merkez), bitis = Buffer.alloc(22);
bitis.writeUInt32LE(0x06054b50, 0); bitis.writeUInt16LE(adlar.length, 8); bitis.writeUInt16LE(adlar.length, 10); bitis.writeUInt32LE(m.length, 12); bitis.writeUInt32LE(konum, 16);
const zip = Buffer.concat([...yerel, m, bitis]), hedef = path.join(CIKTI, `TektikUYAP-${surum}.zip`);
fs.mkdirSync(CIKTI, { recursive: true }); fs.writeFileSync(hedef, zip);
console.log(adlar.join('\n')); console.log(`\n${hedef}\nsha256 ${createHash('sha256').update(zip).digest('hex')}`);
