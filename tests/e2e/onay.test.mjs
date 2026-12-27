import test from 'node:test'; import assert from 'node:assert/strict';
import { ortamKur } from '../yardimci/chrome.mjs'; import { KANCA_ILETISI, KOK, METIN, SEC } from '../yardimci/arayuz.mjs';
const o = await ortamKur('onay', { onay: false });

test('onaydan önce hiçbir yanıt iletilmez, sayfa taranmaz; sayfanın betiği onaylayamaz', async () => {
  const p = await o.portal('/agac'); assert.equal(await p.metin(SEC.sayac), 'TektikUYAP');
  const n = await p.ev(`(async () => { let n = 0; addEventListener('message', e => { if (${KANCA_ILETISI}) n++ }); await (await fetch('/liste?d=A')).json(); await new Promise(c => setTimeout(c, 1800)); return n })()`);
  assert.equal(n, 0); await p.panelAc(); assert.equal(await p.hal(), 'onay'); assert.deepEqual(await p.kutular(), []);
  await p.ev(`${p.oge(SEC.kabul)}.click()`); await p.uyu(300); assert.equal(await p.hal(), 'onay', 'sahte tıklama onay sayıldı');
  await p.tikla(SEC.kabul); await p.halBekle('liste'); await p.sayacBekle(3); assert.equal((await o.depoOku()).onay.surum, 1);
  const s = await p.indir(); assert.match(s.durum, METIN.tamam(2, 1)); await p.kapat();
});
test('onay geri alınınca liste boşalır, süren indirme durur ve ZIP oluşmaz', async () => {
  await o.onayla(true); const p = await o.portal('/agac'); await p.sayacBekle(3);
  const birak = o.srv.tut(); await p.indirBasla(); await p.halBekle('iniyor');
  const a = await o.ayarlar(); await a.tikla(`document.getElementById('onayGeri')`); await a.kapat(); o.onayli = false;
  await p.halBekle('onay'); birak(); o.srv.istekler.length = 0; await p.uyu(1800);
  assert.equal(await p.hal(), 'onay'); assert.equal(o.srv.istekler.length, 0); assert.equal(await p.metin(SEC.sayac), 'TektikUYAP'); await p.kapat();
});
test('klavye ve odak: Escape kapatır, sayfanın penceresi arama kutusundan odağı çalamaz', async () => {
  await o.onayla(true); const p = await o.portal('/modal'); await p.json(Array.from({ length: 25 }, (_, i) => ({ evrakId: 'm' + String(i).padStart(2, '0'), evrakTuru: 'Tur ' + i }))); await p.panelAc();
  await p.tikla('#tektik-ara'); await p.uyu(100); assert.equal(await p.ev(`${KOK}.activeElement?.id`), 'tektik-ara');
  await p.cdp('Input.insertText', { text: 'tur 24' }); assert.equal((await p.ev(`[...${KOK}.querySelectorAll('#tektik-liste li:not([hidden])')].length`)), 1);
  await p.tus('Escape'); assert.equal(await p.ev(`${p.oge(SEC.panel)}.hidden`), true); assert.equal(await p.ev(`${KOK}.activeElement?.id`), 'tektik-fab'); await p.kapat();
});
test('panel açılınca odak panele girer; odaktaki düğme gizlenirse panelde kalır', async () => {
  await o.onayla(true); const p = await o.portal('/bos'), odak = () => p.ev(`${KOK}.activeElement?.id`); await p.panelAc(); assert.equal(await odak(), 'tektik-panel');
  await p.ev(`${p.oge('#tektik-tara')}.focus()`); await p.json([{ evrakId: 'o01' }]); assert.equal(await odak(), 'tektik-panel'); await p.kapat();
});
test('dar ekranda panel taşmaz', async () => {
  const p = await o.portal('/agac'); await p.cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 480, deviceScaleFactor: 1, mobile: false }); await p.panelAc(); await p.sayacBekle(3);
  const r = await p.ev(`(() => { const r = ${p.oge(SEC.panel)}.getBoundingClientRect(); return [r.left, r.top, r.right, innerWidth] })()`); assert.ok(r[0] >= 0 && r[1] >= 0 && r[2] <= r[3], r.join()); await p.kapat();
});
test('yakalanmamış hata yok', () => assert.deepEqual(o.istisnalar, []));
