// TektikUYAP — açık dosyanın evraklarını toplar ve tek ZIP olarak indirir.
// Tüm işlemler kullanıcının tarayıcısında, kendi UYAP oturumuyla yapılır; veri UYAP dışında hiçbir sunucuya gönderilmez.
(() => {
  const portal = tektikPortal(location.hostname);
  const T = tektikToplayici();
  const { evraklar } = T;
  const { temiz, uzanti, denetle } = TektikYanit;

  // ---- Sayfadaki öğelerden toplama ----
  const RE = /evrak_?id["'\s:=]+["']*([\w\-=+/@.%]{3,})/i;
  const RE_D = /dosya_?id["'\s:=]+["']*([\w\-=+/@.%]{3,})/i;
  // Her öznitelik ayrı aranır: birleşik metinde id="evrakId" class="x" → "class=x" gibi sahte kimlik çıkar.
  function kimlikBul(oznitelikler, re) {
    for (const o of oznitelikler) {
      const m = o.match(re);
      if (!m) continue;
      let v = m[1];
      try { v = decodeURIComponent(v); } catch (_) {} // adreste kodlanmış kimlik (abc%3D%3D)
      v = (v.match(/^[\w\-=+/@.]{3,}/) || [])[0];
      if (v && !/^(evrak|dosya)_?id$/i.test(v)) return v; // {dosyaId: dosyaId} → değişken adı, kimlik değil
    }
  }
  const duzelt = (s) => String(s || '').trim().replace(/\s+/g, ' ');
  const gorunur = (el) => !!el && el.getClientRects().length > 0;
  // Vatandaş/Bilirkişi portalı: evrak ağacı (span.file[evrak_id]); dosyaId ve yargı türü
  // ağacın yanındaki satır içi betikte downloadDoc($(this).attr('evrak_id'), '"<dosyaId>"', '<yargiTuru>') olarak bulunur.
  const RE_DL = /downloadDoc\(\s*\$\(this\)\.attr\(['"]evrak_id['"]\)\s*,\s*['"]+([^'"]+)['"]+\s*,\s*['"](\w+)['"]/;
  function agacTara() {
    const pencere = document.querySelector('#dosya_goruntule_modal');
    const kapsam = gorunur(pencere) && pencere.querySelector('[evrak_id]') ? pencere : document;
    const dugumler = [...kapsam.querySelectorAll('[evrak_id]:not(.ek_yukle)')]; // .ek_yukle: "ek yükle" düğmesi, evrak değil
    if (!dugumler.length) { T.agacYok(); return false; }
    let dosyaId = null, yedekId = null, yargiTuru = null, toplam = null;
    // Birden çok pencerenin betiği varsa evrakların bulunduğu penceredeki geçerlidir (son okunan)
    const betikler = [...document.scripts].sort((a, b) => (kapsam !== document) * (kapsam.contains(a) - kapsam.contains(b)));
    for (const sc of betikler) {
      if (sc.src) continue;
      const s = sc.textContent;
      let m = s.match(RE_DL);
      if (m) { dosyaId = m[1]; yargiTuru = m[2]; }
      else if ((m = s.match(/downloadDoc\([^;{}]*,\s*['"](\d)['"]\s*\)/))) yargiTuru = m[1];
      if ((m = s.match(/\bvar\s+dosyaId\s*=\s*['"]+([^'"]{3,})['"]/))) yedekId = m[1];
      if ((m = s.match(/\bvar\s+pageTotal\s*=\s*['"]?(\d{1,4})\b/))) toplam = Number(m[1]);
    }
    const gosterge = kapsam.querySelector('#dynamic_doc_page li.active, #pageNumberSpan');
    const sayfa = gosterge ? Number((gosterge.textContent.match(/\d+/) || [])[0]) || null : null;
    // Dosya başlığı: "2026/1 - Örnek Asliye Ceza Mahkemesi - Talimat Dosyası" biçimindeki görünür başlık
    // Yalnız evrakların bulunduğu pencerede aranır: arkada başka bir dosyanın başlığı görünüyor olabilir
    const baslikBul = (k) => [...k.querySelectorAll('.modal-title, h4, .caption')]
      .map(b => ({ b, t: duzelt(b.textContent) }))
      .find(({ b, t }) => t.length < 200 && /^\d{4}\/\d+\s*-/.test(t) && gorunur(b));
    const baslik = baslikBul(kapsam);
    // "Dosyaya Eklenen Son 20 Evrak" klasörü "Tüm Evraklar"ın kopyasıdır; tekrar indirmemek için atlanır
    const SON = /son\s*\d+\s*evrak/i;
    const klasorde = (el, re) => {
      for (let li = el.closest('li'); li; li = li.parentElement && li.parentElement.closest('li')) {
        const k = li.querySelector(':scope > span.folder, :scope > span');
        if (k && !k.hasAttribute('evrak_id') && re.test(k.textContent)) return true;
      }
      return false;
    };
    const tumuDolu = dugumler.some(el => klasorde(el, /t[üu]m evraklar/i));
    const adi = (el) => duzelt((el.closest('li') || el).getAttribute('data-sid') || el.textContent);
    const kayitlar = [];
    for (const el of dugumler) {
      if (tumuDolu && klasorde(el, SON)) continue;
      const parca = adi(el), t = parca.match(/(\d{2}\/\d{2}\/\d{4})$/);
      let ad = t ? parca.slice(0, -t[1].length).trim() : parca.slice(0, 80);
      // Ek, bağlı olduğu evrakın düğümünün içindeki listededir
      const li = el.closest('li'), ustLi = li && li.parentElement && li.parentElement.closest('li');
      const ust = ustLi && ustLi.querySelector(':scope > [evrak_id]:not(.ek_yukle)');
      if (ust) ad = `${adi(ust).replace(/\s*\d{2}\/\d{2}\/\d{4}$/, '').slice(0, 80)} - EK - ${ad}`;
      kayitlar.push({ evrakId: el.getAttribute('evrak_id'), ad: ad || 'evrak', tarih: t ? t[1] : '', no: '' });
    }
    T.agacEkle({ dosyaId: dosyaId || yedekId, baslik: baslik ? baslik.t : null, sayfa, toplam, yargiTuru, kayitlar, gecici: dugumler.every(el => klasorde(el, SON)) });
    return true;
  }
  function domTara() {
    if (!TektikTampon.onayli) return;
    // Avukat portalının listesi ağ yanıtından gelir; orada öznitelik tahmini yapılmaz
    if (!agacTara() && portal !== 'avukat') document.querySelectorAll('[data-evrak-id],[evrakid],[data-evrakid],a[href*="evrakId" i],[onclick*="evrak" i],[id*="evrak" i]').forEach(el => {
      // Serbest metin taşıyan ve aşırı uzun öznitelikler okunmaz
      const attrs = [...el.attributes].filter(a => a.value.length <= 4096 && !/^(title|alt|placeholder|aria-)/i.test(a.name)).map(a => `${a.name}=${a.value}`);
      const id = kimlikBul(attrs, RE) || el.dataset.evrakId;
      if (id) T.ekle(id, kimlikBul(attrs, RE_D), duzelt(el.getAttribute('title') || el.textContent).slice(0, 80));
    });
    guncelle();
  }

  // ---- Arayüz ----
  const kok = document.createElement('div');
  kok.id = 'tektik-root';
  const golge = kok.attachShadow({ mode: 'open' });
  const stil = new CSSStyleSheet();
  stil.replaceSync(TEKTIK_STIL);
  golge.adoptedStyleSheets = [stil];
  golge.innerHTML = `<div id="w" lang="tr" dir="ltr">
    <section id="tektik-panel" aria-label="TektikUYAP" tabindex="-1" hidden>
      <div class="bas"><h2>TektikUYAP</h2><button id="tektik-yan" type="button">Sola al</button><button id="tektik-kapat" type="button" aria-label="Paneli kapat">✕</button></div>
      <div id="tektik-onay" class="bolum">
        <p><b>TektikUYAP'ı kullanmadan önce</b></p>
        <p>Eklenti, evrak listesini bulmak için açtığınız UYAP sayfalarının içeriğini ve bu sayfaların aldığı yanıtları, ayrıca evrak listesi isteğindeki dosya kimliği ile sayfa numarasını okur. Bunlar kişisel veri içerebilir.</p>
        <p>• Listedeki evrakların tümü seçili gelir; istemediklerinizin işaretini kaldırın. Seçilenler kendi oturumunuzla UYAP'tan iner. İndirme yarıda kalırsa inenler yine ZIP olarak kaydedilir.</p>
        <p>• İşlem tarayıcınızda yapılır, geliştiriciye veri gönderilmez.</p>
        <p>• İnen ZIP şifreli değildir. Ortak bilgisayarda kullanmayın.</p>
        <p>• UYAP, otomatik veya yoğun işlemler nedeniyle erişiminizi kısıtlayabilir.</p>
        <p class="not">TektikUYAP resmî bir UYAP uygulaması değildir. <a href="https://github.com/tialkan/TektikUYAP/blob/main/PRIVACY.md" target="_blank" rel="noopener noreferrer">Gizlilik Politikası</a></p>
        <div class="eylem"><button id="tektik-kabul" class="ana" type="button">Kabul ediyorum</button><button id="tektik-sonra" type="button">Şimdi değil</button></div>
      </div>
      <p id="tektik-dosya"></p>
      <div id="tektik-bos" class="bolum">
        <p><b>Bu sayfada evrak bulunamadı.</b></p>
        <p>UYAP'ta bir dosya açın ve evrak listesini görüntüleyin. Evraklar burada kendiliğinden görünür. Liste zaten açıksa dosyayı kapatıp yeniden açın.</p>
        <button id="tektik-tara" type="button">Yeniden tara</button>
      </div>
      <div id="tektik-secim" class="bolum">
        <input type="search" id="tektik-ara" aria-label="Evrak ara" placeholder="Evrak adı veya tarih ara">
        <label><input type="checkbox" id="tektik-hepsi"><span id="tektik-hepsi-yazi"></span></label>
        <ul id="tektik-liste" aria-label="Evraklar"></ul>
        <p id="tektik-sifirlandi" class="uyari" hidden></p>
        <p id="tektik-eksik" class="uyari" hidden></p>
        <p class="not">Yalnızca UYAP'ta açtığınız sayfalardaki evraklar listelenir.</p>
        <p id="tektik-sure" class="not"></p>
        <button id="tektik-indir" class="ana" type="button"></button>
      </div>
      <div id="tektik-teyit" class="bolum">
        <p id="tektik-teyit-yazi"></p>
        <div class="eylem"><button id="tektik-baslat" class="ana" type="button" aria-describedby="tektik-teyit-yazi">İndirmeyi başlat</button><button id="tektik-vazgec" type="button">Vazgeç</button></div>
      </div>
      <div id="tektik-iniyor" class="bolum">
        <p id="tektik-ilerleme"></p>
        <progress id="tektik-cubuk" aria-label="İndirme"></progress>
        <p class="not">Bitene kadar bu sekmeyi kapatmayın ve bu sekmede başka sayfaya geçmeyin.</p>
        <button id="tektik-durdur" type="button">Durdur</button>
      </div>
      <div id="tektik-sonuc" class="bolum">
        <div id="tektik-durum" tabindex="-1"></div>
        <div class="eylem"><button id="tektik-devam" class="ana" type="button"></button><button id="tektik-don" type="button">Listeye dön</button></div>
      </div>
    </section>
    <div id="tektik-duyuru" class="gizli" role="status"></div>
    <div id="tektik-alarm" class="gizli" role="alert"></div>
    <button id="tektik-fab" type="button" aria-expanded="false" aria-controls="tektik-panel"><span aria-hidden="true">⬇</span> <span id="tektik-sayi"></span></button>
  </div>`;
  const $ = (s) => golge.querySelector(s);
  const yaz = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; };

  // hal: 'onay' | 'liste' | 'teyit' | 'iniyor' | 'sonuc'
  let hal = 'onay';
  let engelli = false; // UYAP erişimi sınırladıysa bu sayfada yeni indirme başlatılmaz
  let kalan = null; // {isler, baslik, bolum, delayMs}: eksik kalanlar; yalnız bu sayfa açıkken yaşar
  let iptalci = null; // sürmekte olan indirmenin AbortController'ı

  // Kullanıcının kaldırdığı işaretler. Kimlikler yenilenirse hangi evrak olduğu bilinemez: hepsi yeniden seçilir ve söylenir.
  const isaretsiz = new Set();
  let isaretDosyasi = null;
  const secilenler = () => [...evraklar.values()].filter(e => !isaretsiz.has(e.evrakId));
  function listeUyar(t) { yaz('#tektik-sifirlandi', t); $('#tektik-sifirlandi').hidden = false; duyur(t); }
  function isaretleriDenetle() {
    if (T.sonDosyaId !== isaretDosyasi) { isaretDosyasi = T.sonDosyaId; isaretsiz.clear(); $('#tektik-sifirlandi').hidden = true; }
    if ([...isaretsiz].some(id => !evraklar.has(id))) { isaretsiz.clear(); listeUyar('Liste yenilendi ve tüm evraklar yeniden seçildi. İndirmeden önce seçiminizi kontrol edin.'); }
  }
  const etiket = (e) => `${e.ad}${e.tarih ? ' — ' + e.tarih : ''}${e.bagli ? ' (bağlı dosya)' : ''}`;
  const gorunenKutular = () => [...$('#tektik-liste').querySelectorAll('li:not([hidden]) input')];
  const sureYaz = (sn) => (sn < 90 ? `${Math.max(1, Math.round(sn))} saniye` : `${Math.round(sn / 60)} dakika`);
  const enAzSure = (n) => sureYaz(n * bilinenBekleme / 1000);
  let bilinenBekleme = TEKTIK_DEFAULTS.delayMs;

  function secimYaz() {
    const n = secilenler().length, k = gorunenKutular(), secili = k.filter(i => i.checked).length;
    const hepsi = $('#tektik-hepsi');
    hepsi.checked = k.length > 0 && secili === k.length;
    hepsi.indeterminate = secili > 0 && secili < k.length;
    yaz('#tektik-hepsi-yazi', k.length === evraklar.size ? `Tümünü seç (${evraklar.size})` : `Bulunanları seç (${k.length} / ${evraklar.size})`);
    yaz('#tektik-indir', engelli ? 'UYAP erişimi sınırladı' : n ? `${n} evrakı ZIP olarak indir` : 'Seçili evrak yok');
    $('#tektik-indir').setAttribute('aria-disabled', String(!n || engelli));
    yaz('#tektik-sure', n && !engelli ? `En az ${enAzSure(n)} sürer. UYAP'ı yormamak için evraklar sırayla indirilir.` : '');
  }
  function suz() {
    const a = $('#tektik-ara').value.trim().toLocaleLowerCase('tr');
    for (const li of $('#tektik-liste').children) li.hidden = !!a && !li.textContent.toLocaleLowerCase('tr').includes(a);
    secimYaz();
  }
  function guncelle() {
    const odakta = golge.activeElement;
    ciz();
    // Odaktaki denetim gizlendiyse klavye kullanıcısı sayfanın başına düşmesin
    if (odakta && !$('#tektik-panel').hidden && !gorunur(odakta)) (golge.activeElement && gorunur(golge.activeElement) ? golge.activeElement : $('#tektik-panel')).focus();
  }
  function ciz() {
    isaretleriDenetle();
    const n = evraklar.size, onayli = TektikTampon.onayli;
    yaz('#tektik-sayi', onayli ? String(n) : 'TektikUYAP');
    const acik = !$('#tektik-panel').hidden, dugmeAdi = !onayli ? 'TektikUYAP: başlamak için açın' : `TektikUYAP: ${n} evrak bulundu`;
    if ($('#tektik-fab').getAttribute('aria-label') !== dugmeAdi) $('#tektik-fab').setAttribute('aria-label', dugmeAdi);
    $('#tektik-fab').setAttribute('aria-expanded', String(acik));
    if ($('#tektik-panel').dataset.hal !== hal) $('#tektik-panel').dataset.hal = hal;
    if (!acik) return;
    const goster = { '#tektik-onay': hal === 'onay', '#tektik-bos': hal === 'liste' && !n, '#tektik-secim': hal === 'liste' && n > 0, '#tektik-teyit': hal === 'teyit', '#tektik-iniyor': hal === 'iniyor', '#tektik-sonuc': hal === 'sonuc' };
    for (const [s, g] of Object.entries(goster)) $(s).hidden = !g;
    const ad = T.dosyaAdiBul(T.sonDosyaId);
    $('#tektik-dosya').hidden = !(hal === 'liste' && n && ad);
    yaz('#tektik-dosya', ad ? String(ad) : '');
    if (hal === 'sonuc') devamYaz();
    if (hal !== 'liste') return;

    const eksik = T.eksikSayfalar;
    $('#tektik-eksik').hidden = !eksik.length;
    if (eksik.length) yaz('#tektik-eksik', `Liste eksik. Evrak listesinin ${T.toplamSayfa} sayfasından ${T.toplamSayfa - eksik.length} tanesi görüldü. Tümünü indirmek için UYAP'ta diğer sayfaları da açın (${eksik.slice(0, 10).join(', ')}${eksik.length > 10 ? '…' : ''}).`);
    $('#tektik-ara').hidden = n <= 20;
    if (n <= 20) $('#tektik-ara').value = '';
    const ul = $('#tektik-liste');
    // Liste değişmediyse yeniden çizilmez
    const imza = [...evraklar.values()].map(e => e.evrakId + '~' + etiket(e)).join('|');
    if (ul.dataset.imza !== imza) {
      ul.dataset.imza = imza;
      const odak = golge.activeElement && ul.contains(golge.activeElement) ? golge.activeElement.value : null, kaydirma = ul.scrollTop;
      ul.replaceChildren(...[...evraklar.values()].map(e => {
        const li = document.createElement('li'), l = document.createElement('label'), cb = document.createElement('input'), sp = document.createElement('span');
        cb.type = 'checkbox'; cb.value = e.evrakId;
        sp.textContent = etiket(e);
        l.append(cb, sp); li.append(l);
        return li;
      }));
      ul.scrollTop = kaydirma;
      if (odak !== null) ([...ul.querySelectorAll('input')].find(i => i.value === odak) || $('#tektik-hepsi')).focus();
    }
    for (const i of ul.querySelectorAll('input')) i.checked = !isaretsiz.has(i.value);
    suz();
  }
  // Hal değişince gizlenen düğmedeki odak kaybolmasın
  function halYap(yeni, odak) {
    const icerde = !!golge.activeElement && golge.activeElement !== $('#tektik-fab');
    hal = yeni;
    guncelle();
    if (icerde && odak && !$('#tektik-panel').hidden) $(odak).focus();
  }
  function panelAc(ac) {
    $('#tektik-panel').hidden = !ac;
    if (ac) domTara();
    guncelle();
    $(ac ? '#tektik-panel' : '#tektik-fab').focus();
  }
  // Paneldeki düğmelere sayfanın kendi betiği basamaz; onay ve indirme gerçek bir tıklama ister
  const tik = (s, f) => { $(s).onclick = (e) => { if (e.isTrusted && $(s).getAttribute('aria-disabled') !== 'true') f(); }; };

  $('#tektik-fab').onclick = () => panelAc($('#tektik-panel').hidden);
  $('#tektik-kapat').onclick = () => panelAc(false);
  $('#tektik-sonra').onclick = () => panelAc(false);
  $('#tektik-tara').onclick = () => { domTara(); duyur(evraklar.size ? `${evraklar.size} evrak bulundu.` : 'Bu sayfada evrak bulunamadı.'); };
  let araSure;
  $('#tektik-ara').oninput = () => { suz(); clearTimeout(araSure); araSure = setTimeout(() => duyur(`${gorunenKutular().length} evrak bulundu.`), 500); };
  $('#tektik-liste').onchange = (e) => { if (e.target.checked) isaretsiz.delete(e.target.value); else isaretsiz.add(e.target.value); $('#tektik-sifirlandi').hidden = true; secimYaz(); };
  $('#tektik-hepsi').onchange = (e) => {
    for (const i of gorunenKutular()) { i.checked = e.target.checked; if (i.checked) isaretsiz.delete(i.value); else isaretsiz.add(i.value); }
    $('#tektik-sifirlandi').hidden = true;
    secimYaz();
  };
  $('#w').addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#tektik-panel').hidden) panelAc(false); });
  // Panelde yazılanlar UYAP'ın klavye kısayollarını tetiklemesin
  for (const t of ['keydown', 'keyup', 'keypress']) kok.addEventListener(t, (e) => e.stopPropagation());
  // UYAP'ın açık penceresi (modal) odağı geri çekip arama kutusuna yazmayı engellemesin
  for (const t of ['focus', 'focusin']) window.addEventListener(t, (e) => { if (e.target === kok) e.stopImmediatePropagation(); }, true);

  const yanYaz = (sol) => { kok.dataset.yan = sol ? 'sol' : 'sag'; yaz('#tektik-yan', sol ? 'Sağa al' : 'Sola al'); };
  $('#tektik-yan').onclick = () => { const sol = kok.dataset.yan !== 'sol'; yanYaz(sol); chrome.storage.local.set({ yan: sol ? 'sol' : 'sag' }).catch(() => {}); };

  // Ekran okuyucu duyuruları panelden bağımsızdır; panel kapalıyken de okunur
  const duyur = (t, acil) => { $(acil ? '#tektik-alarm' : '#tektik-duyuru').textContent = t; };

  // ---- İndirme ----
  // Eklenti sekme açıkken güncellenirse chrome.storage erişilemez olur; o zaman son okunan ayarlar kullanılır
  let sonAyar = null;
  async function ayarlar() {
    try { sonAyar = await tektikAyarOku(); } catch (err) { if (!sonAyar) throw err; }
    bilinenBekleme = sonAyar.delayMs;
    return { tpl: tektikSablon(sonAyar.templates, portal), delayMs: sonAyar.delayMs };
  }
  function adres(tpl, e, dosyaId, yt) {
    // UYAP, Danıştay (2) ve Yargıtay (3) evrakları için ayrı indirme servisleri kullanır
    if (yt === '2') tpl = tpl.replace('download_document_brd', 'download_document_danistay_brd');
    if (yt === '3') tpl = tpl.replace('download_document_brd', 'download_document_yargitay_brd');
    const doldur = (ad, v) => { tpl = tpl.split(`{${ad}}`).join(encodeURIComponent(v)); };
    doldur('evrakId', e.evrakId); doldur('dosyaId', e.dosyaId || dosyaId || ''); doldur('yargiTuru', yt);
    const url = new URL(tpl, location.origin);
    if (url.origin !== location.origin) throw new Error('indirme adresi UYAP dışını gösteriyor');
    return url;
  }
  const NEDEN = {
    iptal: 'İndirme durduruldu.',
    engel: 'UYAP erişimi sınırladı. İndirme durduruldu.',
    oturum: 'UYAP oturumunuz kapanmış olabilir. İndirme durdu.',
    baglanti: 'Bağlantı kesildi ya da UYAP oturumunuz kapandı. İndirme durdu.',
    sayfa: 'UYAP art arda 3 kez evrak yerine sayfa göndermiş olabilir. İndirme durduruldu.',
    ardisik: 'Art arda 3 evrak alınamadı. UYAP\'ı yormamak için indirme durduruldu.',
    mesgul: 'UYAP yoğun olduğunu bildirdi. İndirme durduruldu; daha sonra yeniden deneyin.',
    boyut: 'Evraklar büyük olduğu için birden fazla ZIP\'e bölünüyor.'
  };
  const ONERI = {
    engel: 'Şimdi yeniden denemeyin. UYAP\'ın ekranında bir süre yazıyorsa o süreyi bekleyin.',
    oturum: 'Kalanlar için UYAP\'a yeniden giriş yapın, dosyayı açın ve eksik evrakları seçin.',
    baglanti: 'Kalanlar için UYAP\'a yeniden giriş yapın, dosyayı açın ve eksik evrakları seçin.',
    boyut: 'Sıradaki ZIP için aşağıdaki düğmeye basın.'
  };
  function devamYaz() {
    // Liste yenilendiyse eski kimlikler geçersiz olabilir; tahminle eşleştirmek yerine listeden seçtirilir
    const olur = !!kalan && !engelli && kalan.isler.every(is => evraklar.has(is.e.evrakId));
    $('#tektik-devam').hidden = !olur;
    if (olur) yaz('#tektik-devam', `Eksik ${kalan.isler.length} evrakı indir`);
  }
  function sonucGoster(satirlar, tamam, acil) {
    $('#tektik-durum').replaceChildren(...satirlar.filter(Boolean).map(t => { const p = document.createElement('p'); p.textContent = t; return p; }));
    $('#tektik-sonuc').classList.toggle('tamam', !!tamam);
    halYap('sonuc', '#tektik-durum');
    duyur(satirlar.filter(Boolean).join(' '), acil);
  }
  window.addEventListener('beforeunload', (e) => { if (iptalci) e.preventDefault(); });

  async function baslat(hazirla) {
    if (iptalci || engelli || !TektikTampon.onayli) return;
    const c = iptalci = new AbortController();
    try {
      // İki sekme aynı anda indirirse istekler arasındaki bekleme yarıya iner
      await navigator.locks.request('tektik-indirme', { ifAvailable: true }, async (kilit) => {
        if (!kilit) return sonucGoster(['Başka bir sekmede indirme sürüyor.', 'O indirme bitince yeniden deneyin.']);
        const is = await hazirla();
        if (is) await indir(is, c.signal);
      });
    } catch (err) {
      sonucGoster(['İndirme tamamlanamadı.', `${err.message}. Sayfayı yenileyip yeniden deneyin.`], false, true);
    } finally {
      iptalci = null;
      guncelle();
    }
  }
  function secilenleriIndir() {
    // Evraklar ve dosya bilgisi baştan sabitlenir: indirme sürerken liste değişebilir ya da başka dosya açılabilir
    const secilen = secilenler();
    const dosyaId = T.sonDosyaId || (secilen.find(e => e.dosyaId) || {}).dosyaId;
    const yargiTuru = T.sonYargiTuru || '1', baslik = T.zipAdi(dosyaId), listeEksik = T.eksikSayfalar.length;
    kalan = null;
    return baslat(async () => {
      const { tpl, delayMs } = await ayarlar();
      const hata = tektikSablonHatasi(tpl);
      if (hata) return void sonucGoster(['İndirme başlamadı.', `Ayarlardaki indirme adresi uygun değil: ${hata}. Ayarlar sayfasından düzeltin.`], false, true);
      return { baslik, bolum: 1, delayMs, listeEksik, isler: secilen.map((e, i) => ({
        e, grup: e.bagli ? e.grup : undefined, url: adres(tpl, e, dosyaId, e.yargiTuru || yargiTuru),
        // Sıra numarası her adı benzersiz yapar ve sonraki denemelerde değişmez
        ad: `${String(i + 1).padStart(3, '0')} - ${temiz(e.ad)}${e.tarih ? ' - ' + temiz(e.tarih) : ''}`
      })) };
    });
  }
  let teyitli = null;
  const secimImzasi = () => T.sonDosyaId + '|' + secilenler().map(e => e.evrakId).join();
  tik('#tektik-indir', () => {
    // Düğmeye basılana kadar ağaç değişmiş olabilir: son hali alınır, sayı değiştiyse kullanıcı yeniden bakar
    const once = secilenler().length;
    domTara();
    const n = secilenler().length;
    if (n !== once) return listeUyar(`Liste değişti: ${n} evrak seçili. Kontrol edip yeniden indirin.`);
    if (!n) return;
    if (n <= 100) return secilenleriIndir();
    yaz('#tektik-teyit-yazi', `${n} evrakın indirilmesi en az ${enAzSure(n)} sürer. Bu sürede sekmeyi kapatmayın, bu sekmede başka sayfaya geçmeyin ve bilgisayarı uyku moduna almayın. İstediğiniz an durdurabilirsiniz; inen evraklar kaydedilir.`);
    teyitli = secimImzasi();
    halYap('teyit', '#tektik-baslat');
  });
  // Teyit ekranı açıkken liste değiştiyse kullanıcı başka bir seçimi onaylamıştır
  tik('#tektik-baslat', () => {
    if (secimImzasi() === teyitli) return void secilenleriIndir();
    halYap('liste', '#tektik-hepsi');
    listeUyar('Liste değişti. Seçiminizi kontrol edip yeniden indirin.');
  });
  $('#tektik-vazgec').onclick = () => halYap('liste', '#tektik-indir');
  tik('#tektik-devam', () => { const k = kalan; if (k) baslat(async () => k); });
  $('#tektik-don').onclick = () => { halYap('liste', evraklar.size ? '#tektik-hepsi' : '#tektik-tara'); };
  $('#tektik-durdur').onclick = () => { if (iptalci) iptalci.abort(); };

  async function indir({ isler, baslik, bolum, delayMs, listeEksik }, signal) {
    const bas = Date.now(), n = isler.length;
    if (signal.aborted) return;
    let sonDuyuru = 0;
    $('#tektik-cubuk').max = n;
    halYap('iniyor', '#tektik-durdur');
    const s = await TektikMotor.calistir({
      isler, delayMs, signal, denetle,
      sakla: (is, res, bytes) => TektikZip.girdi(`${is.ad}.${uzanti(res, bytes)}`, bytes),
      ilerleme: (i) => {
        // İlk evrakta yalnız bekleme süresi, sonra ölçülen ortalama kullanılır
        const t = `İndiriliyor: ${i + 1} / ${n} · Yaklaşık ${sureYaz((n - i) * Math.max(delayMs, i ? (Date.now() - bas) / i : 0) / 1000)} kaldı.`;
        yaz('#tektik-ilerleme', t);
        $('#tektik-cubuk').value = i;
        if (Date.now() - sonDuyuru >= 10_000) { sonDuyuru = Date.now(); duyur(t); }
      }
    });
    if (s.durdu === 'engel') engelli = true;
    // Denenmeyenler öne alınır: hep hata veren evraklar kalanların önünü kesmesin
    const eksik = [...s.denenmeyen, ...s.hatali.map(h => h.is)];
    const saglam = s.inen.length - s.kontrol.length;
    const kalanYaz = (b) => { kalan = eksik.length && !['engel', 'oturum', 'baglanti'].includes(s.durdu) ? { isler: eksik, baslik, bolum: b, delayMs, listeEksik } : null; };
    if (!TektikTampon.onayli) return; // onay indirme sürerken geri alındı: inenler de bırakılır
    if (!s.inen.length) {
      kalanYaz(bolum);
      const h = s.hatali[0];
      return sonucGoster([NEDEN[s.durdu] || 'Hiçbir evrak indirilemedi.', 'Hiç evrak inmedi.', h && `İlk hata: ${h.neden}.${h.ozet ? ` UYAP'ın iletisi: "${h.ozet}"` : ''}`, ONERI[s.durdu]], false, s.durdu !== 'iptal');
    }
    const dosyalar = [...s.inen];
    const satir = (is) => `${is.ad}${is.e.no ? ` (evrak no: ${temiz(is.e.no)})` : ''}`;
    if (eksik.length || s.kontrol.length || listeEksik) dosyalar.push(TektikZip.girdi('_RAPOR.txt', new TextEncoder().encode('\ufeff' + [
      `${n} evraktan ${s.inen.length} tanesi bu ZIP'te.${s.durdu ? ' ' + NEDEN[s.durdu] : ''}`,
      ...(listeEksik ? ['', `LİSTE EKSİKTİ: UYAP'taki evrak listesinin ${listeEksik} sayfası açılmadığı için oradaki evraklar burada yok.`] : []),
      ...(s.kontrol.length ? ['', `Kontrol edilmesi gereken: ${s.kontrol.length}`, ...s.kontrol.map(h => `${satir(h.is)}: ${h.neden}`)] : []),
      ...(s.hatali.length ? ['', `İndirilemeyen: ${s.hatali.length}`, ...s.hatali.map(h => `${satir(h.is)}: ${h.neden}`)] : []),
      ...(s.denenmeyen.length ? ['', `Denenmeyen: ${s.denenmeyen.length}`, ...s.denenmeyen.map(satir)] : [])
    ].join('\r\n'))));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(TektikZip.build(dosyalar));
    a.download = `${temiz(baslik)} - evraklar${bolum > 1 ? ` - bölüm ${bolum}` : ''}${eksik.length ? ` - EKSİK ${eksik.length} evrak` : ''}${listeEksik ? ' - LİSTE EKSİK' : ''}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    kalanYaz(bolum + 1);
    sonucGoster([
      s.durdu ? NEDEN[s.durdu] : `${saglam} evrak ZIP olarak kaydedildi${eksik.length ? `, ${eksik.length} evrak indirilemedi` : ''}.`,
      s.durdu && `İnen ${saglam} evrak ZIP olarak kaydedildi. ${eksik.length} evrak eksik.`,
      s.kontrol.length && `${s.kontrol.length} dosyayı kontrol edin: evrak yerine UYAP'ın hata sayfası olabilir ya da dosya bozuk olabilir.`,
      dosyalar.length > s.inen.length && 'Ayrıntılar ZIP içindeki _RAPOR.txt dosyasında.',
      listeEksik && `Liste eksikti: UYAP'taki diğer ${listeEksik} sayfanın evrakları bu ZIP'te yok.`,
      ONERI[s.durdu]
    ], !s.durdu && !eksik.length && !s.kontrol.length && !listeEksik, ['engel', 'oturum', 'baglanti'].includes(s.durdu));
  }

  // ---- Başlangıç ----
  document.documentElement.appendChild(kok);
  // Sayfa sürekli değiştiği (saat vb.) için erteleme yerine en fazla 700 ms'de bir tara
  // Ek güvence: bazı tarayıcılarda gözlemci tetiklenmeyebildiği için sekme görünürken düzenli tara
  setInterval(() => {
    TektikTampon.baglan(); // document.open() pencere dinleyicilerini siler
    if (!kok.isConnected) document.documentElement.appendChild(kok); // sayfa kök öğeyi değiştirdiyse
    if (!document.hidden) domTara();
  }, 1500);
  let bekleyen = false;
  new MutationObserver(() => {
    if (bekleyen) return; // gölge ağaçtaki değişiklikler buraya ulaşmaz
    bekleyen = true;
    setTimeout(() => { bekleyen = false; domTara(); }, 700);
  }).observe(document, { childList: true, subtree: true });

  yanYaz(false);
  chrome.storage.local.get('yan').then(s => yanYaz(s.yan === 'sol')).catch(() => {});
  ayarlar().then(guncelle).catch(() => {});
  TektikTampon.dinle((ileti) => { T.yanitEkle(ileti.data, ileti.istek); guncelle(); });
  tik('#tektik-kabul', () => chrome.storage.local.set({ onay: { surum: TEKTIK_ONAY, tarih: new Date().toISOString() } })
    .catch(() => duyur('Onay kaydedilemedi. Sayfayı yenileyin.', true)));
  TektikTampon.onayDinle((onayli) => {
    if (onayli) {
      if (hal !== 'onay') return;
      halYap('liste', '#tektik-kapat');
      domTara();
    } else {
      if (iptalci) iptalci.abort();
      kalan = null;
      T.temizle();
      $('#tektik-durum').replaceChildren(); $('#tektik-liste').replaceChildren(); delete $('#tektik-liste').dataset.imza;
      halYap('onay', '#tektik-kabul');
    }
  });
})();
