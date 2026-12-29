// İndirilen yanıt evrak mı, türü ve dosya adı ne? chrome.* kullanmaz.
const TektikYanit = (() => {
  // Görünmeyen ve yazı yönünü çeviren karakterler, dosya adında uzantıyı gizlemek için kullanılabilir
  const temiz = (s) => [...String(s).replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/[\\/:*?"<>|\u0000-\u001f\u007f-\u009f]+/g, '_').replace(/\s+/g, ' ').trim()]
    .slice(0, 120).join('').replace(/[. ]+$/, '') || 'evrak';
  // Çift tıklanınca çalışabilen türler: sonuna .bin eklenir
  const RISKLI = /^(exe|scr|com|bat|cmd|pif|cpl|ps1|psm1|js|jse|vbs|vbe|wsf|wsh|hta|lnk|url|msi|msp|jar|reg|iso|img|vhd|app|dmg|pkg|command|sh|py|html?|xhtml|mht|svg)$/;
  const sayfaMi = (m) => /^<(!doctype\s+html|html|head|body|script)\b/i.test(m.replace(/^(\s+|\ufeff|<\?xml[^>]*>|<!--[\s\S]*?-->)+/, ''));

  function uzanti(res, bytes) {
    // Çevrimdışı açılan bir sayfa sahte giriş ekranı olabilir; metin olarak kaydedilir
    if (sayfaMi(new TextDecoder().decode(bytes.subarray(0, 4096)))) return 'html.txt';
    const cd = res.headers.get('content-disposition') || '';
    const m = cd.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)/i);
    if (m) {
      let ad = m[1].trim();
      try { ad = decodeURIComponent(ad); } catch (_) {} // "100% rapor.pdf" kodlanmış değildir
      const x = ((ad.match(/\.(\w{2,7})$/) || [])[1] || '').toLowerCase();
      // "Rapor 21.11.2026" ve "download_document_brd.uyap" gerçek uzantı değildir
      if (/[a-z]/.test(x) && x !== 'uyap') return RISKLI.test(x) ? x + '.bin' : x;
    }
    const t = TektikMotor.tur(bytes);
    if (t) return t;
    const ct = res.headers.get('content-type') || '';
    if (/udf|octet/.test(ct)) return 'udf';
    if (/svg/.test(ct)) return 'svg.bin';
    if (/xml/.test(ct)) return 'xml';
    return 'bin';
  }

  // Evraksa null; değilse {tur, ileti, ozet}. tur 'kontrol' ise kaydedilir ama raporda belirtilir.
  // Content-Type'a güvenilmez, içeriğe bakılır. ozet UYAP'ın kendi metnidir: yalnız ekranda gösterilir, dosyaya yazılmaz.
  function denetle(res, bytes) {
    if (!bytes.length) return { tur: 'kalici', ileti: 'boş yanıt döndü' };
    const t = TektikMotor.tur(bytes);
    if (t === 'udf' && !TektikMotor.zipAdlari(bytes)) return { tur: 'kontrol', ileti: 'dosya eksik ya da bozuk olabilir' };
    if (t || bytes.length > 2_000_000) return null;
    let metin;
    try { metin = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (_) { metin = new TextDecoder('windows-1254').decode(bytes); }
    const html = sayfaMi(metin);
    let gorunen = metin;
    if (html) {
      const d = new DOMParser().parseFromString(metin, 'text/html'); // betik çalışmaz, kaynak yüklenmez
      if (d.querySelector('input[type=password]')) return { tur: 'oturum', ileti: 'evrak yerine giriş sayfası döndü' };
      d.querySelectorAll('script,style,noscript,title').forEach(x => x.remove());
      gorunen = d.documentElement.textContent;
    }
    const tur = TektikMotor.siniflandir(gorunen);
    const ozet = gorunen.replace(/\s+/g, ' ').trim().slice(0, 200);
    if (tur) return { tur, ozet, ileti: { engel: 'UYAP erişimi sınırladı', oturum: 'UYAP oturumu kapanmış', kalici: 'UYAP bu evrakı vermedi (evrak bulunamadı ya da yüklenmemiş)', yetki: 'UYAP bu evrakı vermedi (yetkiniz yok)' }[tur] };
    if (html) return ozet ? { tur: 'kontrol', ozet, ileti: 'evrak yerine UYAP sayfası olabilir, metin olarak kaydedildi' } : { tur: 'oturum', ileti: 'evrak yerine boş portal sayfası döndü' };
    if (/^\s*[{[]/.test(metin)) try { JSON.parse(metin); return { tur: 'kalici', ozet, ileti: 'evrak yerine hata iletisi döndü' }; } catch (_) {} // RTF de { ile başlar
    return null;
  }
  return { temiz, uzanti, denetle };
})();
