import test from 'node:test'; import assert from 'node:assert/strict';
import { ortamKur } from '../yardimci/chrome.mjs'; import { METIN, SEC } from '../yardimci/arayuz.mjs';
const o = await ortamKur('liste', { taban: 700 });
const iste = (p, dosyaId, pageNumber = 1) => p.ev(`fetch('/list_dosya_evraklar.ajx', { method: 'POST', body: JSON.stringify({ dosyaId: ${JSON.stringify(dosyaId)}, pageNumber: ${pageNumber} }) }).then(r => r.text()).then(() => new Promise(c => setTimeout(c, 100)))`);

test('Avukat listesi: ekler ve bağlı dosya kalır, yenileme yinelemez, sayfalar birleşir, başka dosya değiştirir', async () => {
  o.srv.sayfaSayisi = 2; const p = await o.portal('/bos', 'avukat');
  await iste(p, 'A'); assert.equal(await p.sayac(), 4); await iste(p, 'A'); assert.equal(await p.sayac(), 4);
  await p.panelAc(); assert.match(await p.metin('#tektik-eksik'), /2 sayfasından 1 tanesi/);
  await p.tikla(SEC.kutu); await iste(p, 'A'); assert.equal((await p.kutular(':checked')).length, 4); assert.equal(await p.ev(`${p.oge('#tektik-sifirlandi')}.hidden`), false);
  await iste(p, 'A', 2); assert.equal(await p.sayac(), 7); assert.equal(await p.ev(`${p.oge('#tektik-eksik')}.hidden`), true);
  o.srv.sayfaSayisi = 1; await iste(p, 'B'); assert.equal(await p.sayac(), 4);
  o.srv.istekler.length = o.srv.saat.length = 0; const s = await p.indir(); assert.match(s.durum, METIN.tamam(4));
  assert.deepEqual(s.icerik.map(d => d.ad), ['001 - Tur Bs1a - 01_02_2026.pdf', '002 - Tur Bs1a - EK 1 - Makbuz - 01_02_2026.pdf', '003 - Tur Bs1b - 01_02_2026.pdf', '004 - Tur Bs1c - 01_02_2026.pdf']);
  assert.deepEqual(o.srv.istekler.map(i => i.dosyaId), ['B', 'B', 'B', 'BAGLI']);
  for (let i = 1; i < 4; i++) assert.ok(o.srv.saat[i] - o.srv.saat[i - 1] >= 690, 'istekler tabandan sık: ' + (o.srv.saat[i] - o.srv.saat[i - 1]));
  await p.kapat();
});
test('teyit ekranı açıkken liste değişirse indirme başlamaz', async () => {
  const p = await o.portal('/bos'); const liste = (d, n) => p.json({ dosyaId: d, evraklar: Array.from({ length: n }, (_, i) => ({ evrakId: d + '-' + i, dosyaId: d })) });
  await liste('T1', 101); await p.indirBasla(); assert.equal(await p.hal(), 'teyit'); await liste('T2', 2); o.srv.istekler.length = 0;
  await p.tikla('#tektik-baslat'); await p.uyu(900); assert.equal(await p.hal(), 'liste'); assert.match(await p.metin('#tektik-sifirlandi'), /Liste değişti/); assert.equal(o.srv.istekler.length, 0); await p.kapat();
});
test('yakalanmamış hata yok', () => assert.deepEqual(o.istisnalar, []));
