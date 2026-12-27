import test from 'node:test'; import assert from 'node:assert/strict';
import { baglam } from '../yardimci/ortak.mjs'; import { AYAR, DEPO, GENEL, METIN } from '../yardimci/arayuz.mjs';
const duz = (x) => JSON.parse(JSON.stringify(x)); // vm nesnelerinin prototipi farklıdır
const { al } = baglam(['src/defaults.js']);
const V = al(GENEL.varsayilan), eski = al(GENEL.eski), sablon = al(GENEL.sablon), portal = al(GENEL.portal);

test('portal alan adından bulunur', () => {
  for (const p of AYAR.portallar) assert.equal(portal(`${p}.uyap.gov.tr`), p);
  assert.equal(portal('VATANDAS.uyap.gov.tr'), 'vatandas');
});
test('varsayılan şablonlar göreli ve gerekli yer tutucuları içerir', () => {
  assert.deepEqual(Object.keys(V.templates).sort(), [...AYAR.portallar].sort());
  for (const s of Object.values(V.templates)) { assert.match(s, /^\/[^/]/); for (const y of ['{evrakId}', '{dosyaId}', '{yargiTuru}']) assert.ok(s.includes(y), y); }
});
test('kayıtlı şablon: özel olan kalır; eski varsayılan, boş ve bozuk kayıt günceliyle değişir', () => {
  assert.equal(sablon({ avukat: '/ozel?{evrakId}' }, 'avukat'), '/ozel?{evrakId}');
  for (const k of [undefined, null, {}, { avukat: '' }, { avukat: 5 }, ...eski.map(e => ({ avukat: e }))]) assert.equal(sablon(k, 'avukat'), V.templates.avukat);
  for (const p of AYAR.portallar) assert.ok(!eski.includes(V.templates[p]), 'güncel varsayılan eski listesinde');
});

// options.js, küçük bir sahte document/chrome.storage ile
const alan = (d) => ({ get: async (k) => duz(typeof k === 'string' ? { [k]: d[k] } : Object.fromEntries(k.filter(x => x in d).map(x => [x, d[x]]))), set: async (v) => { Object.assign(d, duz(v)); }, remove: async (k) => { for (const x of [].concat(k)) delete d[x]; } });
async function sayfa(kayitli = {}, eski = {}) {
  const ogeler = {}, depo = structuredClone(kayitli);
  const oge = (id) => ogeler[id] ??= { d: '', get value() { return this.d; }, set value(v) { this.d = String(v); }, textContent: '', setAttribute() {}, focus() {}, disabled: id === AYAR.kaydet || id === AYAR.sifirla };
  baglam(['src/defaults.js', 'src/ayar.js', 'src/options.js'], {
    document: { getElementById: oge, querySelector: () => ({ textContent: 'Etiket' }) },
    chrome: { storage: { sync: alan(eski), [DEPO.alan]: alan(depo) } },
  });
  while (oge(AYAR.kaydet).disabled) await new Promise(c => setImmediate(c)); // ilk yükleme
  return { oge, depo, eski, bas: async (id) => { await oge(id).onclick(); return oge(AYAR.durum).textContent; } };
}
test('bekleme süresi: boş → varsayılan, tabanın altı → 3000, üstü → kendisi', async () => {
  const s = await sayfa();
  for (const [g, b] of [['', V.delayMs], ['-5', 3000], ['400', 3000], ['5000', 5000]]) { s.oge(AYAR.bekleme).value = g; assert.match(await s.bas(AYAR.kaydet), METIN.kaydedildi); assert.equal(s.depo[DEPO.bekleme], b); }
});
test('eşitlenmiş eski ayar bir kez taşınır; sıfırlama geri getirmez', async () => {
  const s = await sayfa({}, { [DEPO.sablonlar]: { avukat: '/ozel?{evrakId}' }, [DEPO.bekleme]: 400 });
  assert.equal(s.oge('avukat').value, '/ozel?{evrakId}'); assert.equal(s.oge(AYAR.bekleme).value, '3000'); assert.ok(DEPO.sablonlar in s.eski, 'eşitlenen kopya kendiliğinden silinmemeli');
  assert.match(await s.bas(AYAR.sifirla), METIN.varsayilan); assert.equal(s.oge('avukat').value, V.templates.avukat); assert.deepEqual(s.eski, {});
});
test('1.0.0 kaydı güncel varsayılanla gösterilir ve kaydedilince saklanmaz', async () => {
  const s = await sayfa({ [DEPO.sablonlar]: { vatandas: eski[0] } });
  assert.equal(s.oge('vatandas').value, V.templates.vatandas); assert.match(await s.bas(AYAR.kaydet), METIN.kaydedildi); assert.deepEqual(s.depo[DEPO.sablonlar], {});
});
test('geçersiz şablon kaydedilmez', async () => {
  const s = await sayfa();
  for (const v of ['/d.uyap?evrakId=E9', 'https://[bozuk/{evrakId}', 'https://ornek.invalid/{evrakId}', '//ornek.invalid/{evrakId}']) { s.oge('avukat').value = v; assert.match(await s.bas(AYAR.kaydet), METIN.kaydedilmedi); }
  assert.ok(!(DEPO.sablonlar in s.depo));
});
