// TektikUYAP — açık dosyanın evraklarını toplar ve tek ZIP olarak indirir.
// Tüm işlemler kullanıcının tarayıcısında, kendi UYAP oturumuyla yapılır; veri UYAP dışında hiçbir sunucuya gönderilmez.
(() => {
  const portal = tektikPortal(location.hostname);
  const evraklar = new Map(); // evrakId -> {evrakId, dosyaId, ad, tarih}
  let sonDosyaId = null;
  // Dosya adları kimliğe göre tutulur; böylece ZIP, o sırada açılan başka bir dosyanın adını almaz.
  const dosyaAdlari = new Map(); // dosyaId -> {baslik, kesin: {no, birim}, zayif: {no, birim}}
  let dosyaAdi = null; // dosyaId'si bilinmeyen yanıttan gelen ad (son çare)
  let dosyaBasligi = null; // dosyaId'si bilinmeyen evrak ağacının ekrandaki başlığı

  const ID_KEYS = ['evrakId', 'evrakID', 'evrak_id', 'evrakid'];
  const DOSYA_KEYS = ['dosyaId', 'dosyaID', 'dosya_id', 'dosyaid'];
  const AD_KEYS = ['evrakTuru', 'evrakTuruAciklama', 'aciklama', 'evrakAdi', 'turu', 'name', 'isim', 'text', 'tur'];
  const TARIH_KEYS = ['onayTarihi', 'sistemeGonderildigiTarih', 'evrakTarihi', 'tarih', 'olusturmaTarihi'];
  const NO_KEYS = ['dosyaNo', 'dosyaNumarasi', 'esasNo'];
  const BIRIM_KEYS = ['birimAdi', 'mahkemeAdi', 'yerelBirimAd'];

  const pick = (o, keys) => { for (const k of keys) if (o[k] != null && o[k] !== '') return o[k]; };

  let sonYargiTuru = null;
  const tirnaksiz = (v) => String(v).trim().replace(/^["']+|["']+$/g, '');
  const adMetni = ({ no, birim }) => [birim, no].filter(Boolean).join(' ');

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
  function zipAdi(dosyaId) {
    // Evraklarda dosyaId yoksa ve tek bir dosya görüldüyse ad ona aittir
    const k = dosyaId ? dosyaAdlari.get(dosyaId) : dosyaAdlari.size === 1 && [...dosyaAdlari.values()][0];
    return (k && k.baslik) || dosyaBasligi || (k && adMetni({ ...k.zayif, ...k.kesin })) || dosyaAdi || 'UYAP Dosya ' + (dosyaId || '');
  }

  function ekle(evrakId, dosyaId, ad, tarih, yargiTuru) {
    evrakId = tirnaksiz(evrakId);
    if (!/^[\w\-=+/@.]{3,}$/.test(evrakId)) return;
    if (dosyaId) dosyaId = tirnaksiz(dosyaId);
    // Başka bir dosya açıldıysa eski dosyanın evraklarını listeden çıkar
    if (dosyaId && sonDosyaId && dosyaId !== sonDosyaId) { evraklar.clear(); dosyaAdi = dosyaBasligi = sonYargiTuru = null; }
    if (dosyaId) sonDosyaId = dosyaId;
    if (yargiTuru) sonYargiTuru = String(yargiTuru);
    const eski = evraklar.get(evrakId) || {};
    evraklar.set(evrakId, {
      evrakId,
      dosyaId: dosyaId || eski.dosyaId,
      yargiTuru: yargiTuru ? String(yargiTuru) : eski.yargiTuru,
      ad: ad || eski.ad || 'evrak',
      tarih: tarih || eski.tarih || ''
    });
  }

  // 1) Ağ yanıtlarından toplama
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
    if (id != null && typeof id !== 'object') ekle(id, d, pick(node, AD_KEYS), pick(node, TARIH_KEYS), node.yargiTuru);
    for (const v of Object.values(node)) if (v && typeof v === 'object') gez(v, d, yanit, derinlik + 1);
  }
  window.addEventListener('message', (e) => {
    if (e.source !== window || !e.data || e.data.__tektik !== true) return;
    const yanit = { dosyalar: new Set(), adsiz: null };
    gez(e.data.data, null, yanit);
    if (yanit.adsiz) {
      if (yanit.dosyalar.size === 1) adYaz([...yanit.dosyalar][0], yanit.adsiz.no, yanit.adsiz.birim, false);
      else dosyaAdi = adMetni(yanit.adsiz);
    }
    guncelle();
  });

  // 2) Sayfadaki öğelerden toplama (ağaç düğümleri, bağlantılar, onclick)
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
  // Vatandaş/Bilirkişi portalı: evrak ağacı (span.file[evrak_id]); dosyaId ve yargı türü
  // ağacın yanındaki satır içi betikte downloadDoc($(this).attr('evrak_id'), '"<dosyaId>"', '<yargiTuru>') olarak bulunur.
  const RE_DL = /downloadDoc\(\s*\$\(this\)\.attr\(['"]evrak_id['"]\)\s*,\s*['"]+([^'"]+)['"]+\s*,\s*['"](\w+)['"]/;
  function agacTara() {
    const dugumler = document.querySelectorAll('[evrak_id]');
    if (!dugumler.length) return false;
    let dosyaId = null, yargiTuru = null;
    for (const sc of document.scripts) {
      const m = !sc.src && sc.textContent.match(RE_DL);
      if (m) { dosyaId = m[1]; yargiTuru = m[2]; }
    }
    // Dosya başlığı: "2026/1 - Örnek Asliye Ceza Mahkemesi - Talimat Dosyası" biçimindeki görünür başlık
    const baslik = [...document.querySelectorAll('.modal-title, h4, .caption')]
      .map(b => ({ b, t: b.textContent.trim().replace(/\s+/g, ' ') }))
      .find(({ b, t }) => b.getClientRects().length && t.length < 200 && /^\d{4}\/\d+\s*-/.test(t));
    // Başlık görünmüyorsa son bilinen kalır; görünüyorsa her taramada yenilenir (geç güncellenen başlık düzelir)
    if (dosyaId) { if (baslik) adKaydi(dosyaId).baslik = baslik.t; }
    else dosyaBasligi = baslik ? baslik.t : null;
    // "Dosyaya Eklenen Son 20 Evrak" klasörü "Tüm Evraklar"ın kopyasıdır; tekrar indirmemek için atlanır
    const kopyaKlasor = (el) => {
      for (let li = el.closest('li'); li; li = li.parentElement && li.parentElement.closest('li')) {
        const k = li.querySelector(':scope > span.folder, :scope > span');
        if (k && !k.hasAttribute('evrak_id') && /son\s*\d+\s*evrak/i.test(k.textContent)) return true;
      }
      return false;
    };
    const tumuVar = [...document.querySelectorAll('span.folder')].some(f => /t[üu]m evraklar/i.test(f.textContent));
    dugumler.forEach(el => {
      if (tumuVar && kopyaKlasor(el)) return;
      const li = el.closest('li');
      const ad = (li && li.getAttribute('data-sid')) || el.textContent;
      const parca = String(ad || '').trim().replace(/\s+/g, ' ');
      const t = parca.match(/(\d{2}\/\d{2}\/\d{4})$/);
      ekle(el.getAttribute('evrak_id'), dosyaId, t ? parca.slice(0, -t[1].length).trim() : parca.slice(0, 80), t ? t[1] : '', yargiTuru);
    });
    // Ağaç bulunduysa, dosyaya bağlanamayan (genel taramadan gelen) kayıtları at
    if (dosyaId) for (const [k, v] of evraklar) if (!v.dosyaId) evraklar.delete(k);
    guncelle();
    return true;
  }
  function domTara() {
    if (agacTara()) return;
    document.querySelectorAll('[data-evrak-id],[evrakid],[data-evrakid],a[href*="evrakId" i],[onclick*="evrak" i],[id*="evrak" i]').forEach(el => {
      const attrs = Array.from(el.attributes).map(a => `${a.name}=${a.value}`);
      const id = kimlikBul(attrs, RE) || el.dataset.evrakId;
      if (!id) return;
      const ad = (el.getAttribute('title') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 80);
      ekle(id, kimlikBul(attrs, RE_D), ad);
    });
    guncelle();
  }

  // Arayüz
  const kok = document.createElement('div');
  kok.id = 'tektik-root';
  kok.innerHTML = `
    <button id="tektik-fab" title="TektikUYAP: Evrakları indir">⬇ <span id="tektik-sayi">0</span></button>
    <div id="tektik-panel" hidden>
      <div class="tk-bas"><b>TektikUYAP</b><button id="tektik-kapat" aria-label="Kapat">×</button></div>
      <p class="tk-ipucu">Dosyayı UYAP'ta açın ve evrak listesini görüntüleyin. Bulunan evraklar burada listelenir.</p>
      <div class="tk-arac">
        <label><input type="checkbox" id="tektik-hepsi" checked> Tümü</label>
        <button id="tektik-tara">Sayfayı tara</button>
        <button id="tektik-temizle">Listeyi temizle</button>
      </div>
      <ul id="tektik-liste"></ul>
      <button id="tektik-indir" class="tk-ana">Seçilenleri ZIP olarak indir</button>
      <div id="tektik-durum"></div>
    </div>`;
  document.documentElement.appendChild(kok);
  const $ = (s) => kok.querySelector(s);

  function guncelle() {
    const sayi = $('#tektik-sayi');
    if (sayi.textContent !== String(evraklar.size)) sayi.textContent = evraklar.size;
    if ($('#tektik-panel').hidden) return;
    const ul = $('#tektik-liste');
    // Liste değişmediyse yeniden çizme (kullanıcının işaretlemeleri korunur)
    const imza = [...evraklar.values()].map(e => [e.evrakId, e.ad, e.tarih].join('~')).join('|');
    if (ul.dataset.imza === imza) return;
    const oncekiler = new Set([...ul.querySelectorAll('input')].map(i => i.value));
    ul.dataset.imza = imza;
    const secili = new Set([...ul.querySelectorAll('input:checked')].map(i => i.value));
    ul.innerHTML = '';
    for (const e of evraklar.values()) {
      const li = document.createElement('li');
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.value = e.evrakId;
      cb.checked = secili.has(e.evrakId) || (!oncekiler.has(e.evrakId) && $('#tektik-hepsi').checked);
      const sp = document.createElement('span');
      sp.textContent = `${e.ad}${e.tarih ? ' — ' + e.tarih : ''}`;
      li.append(cb, sp);
      ul.appendChild(li);
    }
  }

  $('#tektik-fab').onclick = () => { domTara(); $('#tektik-panel').hidden = !$('#tektik-panel').hidden; guncelle(); };
  $('#tektik-kapat').onclick = () => { $('#tektik-panel').hidden = true; };
  $('#tektik-tara').onclick = () => { domTara(); guncelle(); };
  $('#tektik-temizle').onclick = () => { evraklar.clear(); dosyaAdi = dosyaBasligi = null; const ul = $('#tektik-liste'); ul.innerHTML = ''; delete ul.dataset.imza; guncelle(); };
  $('#tektik-hepsi').onchange = (e) => $('#tektik-liste').querySelectorAll('input').forEach(i => (i.checked = e.target.checked));

  const durum = (t) => ($('#tektik-durum').textContent = t);
  const temiz = (s) => String(s).replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_').replace(/\s+/g, ' ').trim().slice(0, 120) || 'evrak';

  function uzanti(res, bytes) {
    const cd = res.headers.get('content-disposition') || '';
    const m = cd.match(/filename\*?=(?:UTF-8'')?["']?([^"';]+)/i);
    if (m) {
      let ad = m[1].trim();
      try { ad = decodeURIComponent(ad); } catch (_) {} // "100% rapor.pdf" kodlanmış değildir
      const x = (ad.match(/\.(\w{2,5})$/) || [])[1];
      // "Rapor 21.11.2026" ve "download_document_brd.uyap" gerçek uzantı değildir
      if (x && /[a-z]/i.test(x) && !/^uyap$/i.test(x)) return x.toLowerCase();
    }
    const h = String.fromCharCode(...bytes.slice(0, 5));
    if (h.startsWith('%PDF')) return 'pdf';
    if (h.startsWith('PK')) return 'udf'; // UYAP UDF belgeleri ZIP tabanlıdır
    if (bytes[0] === 0xff && bytes[1] === 0xd8) return 'jpg';
    if (h.startsWith('\x89PNG')) return 'png';
    if (h.startsWith('II*') || h.startsWith('MM')) return 'tif';
    const ct = res.headers.get('content-type') || '';
    if (/udf|octet/.test(ct)) return 'udf';
    if (/xml/.test(ct)) return 'xml';
    return 'bin';
  }

  // Evrak yerine dönen hata yanıtını tanır; evraksa null döner
  function hataYaniti(bytes) {
    if (!bytes.length) return 'boş yanıt döndü';
    const bas = new TextDecoder().decode(bytes.slice(0, 4096)).replace(/^(\s+|<\?xml[^>]*>|<!--[\s\S]*?-->)+/, '');
    if (/^<(!doctype\s+html|html|head|body|script)\b/i.test(bas)) return 'evrak yerine sayfa döndü (oturum süresi dolmuş ya da adres şablonu hatalı olabilir)';
    if (/^[{[]/.test(bas) && bytes.length < 100_000) {
      try { JSON.parse(new TextDecoder().decode(bytes)); return 'evrak yerine hata iletisi döndü: ' + bas.slice(0, 200); } catch (_) {} // RTF de { ile başlar
    }
    return null;
  }

  async function ayarlar() {
    const s = await chrome.storage.sync.get({ templates: TEKTIK_DEFAULTS.templates, delayMs: TEKTIK_DEFAULTS.delayMs });
    return { tpl: tektikSablon(s.templates, portal), delayMs: Number(s.delayMs) || 0 };
  }

  $('#tektik-indir').onclick = async () => {
    // Evraklar ve dosya bilgisi baştan sabitlenir: indirme sürerken liste değişebilir ya da başka dosya açılabilir
    const secilen = [...$('#tektik-liste').querySelectorAll('input:checked')].map(i => evraklar.get(i.value)).filter(Boolean);
    if (!secilen.length) return durum('Seçili evrak yok.');
    const dosyaId = (secilen.find(e => e.dosyaId) || {}).dosyaId || sonDosyaId;
    const yargiTuru = sonYargiTuru || '1';
    const zipBasligi = zipAdi(dosyaId);
    const btn = $('#tektik-indir');
    btn.disabled = true;
    try {
      await indir(secilen, dosyaId, yargiTuru, zipBasligi);
    } catch (err) {
      durum(`İndirme tamamlanamadı: ${err.message}. Sayfayı yenileyip yeniden deneyin.`);
    } finally {
      btn.disabled = false;
    }
  };

  async function indir(secilen, dosyaId, yargiTuru, zipBasligi) {
    const { tpl, delayMs } = await ayarlar();
    if (!tpl.includes('{evrakId}')) return durum('Ayarlardaki adres şablonunda {evrakId} yok; bu şablonla hep aynı evrak iner. Ayarlar sayfasından düzeltin.');
    const dosyalar = [], hatalar = [];
    for (let i = 0; i < secilen.length; i++) {
      const e = secilen[i];
      durum(`İndiriliyor ${i + 1}/${secilen.length}: ${e.ad}`);
      try {
        const yt = e.yargiTuru || yargiTuru;
        let adres = tpl;
        // UYAP, Danıştay (2) ve Yargıtay (3) evrakları için ayrı indirme servisleri kullanır
        if (yt === '2') adres = adres.replace('download_document_brd', 'download_document_danistay_brd');
        if (yt === '3') adres = adres.replace('download_document_brd', 'download_document_yargitay_brd');
        const url = new URL(
          adres.replace('{evrakId}', encodeURIComponent(e.evrakId))
            .replace('{dosyaId}', encodeURIComponent(e.dosyaId || dosyaId || ''))
            .replace('{yargiTuru}', encodeURIComponent(yt)),
          location.origin
        );
        const res = await fetch(url, { credentials: 'include' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const bytes = new Uint8Array(await res.arrayBuffer());
        const hata = hataYaniti(bytes);
        if (hata) throw new Error(hata);
        // Sıra numarası her adı benzersiz yapar
        const ad = `${String(i + 1).padStart(3, '0')} - ${temiz(e.ad)}${e.tarih ? ' - ' + temiz(e.tarih) : ''}`;
        dosyalar.push({ name: `${ad}.${uzanti(res, bytes)}`, data: bytes });
      } catch (err) {
        hatalar.push(`${e.ad} (${e.evrakId}): ${err.message}`);
      }
      if (delayMs && i < secilen.length - 1) await new Promise(r => setTimeout(r, delayMs));
    }
    if (!dosyalar.length) return durum(`Hiçbir evrak indirilemedi. İlk hata: ${hatalar[0] || '-'}. Ayarlar'dan adres şablonunu kontrol edin.`);
    const basarili = dosyalar.length;
    if (hatalar.length) dosyalar.push({ name: '_HATALAR.txt', data: new TextEncoder().encode(hatalar.join('\r\n')) });
    const zip = TektikZip.build(dosyalar);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(zip);
    a.download = `${temiz(zipBasligi)} - evraklar.zip`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
    durum(`Tamamlandı: ${basarili} evrak indirildi${hatalar.length ? `, ${hatalar.length} hata (_HATALAR.txt)` : ''}.`);
  }

  // Sayfa sürekli değiştiği (saat vb.) için erteleme yerine en fazla 700 ms'de bir tara
  // Ek güvence: bazı tarayıcılarda gözlemci tetiklenmeyebildiği için sekme görünürken düzenli tara
  setInterval(() => { if (!document.hidden) domTara(); }, 1500);
  let bekleyen = false;
  new MutationObserver((degisimler) => {
    // Eklentinin kendi panelindeki değişiklikler taramayı tetiklemez (yoksa tarama kendini sonsuza dek yineler)
    if (bekleyen || degisimler.every(d => kok.contains(d.target))) return;
    bekleyen = true;
    setTimeout(() => { bekleyen = false; domTara(); }, 700);
  })
    .observe(document.documentElement, { childList: true, subtree: true });
  domTara();
})();
