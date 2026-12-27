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
test('liste varken arka plan yanıtı onu yinelemez ve silmez; başka dosyanın listesi açılır', () => {
  const T = kur(); T.yanitEkle(yan(['a01']), ist('A', 1, 1)); T.yanitEkle([{ evrakId: 'x01', dosyaId: 'A' }, { evrakId: 'x02' }], null); assert.deepEqual(idler(T), ['a01']);
  T.yanitEkle([{ evrakId: 'c01', dosyaId: 'C' }], null); assert.deepEqual(idler(T), ['a01']);
  T.yanitEkle(yan(['c01']), ist('C', 1, 2)); assert.deepEqual(idler(T), ['c01']);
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
test('kimlikler her yanıtta değişse de ana dosya bağlı sayılmaz; ZIP adı esas numarasından gelir; bildirim listeyi silmez', () => {
  const T = kur(), sat = (evrakId, dosyaId) => ({ evrakId, dosyaId, tur: 'T' });
  T.yanitEkle({ tumEvraklar: { '2026/1(Hukuk)': [sat('a01', 'baska'), sat('a02', 'baska')], '2026/2(Hukuk)': [sat('b01', 'q')] } }, ist('istek', 1, 1));
  assert.deepEqual([...T.evraklar.values()].map(e => e.bagli), [false, false, true]); assert.equal(T.zipAdi(T.sonDosyaId), '2026/1(Hukuk)');
  T.yanitEkle([{ evrakId: 'n01', dosyaId: 'N' }], null); assert.equal(T.evraklar.size, 3);
});
test('klasör yanıtından sonra tam liste geçer; gövdesi okunamayan liste ve kodlanmış kimlik kaybolmaz', () => {
  const T = kur(); T.yanitEkle(yan(['k01']), ist('A', 1, 1, 'klasor')); T.yanitEkle(yan(['a01', 'a02']), ist('A', 1, 2)); assert.deepEqual(idler(T), ['a01', 'a02']);
  const U = kur(); U.yanitEkle({ tumEvraklar: { g: [{ evrakId: 'x%2B1', dosyaId: 'D' }, { ggEvrakId: 'g01', dosyaId: 'D' }] } }, { dosyaId: null, pageNumber: null, ek: '', t: 5 }); assert.deepEqual(idler(U), ['x+1', 'g01']);
});
test('göstergesiz ağaç: yeni kimlikle yeniden çizilen yinelenmez, başka sayfa eklenir', () => {
  const T = kur(), ag = (...k) => T.agacEkle({ dosyaId: 'A', sayfa: null, yargiTuru: '1', kayitlar: k.map(([evrakId, ad]) => ({ evrakId, ad, tarih: '' })) });
  ag(['a01', 'Bir'], ['a02', 'Iki']); ag(['z01', 'Bir'], ['z02', 'Iki']); assert.deepEqual(idler(T), ['z01', 'z02']); ag(['y01', 'Uc'], ['y02', 'Dort']); assert.equal(T.evraklar.size, 4);
});
const agac = (T, dosyaId, sayfa, toplam, k, ek = {}) => T.agacEkle({ dosyaId, sayfa, toplam, yargiTuru: '1', kayitlar: k.map(e => ({ evrakId: e, ad: 'Ad ' + e, tarih: '' })), ...ek });
test('sayfalı ağaç: gösterge ağaçtan önce de sonra da değişse her sayfa bulunur', () => {
  const T = kur(), P = { 1: ['a01', 'a02'], 2: ['b01', 'b02'], 3: ['c01'] }; agac(T, 'A', 1, 3, P[1]);
  agac(T, 'A', 2, 3, P[1]); agac(T, 'A', 2, 3, P[1]); assert.deepEqual([...T.eksikSayfalar], [2, 3]); agac(T, 'A', 2, 3, P[2]);
  agac(T, 'A', 2, 3, P[3]); agac(T, 'A', 3, 3, P[3]); agac(T, 'A', 1, 3, P[3]); agac(T, 'A', 1, 3, P[1]);
  assert.deepEqual(idler(T), ['a01', 'a02', 'b01', 'b02', 'c01']); assert.equal(T.eksikSayfalar.length, 0);
});
test('kaybolup geri gelen ağaç yeniden listelenir', () => {
  const T = kur(); agac(T, 'A', null, null, ['a01']); T.agacYok(); T.yanitEkle([{ evrakId: 'b01', dosyaId: 'B' }], null); assert.deepEqual(idler(T), ['b01']); agac(T, 'A', null, null, ['a01']); assert.deepEqual(idler(T), ['a01']);
  T.agacYok(); T.yanitEkle(yan(['c01']), ist('C', 1, 9)); agac(T, 'A', null, null, ['a01']); assert.deepEqual(idler(T), ['a01']);
});
test('sonradan dolan "Tüm Evraklar", "Son 20" kopyasının yerine geçer', () => {
  const T = kur(); agac(T, 'A', null, null, ['s01'], { gecici: true }); agac(T, 'A', null, null, ['t01', 't02']); assert.deepEqual(idler(T), ['t01', 't02']);
});
test('numarasız ilk istek ve kayan sayfa sınırı eksik sayfa uyarısını gizlemez', () => {
  const T = kur(); T.yanitEkle(yan(['a01'], 3), ist('A', null, 1)); T.yanitEkle(yan(['b01'], 3), ist('A', 2, 2)); T.yanitEkle(yan(['a01'], 3), ist('A', 1, 3)); assert.deepEqual(idler(T), ['a01', 'b01']); assert.deepEqual([...T.eksikSayfalar], [3]);
  T.yanitEkle(yan(['x01', 'x02'], 3), ist('A', 1, 4)); assert.deepEqual([...T.eksikSayfalar], [2, 3]);
});
test('başka yanıttaki dosya adı, kimliği bilinen dosyaya verilmez', () => {
  const T = kur(); T.yanitEkle([{ evrakId: 'a01', dosyaId: 'AAA' }], null); T.yanitEkle({ evrakSayisi: 1, dosyaNo: '2026/99', birimAdi: 'X' }, null); assert.equal(T.zipAdi('AAA'), 'UYAP Dosya AAA');
});
test('sayfalı ağaç: büyüyen sayfa eski haline dönmez, çözülemeyen sayfa eksik sayılır', () => {
  const T = kur(); agac(T, 'A', 1, 2, ['a01']); agac(T, 'A', 1, 2, ['a01', 'ek1']); agac(T, 'A', 2, 2, ['a01', 'ek1']); agac(T, 'A', 2, 2, ['b01']); assert.deepEqual(idler(T), ['a01', 'ek1', 'b01']);
  const U = kur(), ayni = (s, k) => U.agacEkle({ dosyaId: 'A', sayfa: s, toplam: 2, yargiTuru: '1', kayitlar: k.map(evrakId => ({ evrakId, ad: 'Tebligat', tarih: '' })) });
  ayni(1, ['a01']); ayni(1, ['b01']); for (let i = 0; i < 9; i++) ayni(2, ['b01']); assert.deepEqual(idler(U), ['b01']); assert.deepEqual([...U.eksikSayfalar], [1]);
});
