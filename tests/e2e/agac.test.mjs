import test from 'node:test'; import assert from 'node:assert/strict';
import { ortamKur } from '../yardimci/chrome.mjs'; import { HATA_DOSYASI, METIN, SEC } from '../yardimci/arayuz.mjs';
const o = await ortamKur('agac');

test('evrak ağacı: sayaç, ZIP adı, içerik ve istekler', async () => {
  const p = await o.portal('/agac'); await p.sayacBekle(3);
  const { durum, zip, icerik } = await p.indir();
  assert.match(durum, METIN.tamam(2, 1));
  assert.equal(zip, '2026_11 - Test 11. Mahkemesi - Dosya - evraklar - EKSİK 1 evrak.zip');
  assert.deepEqual(icerik.map(d => d.ad), ['001 - Evrak ev101 - 01_02_2026.pdf', '002 - Evrak ev102 - 01_02_2026.pdf', HATA_DOSYASI]);
  assert.equal(icerik[0].veri.toString(), '%PDF-1.4 test');
  assert.match(icerik[2].veri.toString(), /003 - Evrak ev103 - 01_02_2026: boş yanıt döndü/);
  assert.deepEqual(o.srv.istekler.map(i => [i.yol, i.evrakId, i.dosyaId, i.yargiTuru]), ['ev101', 'ev102', 'ev103'].map(e => ['/download_document_brd.uyap', e, 'DOSYA1', '1']));
  await p.kapat();
});
test('Danıştay ve Yargıtay evrakı kendi servisinden istenir', async () => {
  for (const [yol, servis] of [['/danistay', 'danistay'], ['/yargitay', 'yargitay']]) {
    o.srv.istekler.length = 0;
    const p = await o.portal(yol); await p.indir(); await p.kapat();
    assert.deepEqual(o.srv.istekler.map(i => i.yol), [`/download_document_${servis}_brd.uyap`]);
  }
});
test('"Son 20 Evrak" kopyası atlanır, adı benzeyen gerçek evrak kalır', async () => {
  const p = await o.portal('/kopya'); await p.panelAc(); assert.deepEqual(await p.kutular(), ['asil1']); await p.kapat();
});
test('boştaki sayfada sayaç kendini tetiklemez', async () => {
  const p = await o.portal('/agac');
  assert.equal(await p.ev(`new Promise(c => { let n = 0; new MutationObserver(m => n += m.length).observe(${p.oge(SEC.sayac)}, { childList: true, characterData: true, subtree: true }); setTimeout(() => c(n), 3500) })`), 0);
  await p.kapat();
});
test('işaret kaldırma: sayı ve üç durumlu "Tümünü seç"', async () => {
  const p = await o.portal('/agac'); await p.panelAc(); await p.sayacBekle(3); const yazi = () => p.metin(SEC.indir);
  assert.match(await yazi(), /^3 evrakı/); await p.tikla(SEC.kutu); assert.match(await yazi(), /^2 evrakı/);
  assert.equal(await p.ev(`${p.oge(SEC.hepsi)}.indeterminate`), true); await p.uyu(1700); assert.deepEqual(await p.kutular(':checked'), ['ev102', 'ev103']);
  await p.tikla(SEC.hepsi); assert.equal((await p.kutular(':checked')).length, 3); await p.tikla(SEC.hepsi); assert.deepEqual(await p.kutular(':checked'), []);
  assert.equal(await p.ev(`${p.oge(SEC.indir)}.getAttribute('aria-disabled')`), 'true'); await p.kapat();
});
test('sayfalı ağaç: ikinci sayfa ilkini silmez, eksik sayfa ZIP adında yazar', async () => {
  const p = await o.portal('/agacsayfa'); await p.sayacBekle(1); assert.match((await p.indir()).zip, /LİSTE EKSİK\.zip$/);
  // Önce ağaç, sonra gösterge değişir (en kötü sıra)
  await p.ev(`document.querySelector('#ag').innerHTML = '<li data-sid="Iki 01/02/2026"><span class=file evrak_id="s2a">x</span></li>'`); await p.uyu(1700);
  await p.ev(`document.querySelector('#dynamic_doc_page .active').textContent = '2'`); await p.sayacBekle(2);
  const s = await p.indir(); assert.deepEqual(s.icerik.map(d => d.ad), ['001 - Bir - 01_02_2026.pdf', '002 - Iki - 01_02_2026.pdf']); assert.doesNotMatch(s.zip, /EKSİK/); await p.kapat();
});
test('sonradan değişen ve sonra gizlenen başlık ZIP adında kalır', async () => {
  const p = await o.portal('/agac'), beklenen = '2026_99 - Yeni - Dosya - evraklar - EKSİK 1 evrak.zip';
  await p.ev(`document.querySelector('h4').textContent = '2026/99 - Yeni - Dosya'`); await p.uyu(900); // gözlemci en geç 700 ms'de tarar
  assert.equal((await p.indir()).zip, beklenen);
  await p.ev(`document.querySelector('h4').style.display = 'none'`); await p.uyu(1700); // stil değişimini yalnız 1,5 sn'lik tarama görür
  assert.equal((await p.indir()).zip, beklenen); await p.kapat();
});
test('ZIP adı arkadaki dosyanın değil, açık penceredeki dosyanın başlığıdır', async () => {
  const p = await o.portal('/ikidosya'); await p.sayacBekle(1); assert.match((await p.indir()).zip, /^2026_17/); await p.kapat();
});
test('yakalanmamış hata yok', () => assert.deepEqual(o.istisnalar, []));
