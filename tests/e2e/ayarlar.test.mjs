import test from 'node:test'; import assert from 'node:assert/strict';
import { ortamKur } from '../yardimci/chrome.mjs'; import { AYAR, DEPO, METIN, SEC } from '../yardimci/arayuz.mjs';
const o = await ortamKur('ayarlar');

const oku = async () => { const { onay, tasindi, ...v } = await o.depoOku(); return v; };
test('ayarlar sayfası gerçek chrome.storage ile kaydeder ve sıfırlar', async () => {
  const p = await o.ayarlar(), ilk = await p.deger('avukat');
  assert.match(await p.kaydet(), METIN.kaydedildi); assert.deepEqual(await oku(), { [DEPO.sablonlar]: {}, [DEPO.bekleme]: 0 });
  assert.match(await p.kaydet({ avukat: 'https://avukat.uyap.gov.tr/x?e={evrakId}' }), METIN.kaydedildi); assert.deepEqual((await oku())[DEPO.sablonlar], { avukat: '/x?e={evrakId}' });
  for (const v of ['/d.uyap?evrakId=E9', 'https://ornek.invalid/{evrakId}', '//ornek.invalid/{evrakId}', '/\\\\ornek.invalid/{evrakId}']) { assert.match(await p.kaydet({ avukat: v }), METIN.kaydedilmedi, v); assert.deepEqual((await oku())[DEPO.sablonlar], { avukat: '/x?e={evrakId}' }); }
  assert.match(await p.sifirla(), METIN.varsayilan); assert.equal(await p.deger('avukat'), ilk); assert.deepEqual(await oku(), {});
  await p.kapat();
});
test('her portal kendi şablonunu kullanır', async () => {
  await o.depoYaz({ [DEPO.sablonlar]: Object.fromEntries(AYAR.portallar.map(a => [a, `/download_${a}?evrakId={evrakId}`])) });
  o.srv.istekler.length = 0;
  for (const ad of AYAR.portallar) { const p = await o.portal('/danistay', ad); await p.indir(); await p.kapat(); }
  assert.deepEqual(o.srv.istekler.map(i => [i.portal, i.yol, i.evrakId]), AYAR.portallar.map(a => [a, '/download_' + a, 'ev201']));
});
test('{evrakId} içermeyen kayıtlı şablonla istek yapılmaz', async () => {
  await o.depoYaz({ [DEPO.sablonlar]: { vatandas: '/download?evrakId=E9' } }); o.srv.istekler.length = 0;
  const p = await o.portal('/agac'), s = await p.indir(); await p.kapat();
  assert.match(s.durum, METIN.sablonYok); assert.equal(s.zip, null); assert.deepEqual(o.srv.istekler, []);
});
test('indirme sürerken evrak ağacı kaybolursa iş tamamlanır', async () => {
  await o.depoSil(); await o.onayla(true); const birak = o.srv.tut();
  const p = await o.portal('/agac'); await p.sayacBekle(3); await p.indirBasla(); await p.halBekle('iniyor');
  await p.ev(`document.querySelector('ul').remove()`); birak();
  const s = await p.indirBitir(); assert.match(s.durum, METIN.tamam(2, 1)); assert.equal(s.icerik.length, 3); await p.kapat();
});
test('öznitelikten kimlik: sahte kimlik üretilmez, kodlanmış kimlik çözülür', async () => {
  const p = await o.portal('/oznitelik'); await p.panelAc(); assert.deepEqual(await p.kutular(), ['abc+def=', '777', '888']); await p.kapat();
});
test('yakalanmamış hata yok', () => assert.deepEqual(o.istisnalar, []));
