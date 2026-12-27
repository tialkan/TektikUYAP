import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
import { DEPO_KOKU, EKLENTI, geciciDizin, zipOku } from '../yardimci/ortak.mjs';
const calistir = (b, ...a) => { const r = spawnSync(process.execPath, [path.join(DEPO_KOKU, 'scripts', b), ...a], { encoding: 'utf8' }); return { kod: r.status, cikti: r.stdout + r.stderr }; };
const surum = JSON.parse(fs.readFileSync(path.join(EKLENTI, 'manifest.json'))).version;
function kopya(t) { const d = geciciDizin('betik'); t.after(() => fs.rmSync(d, { recursive: true, force: true })); for (const y of ['manifest.json', 'LICENSE', 'src', 'icons', 'store/WEBSTORE.md']) fs.cpSync(path.join(EKLENTI, y), path.join(d, y), { recursive: true }); return d; }
const yaz = (d, y, v) => { fs.mkdirSync(path.dirname(path.join(d, y)), { recursive: true }); fs.writeFileSync(path.join(d, y), v); };

test('paket yinelenebilir ve yalnız izinli dosyaları içerir', (t) => {
  const d = kopya(t), ad = `TektikUYAP-${surum}.zip`;
  const bir = calistir('paketle.mjs', '--kok', d, '--cikti', path.join(d, 'c1')); assert.equal(bir.kod, 0, bir.cikti);
  yaz(d, 'src/.DS_Store', 'x'); for (const f of fs.readdirSync(path.join(d, 'src'))) fs.utimesSync(path.join(d, 'src', f), 1e9, 1e9);
  assert.equal(calistir('paketle.mjs', '--kok', d, '--cikti', path.join(d, 'c2')).kod, 0);
  const a = fs.readFileSync(path.join(d, 'c1', ad)); assert.ok(a.equals(fs.readFileSync(path.join(d, 'c2', ad))), 'iki paket farklı');
  const l = zipOku(a); assert.ok(l.some(x => x.ad === 'manifest.json')); for (const x of l) assert.ok(x.veri.equals(fs.readFileSync(path.join(d, x.ad))), x.ad);
});
test('sürüm, etiket ve yabancı dosya uyuşmazlığında paket çıkmaz', (t) => {
  const d = kopya(t), dene = (...a) => calistir('paketle.mjs', '--kok', d, '--cikti', path.join(d, 'c'), ...a);
  assert.equal(dene('--etiket', 'v' + surum).kod, 0); assert.match(dene('--etiket', 'v0.0.1').cikti, /etiket/);
  yaz(d, 'src/yedek.js.bak', 'x'); assert.match(dene().cikti, /yedek\.js\.bak/); fs.rmSync(path.join(d, 'src/yedek.js.bak'));
  const m = JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'))); yaz(d, 'manifest.json', JSON.stringify({ ...m, version: '9.9.9' }));
  const r = dene(); assert.equal(r.kod, 1); assert.match(r.cikti, /sürümler farklı/);
});
test('kişisel veri taraması yakalar, tarih/adres/küçük numarada susar, değeri yazmaz', (t) => {
  const d = geciciDizin('kv'); t.after(() => fs.rmSync(d, { recursive: true, force: true })); const tara = () => calistir('kisisel-veri.mjs', '--kok', d);
  yaz(d, 'a.md', '2026/1 2026/99 2026/12/01 01/02/2026 https://x.org/2026/1234 1280/720 v2026/123abc 12345678901'); assert.equal(tara().kod, 0, tara().cikti);
  const no = ['2024', '4321'].join('/'), kimlik = ['100000', '00146'].join(''); // parçalı: tarama kendi testini yakalamasın
  yaz(d, 'b.js', `// ${no} Esas\n// ${kimlik}`); yaz(d, 'c.udf', 'x');
  const r = tara(); assert.equal(r.kod, 1); for (const k of [/b\.js:1/, /b\.js:2/, /c\.udf/]) assert.match(r.cikti, k); assert.ok(!r.cikti.includes('4321') && !r.cikti.includes(kimlik));
});
