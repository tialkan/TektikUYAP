// Sahte UYAP: yalnız 127.0.0.1'de dinler. Tüm veriler kurgusaldır (esas sıra numarası < 100; bkz. scripts/kisisel-veri.mjs).
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import https from 'node:https'; import path from 'node:path';

const BAS = '<!doctype html><meta charset=utf-8>';
const betik = (dosya, yt) => `<script>function x(){ downloadDoc($(this).attr('evrak_id'), '"${dosya}"', '${yt}') }</script>`;
const agac = (dosya, no, idler, yt = '1') => `${BAS}<h4>2026/${no} - Test ${no}. Mahkemesi - Dosya</h4>
<ul><li><span class=folder>Tüm Evraklar</span><ul>${idler.map(i => `<li data-sid="Evrak ${i} 01/02/2026"><span class=file evrak_id="${i}">Evrak ${i}</span></li>`).join('')}</ul></li></ul>${betik(dosya, yt)}`;
const SAYFA = {
  '/bos': `${BAS}<p>bos</p>`,
  '/agac': agac('DOSYA1', 11, ['ev101', 'ev102', 'ev103']),
  '/danistay': agac('DOSYA2', 12, ['ev201'], '2'),
  '/yargitay': agac('DOSYA3', 13, ['ev301'], '3'),
  '/kopya': `${BAS}<h4>2026/14 - Test - D</h4><ul><li><span class=folder>Dosyaya Eklenen Son 20 Evrak</span><ul><li><span class=file evrak_id="kopya1">K</span></li></ul></li>
    <li><span class=folder>Tüm Evraklar</span><ul><li><span class=file evrak_id="asil1">Son 2 evrakın sunulması</span></li></ul></li></ul>${betik('DS', '1')}`,
  '/agacsayfa': `${BAS}<h4>2026/15 - Test - D</h4><ul id=dynamic_doc_page><li>1</li><li class=active>1</li></ul><div id=browser><ul><li><span class=folder>Tüm Evraklar</span><ul id=ag><li data-sid="Bir 01/02/2026"><span class=file evrak_id="s1a">x</span></li></ul></li></ul></div><script>var pageTotal = 2; var dosyaId='"AGS"'</script>`,
  '/ikidosya': agac('IKI', 17, ['m01']).replace('<h4>', '<h4>2026/16 - Arka Mahkeme - Dosya</h4><div id=dosya_goruntule_modal><h4>') + '</div>',
  '/modal': `${BAS}<input id=dis><script>const m=document.querySelector('#dis'); for (const t of ['focus','focusin']) document.addEventListener(t, e => { if (e.target !== m && e.target !== document) m.focus(); }, true)</script>`,
  '/erken': `${BAS}<head><script>var x=new XMLHttpRequest();x.open('GET','/liste?d=E');x.send();</script></head><p>erken</p>`,
  '/oznitelik': `${BAS}<input type=hidden id="evrakId" class="gizli"><input type=hidden id="evrakId2" name="evrakId" value="55">
    <a href="/indir?evrakId=abc%2Bdef%3D&dosyaId=D9">Dilekce</a><a href="#" onclick="indir({evrakId: '777', dosyaId: 'D9'})">Karar</a><div data-evrak-id="888">Zapt</div>`,
};
// evrakId -> yanıt; burada olmayan her kimlik geçerli bir PDF alır
const EVRAK = {
  ev102: { cd: 'attachment; filename="100% rapor.pdf"' }, ev103: { govde: '' },
  tarihli: { cd: 'attachment; filename="Rapor 21.11.2026"' }, rtf: { govde: '{\\rtf1 merhaba}' },
  jsonhata: { govde: '{"error":"Yetkiniz yok"}' }, yorumlu: { govde: '<!-- x -->\n<html>giris</html>' },
  bosluklu: { govde: ' '.repeat(240) + '<!DOCTYPE html><html></html>' }, http500: { kod: 500, govde: 'x' },
  engel: { kod: 503, govde: '<html>insan kullanımına uygun olmayan istek; erişiminiz geçici olarak durdurulmuştur' },
  makbuz: { cd: 'attachment; filename="makbuz.html"', govde: '<html><body>Tahsilat Makbuzu 100 TL</body></html>' }, giris: { govde: '<html><input type=password></html>' },
  disari: { yonlen: 'https://giris.uyap.gov.tr/ham?j=1' }, zararli: { cd: 'attachment; filename="karar.EXE"' },
};

