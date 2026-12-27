import test from 'node:test'; import assert from 'node:assert/strict';
import { ortamKur } from '../yardimci/chrome.mjs'; import { HATA_DOSYASI, KANCA_ILETISI, METIN } from '../yardimci/arayuz.mjs';
const o = await ortamKur('ag');

test('indirme sürerken başka dosya açılırsa ZIP ve istekler ilk dosyada kalır', async () => {
  const p = await o.portal('/bos');
  await p.yanit('/liste?d=Dan'); assert.equal(await p.sayac(), 3);
  await p.yanit('/liste?d=B'); assert.equal(await p.sayac(), 3);
  const birak = o.srv.tut(); await p.indirBasla(); await p.yanit('/liste?d=C');
  assert.equal(await p.mesgul(), true, 'test geçersiz: indirme C açılmadan bitti'); birak();
  const s = await p.indirBitir();
  assert.match(s.durum, METIN.tamam(3)); assert.equal(s.zip, 'Mahkeme B 2026_B - evraklar.zip');
  assert.deepEqual(o.srv.istekler.map(i => [i.yol, i.evrakId, i.dosyaId, i.yargiTuru]), [1, 2, 3].map(n => ['/download_document_brd.uyap', `B-ev${n}`, 'DOSB', '1']));
  await p.kapat();
});
test('evrak yerine dönen hata yanıtları ZIP\'e evrak diye girmez', async () => {
  const p = await o.portal('/bos');
  await p.json(['jsonhata', 'rtf', 'yorumlu', 'bosluklu', 'tarihli', 'http500'].map(evrakId => ({ evrakId })));
  const { durum, icerik } = await p.indir();
  assert.match(durum, METIN.tamam(2, 4)); assert.deepEqual(icerik.map(d => d.ad), ['002 - evrak.bin', '005 - evrak.pdf', HATA_DOSYASI]);
  const h = icerik[2].veri.toString(); for (const k of ['jsonhata', 'yorumlu', 'bosluklu', 'http500']) assert.match(h, new RegExp(k));
  await p.kapat();
});
test('hiç evrak inmezse ZIP oluşmaz', async () => {
  const p = await o.portal('/bos'); await p.json([{ evrakId: 'http500' }]);
  const s = await p.indir(); assert.equal(s.zip, null); assert.match(s.durum, /HTTP 500/); await p.kapat();
});
test('ZIP adı doğru dosyadan gelir', async (t) => {
  await t.test('ad ayrı yanıtta', async () => {
    const p = await o.portal('/bos'); await p.json({ dosyaId: 'Z1', dosyaNo: '2026/77', birimAdi: 'Ayri', evrakSayisi: 1 }); await p.json([{ evrakId: 'z01' }]);
    assert.equal((await p.indir()).zip, 'Ayri 2026_77 - evraklar.zip'); await p.kapat();
  });
  await t.test('arama listesi, ardından ikinci dosya', async () => {
    const p = await o.portal('/bos');
    await p.json([{ dosyaId: 'L1', dosyaNo: '2026/1', birimAdi: 'Bir', evrakSayisi: 1 }, { dosyaId: 'L2', dosyaNo: '2026/2', birimAdi: 'Iki' }]);
    await p.json([{ evrakId: 'l01', dosyaId: 'L1', birimAdi: 'Gonderen' }]); assert.equal((await p.indir()).zip, 'Bir 2026_1 - evraklar.zip');
    await p.json([{ evrakId: 'l02', dosyaId: 'L2' }]); assert.equal((await p.indir()).zip, 'Iki 2026_2 - evraklar.zip');
    await p.json({ dosyaNo: '2026/3', birimAdi: 'Zarf', evraklar: [{ evrakId: 'l03', dosyaId: 'L3' }] }); assert.equal((await p.indir()).zip, 'Zarf 2026_3 - evraklar.zip');
    await p.kapat();
  });
});
test('yeniden kullanılan XHR her yanıt için tek ileti gönderir', async () => {
  const p = await o.portal('/bos');
  assert.equal(await p.ev(`(async () => { let n = 0; addEventListener('message', e => { if (${KANCA_ILETISI}) n++ }); const x = new XMLHttpRequest();
    for (let i = 0; i < 3; i++) await new Promise(c => { x.onload = () => setTimeout(c, 20); x.open('GET', '/liste?d=X'); x.send() }); await new Promise(c => setTimeout(c, 150)); return n })()`), 3);
  await p.kapat();
});
test('sayfanın ilk (erken) isteği yakalanır', { todo: 'REVIEW.md K16: kanca geç yükleniyor' }, async () => {
  const p = await o.portal('/erken'); try { await p.uyu(500); assert.equal(await p.sayac(), 3); } finally { await p.kapat(); }
});
test('yakalanmamış hata yok', () => assert.deepEqual(o.istisnalar, []));
