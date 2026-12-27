import test from 'node:test'; import assert from 'node:assert/strict';
import { ortamKur } from '../yardimci/chrome.mjs'; import { HATA_DOSYASI, KANCA_ILETISI, METIN, SEC } from '../yardimci/arayuz.mjs';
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
test('evrak yerine dönen yanıtlar başarılı sayılmaz; oturum kapanınca inenler kaydedilir', async () => {
  const p = await o.portal('/bos');
  await p.json(['jsonhata', 'rtf', 'makbuz', 'zararli', 'http500', 'giris', 'sonraki'].map(evrakId => ({ evrakId })));
  const { durum, zip, icerik } = await p.indir();
  assert.match(durum, /oturumunuz kapanmış/); assert.match(durum, /İnen 2 evrak ZIP olarak kaydedildi\. 4 evrak eksik/); assert.match(durum, /1 dosyayı kontrol edin/);
  assert.match(zip, / - EKSİK 4 evrak\.zip$/);
  assert.deepEqual(icerik.map(d => d.ad), ['002 - evrak.rtf', '003 - evrak.html.txt', '004 - evrak.exe.bin', HATA_DOSYASI]);
  const h = icerik[3].veri.toString(); assert.match(h, /Denenmeyen: 1/);
  for (const k of ['jsonhata', 'giris', 'sonraki', 'Yetkiniz yok']) assert.ok(!h.includes(k), 'raporda kimlik ya da sunucu metni: ' + k);
  assert.equal(await p.ev(`${p.oge(SEC.devam)}.hidden`), true, 'oturum kapandıysa eski kimliklerle devam edilmez');
  assert.ok(!o.srv.istekler.some(i => i.evrakId === 'sonraki')); await p.kapat();
});
test('UYAP erişimi sınırlarsa hemen durur ve yeniden başlatılamaz', async () => {
  const p = await o.portal('/bos'); await p.json(['e01', 'engel', 'e03'].map(evrakId => ({ evrakId }))); o.srv.istekler.length = 0;
  const s = await p.indir(); assert.match(s.durum, /erişimi sınırladı/); assert.match(s.durum, /yeniden denemeyin/); assert.equal(s.icerik.length, 2);
  assert.deepEqual(o.srv.istekler.map(i => i.evrakId), ['e01', 'engel']);
  await p.tikla(SEC.don); await p.tikla(SEC.indir); await p.uyu(200); assert.equal(await p.hal(), 'liste'); assert.equal(o.srv.istekler.length, 2); await p.kapat();
});
test('başka adresteki giriş sayfasına yönlendirme en çok iki istekle durur, kimlik dışarı gitmez', async () => {
  const p = await o.portal('/bos'); await p.json(['disari', 'd02'].map(evrakId => ({ evrakId }))); o.srv.istekler.length = 0;
  const s = await p.indir(); assert.match(s.durum, /Bağlantı kesildi/); assert.deepEqual(o.srv.istekler.map(i => i.evrakId), ['disari', 'disari']); await p.kapat();
});
test('Durdur inenleri kaydeder, kalanlar özgün numarayla iner', async () => {
  const p = await o.portal('/bos'); await p.json(['k01', 'k02', 'k03'].map(evrakId => ({ evrakId })));
  let birak = o.srv.tut(); o.srv.istekler.length = 0; await p.indirBasla(); await o.istekBekle(1);
  birak(); birak = o.srv.tut(); await o.istekBekle(2);
  await p.tikla(SEC.durdur); const s = await p.indirBitir(); birak();
  assert.match(s.durum, /İndirme durduruldu\.\nİnen 1 evrak ZIP olarak kaydedildi\. 2 evrak eksik/); assert.deepEqual(s.icerik.map(d => d.ad), ['001 - evrak.pdf', HATA_DOSYASI]);
  p.ilk++; await p.tikla(SEC.devam); await p.bekle(`${p.oge(SEC.durum)}.textContent.startsWith('2 evrak')`); const t = await p.indirBitir();
  assert.deepEqual(t.icerik.map(d => d.ad), ['002 - evrak.pdf', '003 - evrak.pdf']); assert.match(t.zip, /bölüm 2\.zip$/); await p.kapat();
});
test('iki sekme aynı anda indiremez', async () => {
  const [p, q] = [await o.portal('/bos'), await o.portal('/bos')]; await p.json([{ evrakId: 'i01' }]); await q.json([{ evrakId: 'i02' }]);
  const birak = o.srv.tut(); await p.indirBasla(); await p.halBekle('iniyor'); o.srv.istekler.length = 0;
  const s = await q.indir(); assert.match(s.durum, /Başka bir sekmede/); assert.ok(!o.srv.istekler.some(i => i.evrakId === 'i02'));
  birak(); await p.indirBitir(); assert.match((await q.indir()).durum, METIN.tamam(1)); await p.kapat(); await q.kapat();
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
test('sayfanın ilk (erken) isteği yakalanır', async () => {
  const p = await o.portal('/erken'); try { await p.sayacBekle(3); } finally { await p.kapat(); }
});
test('yakalanmamış hata yok', () => assert.deepEqual(o.istisnalar, []));
