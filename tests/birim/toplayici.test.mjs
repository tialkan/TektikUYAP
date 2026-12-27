import test from 'node:test'; import assert from 'node:assert/strict';
import { baglam } from '../yardimci/ortak.mjs';
const kur = () => baglam(['src/toplayici.js']).al('tektikToplayici()');
const idler = (T) => [...T.evraklar.keys()], ist = (dosyaId, pageNumber, t, ek = '') => ({ dosyaId, pageNumber, t, ek });
const yan = (idl, toplam = 1, ek = {}) => ({ pageTotal: toplam, tumEvraklar: { g: idl.map(evrakId => ({ evrakId, tur: 'T' })) }, ...ek });

test('geç gelen eski dosya yanıtı ve klasör isteği listeyi bozmaz', () => {
  const T = kur(); T.yanitEkle(yan(['a01']), ist('A', 1, 10)); T.yanitEkle(yan(['b01', 'b02']), ist('B', 1, 20));
  T.yanitEkle(yan(['a02']), ist('A', 1, 15)); T.yanitEkle(yan(['b01']), ist('B', 1, 30, 'klasor')); assert.deepEqual(idler(T), ['b01', 'b02']);
});
test('sayfa numarası bilinmeyen yanıtlar birbirini silmez; sayfa sayısı değişirse eskiler düşer', () => {
  const T = kur(); T.yanitEkle(yan(['a01'], 2), ist('A', null, 1)); T.yanitEkle(yan(['a02'], 2), ist('A', null, 2)); assert.deepEqual(idler(T).sort(), ['a01', 'a02']); assert.equal(T.eksikSayfalar.length, 0);
  const U = kur(); U.yanitEkle(yan(['a01'], 3), ist('A', 1, 1)); U.yanitEkle(yan(['a02'], 3), ist('A', 3, 2)); assert.deepEqual([...U.eksikSayfalar], [2]);
  U.yanitEkle(yan(['a09'], 2), ist('A', 1, 3)); assert.deepEqual(idler(U), ['a09']);
});
test('liste varken arka plan yanıtı aynı dosyayı yinelemez, başka dosyayı açar', () => {
  const T = kur(); T.yanitEkle(yan(['a01']), ist('A', 1, 1)); T.yanitEkle([{ evrakId: 'x01', dosyaId: 'A' }, { evrakId: 'x02' }], null); assert.deepEqual(idler(T), ['a01']);
  T.yanitEkle([{ evrakId: 'c01', dosyaId: 'C' }], null); assert.deepEqual(idler(T), ['c01']);
});
test('ekrandaki ağaç arka plan yanıtından üstündür; ağaç gidince başka dosya açılabilir', () => {
  const T = kur(), ag = { dosyaId: 'A', baslik: '2026/1 - X', sayfa: null, toplam: null, yargiTuru: '1', kayitlar: [{ evrakId: 'a01', ad: 'a' }] };
  T.agacEkle(ag); T.yanitEkle([{ evrakId: 'c01', dosyaId: 'C' }], null); assert.deepEqual(idler(T), ['a01']);
  T.agacEkle({ ...ag, kayitlar: [] }); assert.deepEqual(idler(T), ['a01']);
  T.agacYok(); T.yanitEkle([{ evrakId: 'c01', dosyaId: 'C' }], null); assert.deepEqual(idler(T), ['c01']);
});
test('ad ve tarih: tür açıklamadan önce, sayı kodu ad olmaz, dönem tarihi biçimlenir, nesne yok sayılır', () => {
  const T = kur(); T.yanitEkle([{ evrakId: 'a01', tur: 'Karar', aciklama: 'Ali', tarih: 1767225600000 }, { evrakId: 'a02', tur: 5, aciklama: { a: 1 }, tarih: {} }, { evrakId: 'x'.repeat(600) }], null);
  assert.deepEqual([...T.evraklar.values()].map(e => [e.ad, e.tarih]), [['Karar', '01/01/2026'], ['evrak', '']]);
});
