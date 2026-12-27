// Evrak listesi ve dosya adları. DOM ve chrome.* kullanmaz; Node'da denenebilir.
function tektikToplayici() {
  const evraklar = new Map(); // evrakId -> {evrakId, dosyaId, yargiTuru, ad, tarih, no, bagli}
  let sonDosyaId = null, sonYargiTuru = null;
  // Dosya adları kimliğe göre tutulur; böylece ZIP, o sırada açılan başka bir dosyanın adını almaz.
  const dosyaAdlari = new Map(); // dosyaId -> {baslik, kesin: {no, birim}, zayif: {no, birim}}
  let dosyaAdi = null; // dosyaId'si bilinmeyen yanıttan gelen ad (son çare)
  let dosyaBasligi = null; // dosyaId'si bilinmeyen evrak ağacının ekrandaki başlığı
  // Sayfalarıyla bilinen liste. Yoksa (null) kayıtlar tek tek, kimliğe göre birikir.
  let acik = null; // {anahtar, dosyaId, kaynak: 'ag'|'agac', ek, t, toplam, sayfalar: Map(sayfa -> {t, kayitlar, onceki}), dosyalar: Set, gevsek}

  const ID_KEYS = ['evrakId', 'evrakID', 'evrak_id', 'evrakid', 'ggEvrakId'];
  const DOSYA_KEYS = ['dosyaId', 'dosyaID', 'dosya_id', 'dosyaid'];
  // aciklama en sonda: taraf adı içerebilir
  const AD_KEYS = ['evrakTuru', 'evrakTuruAciklama', 'tur', 'ekTuru', 'turu', 'evrakAdi', 'name', 'isim', 'text', 'aciklama'];
  const TARIH_KEYS = ['onaylandigiTarih', 'onayTarihi', 'sistemeGonderildigiTarih', 'evrakTarihi', 'tarih', 'olusturmaTarihi'];
  const NO_KEYS = ['dosyaNo', 'dosyaNumarasi', 'esasNo'];
  const BIRIM_KEYS = ['birimAdi', 'mahkemeAdi', 'yerelBirimAd'];

  const duzMu = (v) => (typeof v === 'string' && v.trim() !== '') || typeof v === 'number';
  const pick = (o, keys, uygun = duzMu) => { for (const k of keys) if (uygun(o[k])) return o[k]; };
  const adAl = (o) => pick(o, AD_KEYS, v => typeof v === 'string' && /\p{L}/u.test(v)); // sayısal tür kodu ad değildir
  const tirnaksiz = (v) => String(v).trim().replace(/^["']+|["']+$/g, '');
  const kimlikAl = (v) => { v = tirnaksiz(v); if (v.includes('%')) try { return decodeURIComponent(v); } catch (_) {} return v; };
  const kimlikMi = (v) => v.length <= 512 && /^[\w\-=+/@.]{3,}$/.test(v);
  const adMetni = ({ no, birim }) => [birim, no].filter(Boolean).join(' ');
  function tarihAl(o) {
    const v = pick(o, TARIH_KEYS);
    if (v == null) return '';
    if (!/^\d{12,13}$/.test(v)) return String(v);
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul' }).format(Number(v)); // 1767225600000 → 01/01/2026
  }

  function adKaydi(dosyaId) {
    const k = tirnaksiz(dosyaId);
    if (!dosyaAdlari.has(k)) dosyaAdlari.set(k, { baslik: null, kesin: {}, zayif: {} });
    return dosyaAdlari.get(k);
  }
  // kesin: dosyanın kendi kaydı. Evrak satırındaki ad (ör. gönderen birim) onu ezmez.
  function adYaz(dosyaId, no, birim, kesin) {
    const k = adKaydi(dosyaId);
    if (kesin) { if (no) k.kesin.no = no; if (birim) k.kesin.birim = birim; }
    else { k.zayif.no = k.zayif.no || no; k.zayif.birim = k.zayif.birim || birim; }
  }
  // Bilinmiyorsa null
  function dosyaAdiBul(dosyaId) {
    // Evraklarda dosyaId yoksa ve tek bir dosya görüldüyse ad ona aittir
    const k = dosyaId ? dosyaAdlari.get(dosyaId) : dosyaAdlari.size === 1 && [...dosyaAdlari.values()][0];
    return (k && k.baslik) || dosyaBasligi || (k && adMetni({ ...k.zayif, ...k.kesin })) || (!dosyaId && dosyaAdi) || null; // dosyaAdi hangi dosyanın bilinmez
  }
  const dosyaDegisti = () => { evraklar.clear(); acik = null; dosyaAdi = dosyaBasligi = sonYargiTuru = null; };

  // Kaynağı belirsiz tek kayıt
  function ekle(evrakId, dosyaId, ad, tarih, yargiTuru, no) {
    evrakId = kimlikAl(evrakId);
    if (!kimlikMi(evrakId)) return;
    if (dosyaId) dosyaId = tirnaksiz(dosyaId);
    if (acik) {
      // Sayfalı liste varken aynı dosyadan gelen kayıt yinelemedir (kimlikler her yanıtta yeniden şifrelenir)
      if (!dosyaId || acik.dosyalar.has(dosyaId)) return;
      // Ekrandaki ağaç ve portalın kendi liste yanıtı, evrak anan başka yanıtlardan (bildirim vb.) üstündür
      if (!acik.gevsek) return;
      dosyaDegisti();
    } else if (dosyaId && sonDosyaId && dosyaId !== sonDosyaId) dosyaDegisti(); // başka bir dosya açıldı
    if (dosyaId) sonDosyaId = dosyaId;
    if (yargiTuru) sonYargiTuru = String(yargiTuru);
    const eski = evraklar.get(evrakId) || {};
    evraklar.set(evrakId, {
      evrakId,
      dosyaId: dosyaId || eski.dosyaId,
      yargiTuru: yargiTuru ? String(yargiTuru) : eski.yargiTuru,
      ad: ad || eski.ad || 'evrak',
      tarih: tarih || eski.tarih || '',
      no: no || eski.no || ''
    });
  }

  // Tanınmayan biçimdeki yanıtta evrak kayıtlarını arar
  // yanit: { dosyalar: yanıtta geçen dosyaId'ler, adsiz: dosyaId'si olmayan son ad kaydı }
  function gez(node, ctxDosya, yanit, derinlik = 0) {
    if (!node || typeof node !== 'object' || derinlik > 25) return;
    if (Array.isArray(node)) { node.forEach(n => gez(n, ctxDosya, yanit, derinlik + 1)); return; }
    const kendi = pick(node, DOSYA_KEYS);
    const d = kendi || ctxDosya;
    if (d) yanit.dosyalar.add(tirnaksiz(d));
    const id = pick(node, ID_KEYS);
    const no = pick(node, NO_KEYS), birim = pick(node, BIRIM_KEYS);
    if (no || birim) {
      if (d) adYaz(d, no, birim, kendi && id == null);
      else yanit.adsiz = { no, birim };
    }
    if (id != null) ekle(id, d, adAl(node), tarihAl(node), node.yargiTuru, pick(node, ['birimEvrakNo']));
    for (const v of Object.values(node)) if (v && typeof v === 'object') gez(v, d, yanit, derinlik + 1);
  }

  // Liste satırını ve içindeki ekleri (ekEvrakListesi) düz kayıtlara çevirir. Ek, adını bağlı olduğu evraktan alır.
  function satirAc(s, dosyaId, ust, cikan, derinlik = 0) {
    if (!s || typeof s !== 'object' || derinlik > 6) return;
    if (Array.isArray(s)) { s.forEach(x => satirAc(x, dosyaId, ust, cikan, derinlik + 1)); return; }
    const d = pick(s, DOSYA_KEYS) ? tirnaksiz(pick(s, DOSYA_KEYS)) : dosyaId;
    const id = pick(s, ID_KEYS);
    let kayit = ust;
    if (id != null && kimlikMi(kimlikAl(id))) {
      const ad = adAl(s) || 'evrak';
      kayit = {
        evrakId: kimlikAl(id), dosyaId: d, yargiTuru: s.yargiTuru ? String(s.yargiTuru) : (ust && ust.yargiTuru),
        ad: ust ? `${ust.ad} - EK${duzMu(s.sira) ? ' ' + s.sira : ''} - ${ad}` : ad,
        tarih: tarihAl(s) || (ust ? ust.tarih : ''), no: pick(s, ['birimEvrakNo']) || (ust ? ust.no : '')
      };
      cikan.push(kayit);
    }
    for (const v of Object.values(s)) if (v && typeof v === 'object') satirAc(v, d, kayit, cikan, derinlik + 1);
  }

  function yenidenKur() {
    evraklar.clear();
    acik.dosyalar = new Set(acik.dosyaId ? [acik.dosyaId] : []);
    const sira = ([a], [b]) => (Number(a) || 1e9) - (Number(b) || 1e9);
    for (const [, { kayitlar }] of [...acik.sayfalar].sort(sira)) for (const k of kayitlar) {
      if (k.dosyaId) acik.dosyalar.add(k.dosyaId);
      if (k.yargiTuru) sonYargiTuru = k.yargiTuru;
      // Bağlı dosyanın evrakı kendi dosyaId'siyle indirilir ama açık dosyayı değiştirmez
      evraklar.set(k.evrakId, { ...k, bagli: !!k.grup && k.grup !== acik.anaGrup });
    }
  }
  const ac = (anahtar, dosyaId, kaynak, t, ek) => {
    dosyaDegisti();
    acik = { anahtar, dosyaId, kaynak, ek, t, toplam: 1, anaGrup: null, sayfalar: new Map(), dosyalar: new Set(), gevsek: false };
    sonDosyaId = dosyaId;
  };

  // Avukat evrak listesi: her yanıt, istenen dosyanın bir sayfasının tam görüntüsüdür. Kimlikler her yanıtta
  // yeniden şifrelendiği için kayıtlar kimlikle birleştirilmez; aynı sayfa yeniden gelirse eskisinin yerine geçer.
  function listeEkle({ dosyaId, pageNumber, ek, t }, veri) {
    const k = tirnaksiz(dosyaId), kayitlar = [];
    // Bağlı dosyalar ayrı anahtarda gelir: {"2026/1(…)": [...], "2026/2(…)": [...]}. dosyaId'ler her yanıtta yeniden
    // şifrelenebildiği için bağlı dosya kimlikten değil anahtardan anlaşılır.
    let anaGrup = null;
    for (const [grup, satirlar] of Array.isArray(veri.tumEvraklar) ? [['', veri.tumEvraklar]] : Object.entries(veri.tumEvraklar || {})) {
      const g = [];
      satirAc(satirlar, k, null, g);
      if (!g.length) continue;
      if (anaGrup === null || (g[0].dosyaId === k && !kayitlar.some(x => x.grup === anaGrup && x.dosyaId === k))) anaGrup = grup;
      kayitlar.push(...g.map(x => ({ ...x, grup })));
    }
    if (!kayitlar.length) satirAc(veri.son20Evrak, k, null, kayitlar); // öbür durumda aynı evrakların kopyasıdır
    if (!acik || acik.kaynak !== 'ag' || acik.anahtar !== k) {
      if (acik && acik.kaynak === 'ag' && t < acik.t) return; // önce açılan dosyanın geç gelen yanıtı
      if (!kayitlar.length && evraklar.size && sonDosyaId === k) return; // boş yanıt dolu listeyi silmez
      ac(k, k, 'ag', t, ek);
    } else if (ek === '' && acik.ek !== '') ac(k, k, 'ag', t, ek); // önce klasör isteği gelmişti, bu tam liste
    if (acik.ek !== ek) return; // aynı dosyanın klasör ya da süzgeç isteği, tam liste değildir
    const toplam = Math.min(1000, Number(veri.pageTotal) || acik.toplam);
    // Sayfa numarası hiç bilinmiyorsa yanıtlar birbirini silmez; numaralı istek de görüldüyse numarasız olan ilk sayfadır
    const numarali = pageNumber || [...acik.sayfalar.keys()].some(Number.isInteger);
    const sayfa = pageNumber || (toplam > 1 && !numarali ? 't' + t : 1);
    if (numarali) for (const q of [...acik.sayfalar.keys()]) if (!Number.isInteger(q)) acik.sayfalar.delete(q);
    if ((acik.sayfalar.get(sayfa) || { t: 0 }).t > t) return;
    if (toplam !== acik.toplam) { acik.sayfalar.clear(); acik.toplam = toplam; }
    acik.t = Math.max(acik.t, t);
    // Sayfanın içeriği değiştiyse (yeni evrak) öbür sayfaların sınırı da kaymıştır; yeniden açılmaları istenir
    const eski = acik.sayfalar.get(sayfa), adlar = (l) => l.map(x => x.ad + '~' + x.tarih).join('|');
    if (eski && adlar(eski.kayitlar) !== adlar(kayitlar)) acik.sayfalar.clear();
    acik.sayfalar.set(sayfa, { t, kayitlar });
    if (acik.anaGrup === null || anaGrup !== null && kayitlar.some(x => x.grup === anaGrup && x.dosyaId === k)) acik.anaGrup = anaGrup;
    if (/^\d{4}\/\d+/.test(acik.anaGrup || '')) adYaz(k, acik.anaGrup, null, false);
    yenidenKur();
  }

  // Ekrandaki evrak ağacı. sayfa: ekranda sayfa göstergesi varsa numarası, yoksa null (o zaman kayıtlar birikir).
  let agacImza = null, bekleme = 0;
  // Aynı evraklar yeni kimliklerle mi geldi? Ortak kimlik yok ama adların en az yarısı aynıysa evet.
  function yenidenCizildi(eski, yeni) {
    const kimlik = new Set(eski.map(k => k.evrakId)), ad = new Set(eski.map(k => k.ad + '~' + k.tarih));
    return !yeni.some(k => kimlik.has(k.evrakId)) && yeni.filter(k => ad.has(k.ad + '~' + k.tarih)).length * 2 >= Math.min(eski.length, yeni.length);
  }
  function agacEkle({ dosyaId, baslik, sayfa, toplam, yargiTuru, kayitlar, gecici = false }) {
    kayitlar = kayitlar.map(k => ({ ...k, evrakId: tirnaksiz(k.evrakId), dosyaId: dosyaId || undefined, yargiTuru: yargiTuru || undefined })).filter(k => kimlikMi(k.evrakId));
    if (!kayitlar.length) return;
    const anahtar = dosyaId || 'baslik:' + (baslik || '');
    const kimlikler = (l) => l.map(k => k.evrakId).join();
    const imza = [anahtar, sayfa, toplam, yargiTuru, kimlikler(kayitlar), kayitlar.map(k => k.ad).join()].join('|');
    if (acik) acik.gevsek = false; else agacImza = null;
    if (imza !== agacImza) {
      if (acik && acik.kaynak === 'ag' && (!dosyaId || acik.dosyalar.has(dosyaId))) { agacImza = imza; return; }
      const ikiz = sayfa && acik && acik.kaynak === 'agac' && acik.anahtar === anahtar && [...acik.sayfalar].find(([q, v]) => q !== sayfa && kimlikler(v.kayitlar) === kimlikler(kayitlar));
      // Gösterge değişti ama ağaç hâlâ önceki sayfanın: yeni sayfa yüklenene kadar beklenir
      // Uzun süre öyle kalırsa hangi sayfa olduğu bilinemez: öbür sayfa "görülmedi" sayılır, kullanıcı uyarılır
      if (ikiz && !ikiz[1].onceki && ++bekleme < 8) return;
      bekleme = 0;
      agacImza = imza;
      if (!acik || acik.kaynak !== 'agac' || acik.anahtar !== anahtar) ac(anahtar, dosyaId || null, 'agac', 0, '');
      const s = sayfa || 'tek', eski = acik.sayfalar.get(s);
      acik.toplam = (sayfa && toplam) || 1;
      if (!sayfa && eski && !(eski.gecici && !gecici) && !yenidenCizildi(eski.kayitlar, kayitlar)) kayitlar = [...new Map([...eski.kayitlar, ...kayitlar].map(k => [k.evrakId, k])).values()];
      // Ağaç göstergeden önce yenilendiyse yeni sayfa bir an eskisinin yerine yazılmıştır: eski sayfa geri konur
      if (ikiz && ikiz[1].onceki) acik.sayfalar.set(ikiz[0], { t: 0, kayitlar: ikiz[1].onceki });
      else if (ikiz) acik.sayfalar.delete(ikiz[0]);
      // Ortak evrak varsa aynı sayfa büyümüştür (ör. ek yüklendi); eski hali geri konmamalı
      const ayni = eski && (eski.gecici || eski.kayitlar.some(e => kayitlar.some(k => k.evrakId === e.evrakId)));
      acik.sayfalar.set(s, { t: 0, kayitlar, gecici, onceki: ayni ? eski.onceki : sayfa && eski && !yenidenCizildi(eski.kayitlar, kayitlar) ? eski.kayitlar : null });
      yenidenKur();
    }
    if (acik.kaynak !== 'agac' || acik.anahtar !== anahtar) return;
    // Başlık görünmüyorsa son bilinen kalır; görünüyorsa her taramada yenilenir (geç güncellenen başlık düzelir)
    if (baslik) { if (dosyaId) adKaydi(dosyaId).baslik = baslik; else dosyaBasligi = baslik; }
  }

  function yanitEkle(veri, istek) {
    if (!veri || typeof veri !== 'object') return;
    if ('tumEvraklar' in veri || 'son20Evrak' in veri) {
      const i = { ek: '', pageNumber: null, t: acik ? acik.t + 0.001 : 0, ...istek };
      if (!duzMu(i.dosyaId)) { // isteğin gövdesi okunamadıysa dosya, ilk satırdan anlaşılır
        const k = [];
        satirAc(veri.tumEvraklar, null, null, k); satirAc(veri.son20Evrak, null, null, k);
        i.dosyaId = (k.find(x => x.dosyaId) || {}).dosyaId;
      }
      if (duzMu(i.dosyaId)) return listeEkle(i, veri);
    }
    const yanit = { dosyalar: new Set(), adsiz: null };
    gez(veri, null, yanit);
    if (!yanit.adsiz) return;
    if (yanit.dosyalar.size === 1) adYaz([...yanit.dosyalar][0], yanit.adsiz.no, yanit.adsiz.birim, false);
    else dosyaAdi = adMetni(yanit.adsiz);
  }
  return {
    evraklar, ekle, yanitEkle, agacEkle, dosyaAdiBul,
    zipAdi: (dosyaId) => dosyaAdiBul(dosyaId) || 'UYAP Dosya ' + (dosyaId || ''),
    agacYok() { agacImza = null; if (acik && acik.kaynak === 'agac') acik.gevsek = true; },
    // Henüz görülmemiş liste sayfaları
    get eksikSayfalar() {
      if (!acik) return [];
      const s = [...acik.sayfalar.keys()], hepsi = Array.from({ length: acik.toplam }, (_, i) => i + 1);
      return s.every(Number.isInteger) ? hepsi.filter(n => !acik.sayfalar.has(n)) : hepsi.slice(s.length);
    },
    get toplamSayfa() { return acik ? acik.toplam : 1; },
    temizle() { dosyaDegisti(); sonDosyaId = agacImza = null; dosyaAdlari.clear(); },
    get sonDosyaId() { return sonDosyaId; },
    get sonYargiTuru() { return sonYargiTuru; }
  };
}
