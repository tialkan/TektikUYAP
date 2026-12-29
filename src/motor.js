// İndirme motoru: sıralı, iptal edilebilir, sunucuya nazik. DOM'a dokunmaz.
const TektikMotor = (() => {
  const AZAMI_BOYUT = 1024 ** 3; // bir ZIP'e en çok ~1 GB; kalanı kullanıcı "devam" ile indirir
  const hata = (tur, ileti, ek) => Object.assign(new Error(ileti), { tur }, ek);
  // İptal, beklemeyi de keser
  const bekle = (ms, signal) => new Promise((coz, at) => {
    if (signal.aborted) return at(hata('iptal', 'iptal edildi'));
    const iptal = () => { clearTimeout(z); at(hata('iptal', 'iptal edildi')); };
    const z = setTimeout(() => { signal.removeEventListener('abort', iptal); coz(); }, ms);
    signal.addEventListener('abort', iptal, { once: true });
  });

  // ZIP içindeki dosya adları (merkezi dizinden); okunamazsa null
  function zipAdlari(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let s = b.length - 22;
    for (const alt = Math.max(0, s - 65535); s >= alt; s--) if (v.getUint32(s, true) === 0x06054b50) break;
    if (s < 0 || v.getUint32(s, true) !== 0x06054b50) return null;
    const adlar = [];
    let p = v.getUint32(s + 16, true);
    for (let n = v.getUint16(s + 10, true); n-- && p + 46 <= b.length && v.getUint32(p, true) === 0x02014b50;) {
      const u = v.getUint16(p + 28, true);
      adlar.push(new TextDecoder().decode(b.subarray(p + 46, p + 46 + u)));
      p += 46 + u + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return adlar;
  }
  // İçerikten tür; tanınmazsa null
  function tur(b) {
    const h = String.fromCharCode(...b.subarray(0, 1024));
    if (h.includes('%PDF-')) return 'pdf';
    if (h.startsWith('PK\x03\x04')) {
      const a = zipAdlari(b) || [];
      if (a.includes('[Content_Types].xml')) for (const [k, x] of [['word/', 'doc'], ['xl/', 'xls'], ['ppt/', 'ppt']]) if (a.some(n => n.startsWith(k))) return x + (a.some(n => /vbaProject\.bin$/i.test(n)) ? 'm' : 'x');
      const o = h.match(/mimetypeapplication\/vnd\.oasis\.opendocument\.(text|spreadsheet)/);
      if (o) return o[1] === 'text' ? 'odt' : 'ods';
      return a.length && !a.includes('content.xml') ? 'zip' : 'udf'; // emin değilsek eski davranış
    }
    if (h.startsWith('\xff\xd8\xff')) return 'jpg';
    if (h.startsWith('\x89PNG')) return 'png';
    if (h.startsWith('II*\0') || h.startsWith('MM\0*')) return 'tif';
    if (h.startsWith('{\\rtf')) return 'rtf';
    if (h.startsWith('\xd0\xcf\x11\xe0')) return 'doc';
    return null;
  }

  // Evrak yerine dönen metni sınıflar. metin: sayfanın görünen metni. Tanınmayan metin → null.
  // 'engel' ve 'oturum' çalışmayı hemen durdurur; 'kalici' ve 'yetki' yalnız o evrakı başarısız sayar.
  function siniflandir(metin) {
    const t = metin.toLocaleLowerCase('tr').replace(/\s+/g, ' ').trim();
    const kisa = t.length < 600; // genel sözcükler uzun gerçek bir belgede de geçebilir
    if (/insan kullanımına uygun olmayan|erişiminiz geçici olarak durdurul/.test(t) || (kisa && /captcha|prtl_gnl_100063|güvenlik (kodu|doğrulaması)|robot olmadığınız/.test(t))) return 'engel';
    if (kisa && /nosession|zaman aşımı|oturum(unuz)? (süresi|sona|kapan)/.test(t)) return 'oturum';
    if (kisa && /yetkiniz|vekil kaydınız/.test(t)) return 'yetki';
    if (kisa && /yüklenmemiş|bulunamadı|hata mesajı/.test(t)) return 'kalici';
    return null;
  }

  // Tek istek. Süre sınırı toplam değil, sessizlik süresidir: yavaş ama akan büyük evrak kesilmez.
  async function istek(url, signal, sessizlikMs, getir, denetle) {
    const c = new AbortController();
    const iptal = () => c.abort();
    if (signal.aborted) throw hata('iptal', 'iptal edildi');
    signal.addEventListener('abort', iptal);
    let z, doldu = false;
    const kur = () => { clearTimeout(z); z = setTimeout(() => { doldu = true; c.abort(); }, sessizlikMs); };
    try {
      kur();
      const res = await getir(url, { mode: 'same-origin', credentials: 'same-origin', signal: c.signal });
      const parcalar = []; let boy = 0;
      if (res.body) for (const r = res.body.getReader(); ;) {
        const { done, value } = await r.read();
        if (done) break;
        kur(); parcalar.push(value); boy += value.length;
        if (boy > 2 * AZAMI_BOYUT) { c.abort(); throw hata('kalici', 'evrak çok büyük (2 GB üstü)'); }
      }
      const bytes = new Uint8Array(boy); let o = 0;
      for (const p of parcalar) { bytes.set(p, o); o += p.length; }
      if (!res.ok) {
        // Engel ya da oturum sayfası hata koduyla da gelebilir; yeniden denemeden önce gövdeye bakılır
        const k = denetle(res, bytes);
        if (k && (k.tur === 'engel' || k.tur === 'oturum')) throw hata(k.tur, k.ileti);
        const ra = res.headers.get('retry-after');
        const sn = !ra ? 0 : /^\d+$/.test(ra) ? +ra : Math.max(0, (Date.parse(ra) - Date.now()) / 1000) || 0;
        throw hata(res.status === 429 ? 'engel' : [401, 403].includes(res.status) ? 'oturum' : [502, 503, 504].includes(res.status) ? 'gecici' : 'kalici', 'HTTP ' + res.status, { bekleMs: sn * 1000, kod: res.status });
      }
      return { res, bytes };
    } catch (e) {
      if (e.tur) throw e;
      if (signal.aborted) throw hata('iptal', 'iptal edildi');
      if (doldu) throw hata('sure', `sunucu ${Math.round(sessizlikMs / 1000)} saniye yanıt vermedi`);
      throw hata('gecici', 'bağlantı kurulamadı', { ag: true });
    } finally { clearTimeout(z); signal.removeEventListener('abort', iptal); }
  }

  // isler: [{sira, ad, url}] · denetle(res, bytes) → null | {tur, ileti}; tur 'kontrol' ise evrak kaydedilir ama bildirilir
  // Sonuç: {inen, hatali:[{is, neden}], kontrol:[{is, neden}], denenmeyen:[is],
  //         durdu: null|'baglanti'|'iptal'|'engel'|'oturum'|'sayfa'|'ardisik'|'mesgul'|'boyut'}
  // is.grup: bağlı dosyanın kimliği. Yetki olmayan bağlı dosya, ana dosyanın indirilmesini durdurmaz.
  let sonBitis = Date.now(); // çalışmalar arasında da geçerli: Durdur + devam ya da sayfayı yenilemek aralığı kısaltamaz
  async function calistir({ isler, denetle, sakla, ilerleme, signal, delayMs = 3000, sessizlikMs = 60_000, geriMs = 3000, azamiBoyut = AZAMI_BOYUT, getir = (u, o) => fetch(u, o) }) {
    const s = { inen: [], hatali: [], kontrol: [], denenmeyen: [], durdu: null };
    const tekIstek = async (is, ek = 0) => {
      const kalanMs = sonBitis + Math.max(delayMs, ek) - Date.now();
      if (kalanMs > 0) await bekle(kalanMs, signal);
      try { return await istek(is.url, signal, sessizlikMs, getir, denetle); } finally { sonBitis = Date.now(); }
    };
    const ret = new Map(); // grup -> üst üste ret sayısı; -1: en az bir evrakı indi
    let ardisik = 0, sayfa = 0, boyut = 0, i = 0;
    for (; i < isler.length && !s.durdu; i++) {
      const is = isler[i];
      if (ret.get(is.grup) >= 2) { s.hatali.push({ is, neden: 'bağlı dosyanın evrakları alınamadığı için denenmedi' }); continue; }
      try {
        ilerleme(i, isler.length, is);
        let y;
        try { y = await tekIstek(is); }
        catch (e) {
          // Yalnız geçici hatada, yalnız bir kez (RFC 9110 9.2.2). Süre aşımı yinelenmez: sunucu hâlâ o işle uğraşıyor olabilir.
          // Önceki evrak da alınamadıysa sunucu ya da oturum sorunludur; hiç yinelenmez.
          if (e.tur !== 'gecici' || ardisik) throw e;
          if (e.bekleMs > 60_000) throw hata('mesgul', e.message);
          try { y = await tekIstek(is, Math.max(geriMs, e.bekleMs || 0)); }
          // Başka adresteki giriş sayfasına yönlendirme de bağlantı hatası gibi görünür; ısrar edilmez
          catch (e2) { if (e2.ag) e2.tur = 'baglanti'; throw e2; }
        }
        const k = denetle(y.res, y.bytes);
        if (k && k.tur !== 'kontrol') throw hata(k.tur, k.ileti, { ozet: k.ozet });
        if (k) s.kontrol.push({ is, neden: k.ileti });
        s.inen.push(sakla(is, y.res, y.bytes));
        if (is.grup) ret.set(is.grup, -1);
        ardisik = 0; sayfa = k ? sayfa + 1 : 0; boyut += y.bytes.length;
        // Art arda tanınmayan sayfa: büyük olasılıkla evrak değil, giriş ekranı
        if (sayfa >= 3) s.durdu = 'sayfa';
        else if (boyut >= azamiBoyut && i < isler.length - 1) s.durdu = 'boyut';
      } catch (e) {
        if (e.tur === 'iptal') { s.durdu = 'iptal'; break; } // bu evrak "denenmedi" sayılır
        if (is.grup && e.kod === 403 && ret.get(is.grup) !== -1) e.tur = 'yetki'; // bu bağlı dosyaya izin yok; daha önce indiyse oturum kapanmıştır
        s.hatali.push({ is, neden: e.message, ozet: e.ozet });
        if (is.grup && e.tur === 'yetki') { if (ret.get(is.grup) !== -1) ret.set(is.grup, (ret.get(is.grup) || 0) + 1); continue; }
        ardisik++;
        if (['engel', 'oturum', 'mesgul', 'baglanti'].includes(e.tur)) s.durdu = e.tur;
        else if (ardisik >= 3) s.durdu = 'ardisik';
      }
    }
    s.denenmeyen = isler.slice(i);
    if (!s.denenmeyen.length && !['engel', 'oturum', 'sayfa'].includes(s.durdu)) s.durdu = null;
    return s;
  }
  return { calistir, siniflandir, tur, zipAdlari };
})();
