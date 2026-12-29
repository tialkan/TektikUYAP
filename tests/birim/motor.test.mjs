import test from 'node:test'; import assert from 'node:assert/strict';
import { baglam } from '../yardimci/ortak.mjs';
const kaynaklar = ['src/defaults.js', 'src/motor.js', 'src/yanit.js'];
const yanit = (govde, kod = 200, bas = {}) => () => new Response(govde, { status: kod, headers: bas });
// Sanal saat: bekleme süreleri gerçekten geçmez, toplamları ölçülür
async function kos(yanitlar, ek = {}) {
  let saat = 0; const istek = [], c = new AbortController();
  const { al } = baglam(kaynaklar, { AbortController, Response, Date: { now: () => saat, parse: Date.parse }, setTimeout: (f, ms) => (ms >= 60_000 ? 0 : setImmediate(() => { saat += ms; f(); })), clearTimeout: () => {} });
  const M = al('TektikMotor');
  const s = await M.calistir({ isler: yanitlar.map((y, i) => ({ url: i, ...(y.grup ? { grup: y.grup } : {}) })), denetle: (r, b) => { const t = M.siniflandir(new TextDecoder().decode(b)); return t && { tur: t, ileti: t }; },
    sakla: (is) => is.url, ilerleme() {}, signal: c.signal, getir: async (u) => { istek.push([u, saat]); const y = yanitlar[u]; return (y.f || y)(istek.filter(x => x[0] === u).length); }, ...ek });
  return { s, istek, al };
}
test('istekler arasında en az 3 saniye beklenir, ilk istekte de', async () => {
  const { istek, al } = await kos([yanit('%PDF-'), yanit('%PDF-'), yanit('%PDF-')]); assert.equal(al('TEKTIK_ENAZ_MS'), 3000); assert.deepEqual(istek.map(i => i[1]), [3000, 6000, 9000]);
});
test('geçici hata bir kez yinelenir; art arda üç hata durdurur', async () => {
  const bir = await kos([(n) => new Response('x', { status: n === 1 ? 503 : 200 }), yanit('%PDF-')]); assert.equal(bir.s.inen.length, 2); assert.equal(bir.istek.length, 3);
  const uc = await kos(Array(9).fill(yanit('x', 500))); assert.equal(uc.s.durdu, 'ardisik'); assert.equal(uc.istek.length, 3); assert.equal(uc.s.denenmeyen.length, 6);
});
test('429 ve engel metni hemen durdurur', async () => {
  for (const y of [yanit('', 429), yanit('Erişiminiz geçici olarak durdurulmuştur')]) { const { s, istek } = await kos([y, yanit('%PDF-')]); assert.equal(s.durdu, 'engel'); assert.equal(istek.length, 1); }
});
test('yetki olmayan bağlı dosya ana dosyayı durdurmaz', async () => {
  const ret = { f: yanit('Evraka yetkiniz yok'), grup: 'B' }, { s, istek } = await kos([ret, ret, ret, ret, yanit('%PDF-')]); assert.deepEqual([s.inen.length, s.hatali.length, s.durdu, istek.length], [1, 4, null, 3]);
  const y403 = { f: yanit('', 403), grup: 'B' }, r = await kos([y403, y403, y403, yanit('%PDF-')]); assert.deepEqual([r.s.inen.length, r.s.durdu, r.istek.length], [1, null, 3]);
  const u = await kos([{ f: yanit('%PDF-'), grup: 'B' }, y403, y403, y403]); assert.deepEqual([u.s.durdu, u.istek.length], ['oturum', 2]);
});
test('dosya adı: yön çeviren karakter, sonda nokta ve çalışabilir uzantı', () => {
  const { al } = baglam(kaynaklar), Y = al('TektikYanit'), u = (cd, g = 'x') => Y.uzanti(new Response('', { headers: { 'content-disposition': cd } }), new TextEncoder().encode(g));
  assert.equal(Y.temiz('a\u202Efdp.b:c. '), 'afdp.b_c'); assert.equal(u('attachment; filename="k.LNK"'), 'lnk.bin'); assert.equal(u('attachment; filename="k.udf"'), 'udf'); assert.equal(u('attachment; filename="k.pdf"', '<html>x'), 'html.txt'); assert.equal(u('', '{\\rtf1'), 'rtf');
});