export async function sunucuBaslat(dizin) {
  // Sertifika her çalışmada üretilir; depoda anahtar bulunmaz
  const anahtar = path.join(dizin, 'key.pem'), sertifika = path.join(dizin, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=tektik-test', '-keyout', anahtar, '-out', sertifika], { stdio: 'pipe' });
  const s = { istekler: [], saat: [], kapi: null, surum: 0, sayfaSayisi: 1 };
  /** Evrak yanıtlarını bekletir; dönen işlev çağrılınca hepsi bırakılır. Süreye bağlı olmayan "indirme sürerken" testleri için. */
  s.tut = () => { let birak; s.kapi = new Promise(c => { birak = c; }); return () => { s.kapi = null; birak(); }; };
  const srv = https.createServer({ key: fs.readFileSync(anahtar), cert: fs.readFileSync(sertifika) }, async (q, r) => {
    const u = new URL(q.url, 'https://' + q.headers.host), tip = (t) => r.setHeader('content-type', t);
    if (SAYFA[u.pathname]) { tip('text/html; charset=utf-8'); return r.end(SAYFA[u.pathname]); }
    if (u.pathname === '/liste') {
      const d = u.searchParams.get('d'); tip('application/json');
      return r.end(JSON.stringify({ dosyaId: 'DOS' + d, dosyaNo: '2026/' + d, birimAdi: 'Mahkeme ' + d, evraklar: [1, 2, 3].map(i => ({ evrakId: `${d}-ev${i}`, evrakTuru: 'Tur' + i, ...(d === 'Dan' ? { yargiTuru: '2' } : {}) })) }));
    }
    // Avukat listesi: her yanıtta kimlikler yeniden üretilir (gerçekte yeniden şifrelenir)
    if (u.pathname === '/list_dosya_evraklar.ajx') {
      let g = ''; for await (const p of q) g += p;
      const { dosyaId, pageNumber } = JSON.parse(g), n = ++s.surum, satir = (ad, ek = {}) => ({ evrakId: `${ad}_${n}`, dosyaId, tur: 'Tur ' + ad, onaylandigiTarih: '01/02/2026', aciklama: 'Taraf adi', birimEvrakNo: '7', ...ek });
      tip('application/json'); const ad = dosyaId + 's' + pageNumber;
      return r.end(JSON.stringify({ pageTotal: s.sayfaSayisi, son20Evrak: [satir(ad + 'a')], tumEvraklar: { '2026/1(Hukuk)': [satir(ad + 'a', { ekEvrakListesi: [{ evrakId: `${ad}ek_${n}`, ekTuru: 'Makbuz', sira: 1 }] }), satir(ad + 'b')], ...(pageNumber === 1 ? { '2026/2(Bagli)': [satir(ad + 'c', { dosyaId: 'BAGLI' })] } : {}) } }));
    }
    if (u.pathname === '/ham') { tip('application/json'); return r.end(u.searchParams.get('j')); }
    if (u.pathname.startsWith('/download')) {
      s.istekler.push({ portal: u.hostname.split('.')[0], yol: u.pathname, ...Object.fromEntries(u.searchParams) });
      await s.kapi;
      const e = EVRAK[u.searchParams.get('evrakId')] || {};
      s.saat.push(Date.now());
      if (e.yonlen) { r.writeHead(302, { location: e.yonlen }); return r.end(); }
      if (e.cd) r.setHeader('content-disposition', e.cd);
      r.statusCode = e.kod || 200;
      return r.end(e.govde ?? '%PDF-1.4 test');
    }
    r.statusCode = 404; r.end();
  });
  await new Promise((c, h) => srv.once('error', h).listen(0, '127.0.0.1', c));
  s.port = srv.address().port;
  s.kapat = () => new Promise(c => { srv.close(c); srv.closeAllConnections(); });
  return s;
}
