import test from 'node:test'; import assert from 'node:assert/strict'; import { spawnSync } from 'node:child_process'; import fs from 'node:fs'; import path from 'node:path';
import { baglam, geciciDizin, zipOku } from '../yardimci/ortak.mjs'; import { GENEL } from '../yardimci/arayuz.mjs';
const Zip = baglam(['src/zip.js']).al(GENEL.zip);
const kur = async (l) => Buffer.from(await (await Zip.build(l)).arrayBuffer());
const veri = (s) => new TextEncoder().encode(s);

test('adlar, içerik, CRC ve UTF-8 bayrağı', async () => {
  const buyuk = new Uint8Array(200_000).map((_, i) => i * 31), g = [['001 - Dilekçe ĞÜŞİÖÇ ğüşıöç.pdf', veri('123456789')], ['boş.bin', new Uint8Array()], ['büyük.udf', buyuk]];
  const l = zipOku(await kur(g.map(([name, data]) => ({ name, data }))));
  assert.deepEqual(l.map(d => d.ad), g.map(d => d[0])); assert.ok(l.every(d => d.utf8));
  l.forEach((d, i) => assert.ok(d.veri.equals(Buffer.from(g[i][1])), d.ad));
});
test('boş liste geçerli, kayıtsız ZIP verir', async () => assert.deepEqual(zipOku(await kur([])), []));
test('unzip arşivi sağlam bulur', async (t) => {
  if (spawnSync('unzip', ['-v']).error) return t.skip('unzip yok');
  const d = geciciDizin('zip'); t.after(() => fs.rmSync(d, { recursive: true }));
  const y = path.join(d, 'a.zip'); fs.writeFileSync(y, await kur([{ name: 'a.txt', data: veri('a') }, { name: 'b.txt', data: veri('b') }]));
  const r = spawnSync('unzip', ['-tq', y], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr);
});
