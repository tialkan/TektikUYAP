import test from 'node:test'; import assert from 'node:assert/strict';
import { ortamKur } from '../yardimci/chrome.mjs'; import { AYAR, DEPO, METIN, SEC } from '../yardimci/arayuz.mjs';
const o = await ortamKur('ayarlar', { bekleme: null });

test('ayarlar sayfası gerçek chrome.storage ile kaydeder ve sıfırlar', async () => {
  const p = await o.ayarlar(), ilk = await p.deger('avukat');
  assert.match(await p.kaydet(), METIN.kaydedildi); assert.deepEqual(await o.depoOku(), { [DEPO.sablonlar]: {}, [DEPO.bekleme]: 400 });
  assert.match(await p.kaydet({ avukat: '/x?e={evrakId}' }), METIN.kaydedildi); assert.deepEqual((await o.depoOku())[DEPO.sablonlar], { avukat: '/x?e={evrakId}' });
  assert.match(await p.kaydet({ avukat: '/d.uyap?evrakId=E9' }), METIN.kaydedilmedi); assert.deepEqual((await o.depoOku())[DEPO.sablonlar], { avukat: '/x?e={evrakId}' });
  assert.match(await p.sifirla(), METIN.varsayilan); assert.equal(await p.deger('avukat'), ilk); assert.deepEqual(await o.depoOku(), {});
  await p.kapat();
});
test('her portal kendi şablonunu kullanır', async () => {
  await o.depoYaz({ [DEPO.bekleme]: 0, [DEPO.sablonlar]: Object.fromEntries(AYAR.portallar.map(a => [a, `/download_${a}?evrakId={evrakId}`])) });
  o.srv.istekler.length = 0;
  for (const ad of AYAR.portallar) { const p = await o.portal('/danistay', ad); await p.indir(); await p.kapat(); }
  assert.deepEqual(o.srv.istekler.map(i => [i.portal, i.yol, i.evrakId]), AYAR.portallar.map(a => [a, '/download_' + a, 'ev201']));
});
test('{evrakId} içermeyen kayıtlı şablonla istek yapılmaz', async () => {
  await o.depoYaz({ [DEPO.sablonlar]: { vatandas: '/download?evrakId=E9' } }); o.srv.istekler.length = 0;
  const p = await o.portal('/agac'), s = await p.indir(); await p.kapat();
  assert.match(s.durum, METIN.sablonYok); assert.equal(s.zip, null); assert.deepEqual(o.srv.istekler, []);
});
test('indirme sürerken liste temizlenirse iş tamamlanır, düğme açılır', async () => {
  await o.depoSil(); await o.depoYaz({ [DEPO.bekleme]: 0 }); const birak = o.srv.tut();
  const p = await o.portal('/agac'); await p.indirBasla();
  await p.ev(`document.querySelector('ul').remove()`); await p.tikla(SEC.temizle);
  assert.equal(await p.mesgul(), true, 'test geçersiz: indirme temizlemeden önce bitti'); birak();
  const s = await p.indirBitir();
  assert.match(s.durum, METIN.tamam(2, 1)); assert.equal(await p.mesgul(), false); assert.equal(s.icerik.length, 3); await p.kapat();
});
test('öznitelikten kimlik: sahte kimlik üretilmez, kodlanmış kimlik çözülür', async () => {
  const p = await o.portal('/oznitelik'); await p.panelAc(); assert.deepEqual(await p.kutular(), ['abc+def=', '777', '888']); await p.kapat();
});
test('yakalanmamış hata yok', () => assert.deepEqual(o.istisnalar, []));
