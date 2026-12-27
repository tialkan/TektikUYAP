#!/usr/bin/env node
// Depoya gerçek dosya bilgisi girmesini önler: node scripts/kisisel-veri.mjs [--kok DİZİN]
// Kural: örneklerde esas/karar sıra numarası 100'den küçük olmalı (2026/1). Aranan: YYYY/100+, geçerli T.C. kimlik no, UYAP evrak dosyası.
// Bulunan değer günlüğe açık yazılmaz. Görsellerin içini ve git geçmişini GÖRMEZ.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path'; import { parseArgs } from 'node:util';
const { values: s } = parseArgs({ options: { kok: { type: 'string' } } });
const KOK = path.resolve(s.kok || path.join(import.meta.dirname, '..'));
const ESAS = /(?<![\w/.\-])(?:19[89]|20[0-4])\d\s?\/\s?([1-9]\d{2,6})(?![\w/]|\.\d)/g, KIMLIK = /(?<![\w.])[1-9]\d{10}(?![\w.]*\w)/g;
const kimlikMi = (t) => { const d = [...t].map(Number), tek = d[0] + d[2] + d[4] + d[6] + d[8], cift = d[1] + d[3] + d[5] + d[7];
  return (((tek * 7 - cift) % 10) + 10) % 10 === d[9] && (tek + cift + d[9]) % 10 === d[10]; };
const gez = (d) => fs.readdirSync(path.join(KOK, d), { withFileTypes: true }).flatMap(e => ['.git', 'dist', 'node_modules'].includes(e.name) ? [] : e.isDirectory() ? gez(path.join(d, e.name)) : e.isFile() ? [path.join(d, e.name)] : []);
let dosyalar;
if (fs.existsSync(path.join(KOK, '.git'))) dosyalar = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: KOK, encoding: 'utf8' }).split('\0').filter(f => f && fs.existsSync(path.join(KOK, f)));
else dosyalar = gez('');
const bulgu = [];
for (const f of dosyalar) {
  if (/\.(udf|pdf|har|tiff?|docx?|zip|pem|key)$/i.test(f)) { bulgu.push(`${f}: bu tür dosya depoya girmemeli`); continue; }
  const b = fs.readFileSync(path.join(KOK, f)); if (b.includes(0)) continue;
  b.toString('utf8').split('\n').forEach((satir, i) => {
    for (const m of satir.matchAll(ESAS)) bulgu.push(`${f}:${i + 1}: gerçek olabilecek esas/karar no (${m[0].slice(0, 4)}/${'*'.repeat(m[1].length)})`);
    for (const m of satir.matchAll(KIMLIK)) if (kimlikMi(m[0])) bulgu.push(`${f}:${i + 1}: geçerli T.C. kimlik no biçimi`);
  });
}
if (bulgu.length) { console.error(bulgu.join('\n') + '\n\nGerçekse sayıyı 100\'den küçük kurgusal bir numarayla değiştirin; daha önce commit edildiyse geçmişten de silin.'); process.exit(1); }
console.log(`${dosyalar.length} dosya tarandı, bulgu yok.`);
