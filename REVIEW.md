# TektikUYAP kod incelemesi

Tarih: 22 Aralık 2026 · İncelenen sürüm: 1.0.3 · Satır numaraları bu sürüme aittir.

**Yöntem.** Bulgular üç bağımsız alt ajana çürütülmek üzere verildi (içerik betiği, kanca/ayarlar, belgeler/mağaza). Düzeltmeler, eklenti gerçek Chrome'a yüklenip yerel bir sahte UYAP sunucusuna karşı eski ve yeni sürümde denenerek kontrol edildi.

**Sınır.** Hiçbir şey gerçek UYAP'ta denenmedi. UYAP'ın gerçek yanıt biçimine bağlı konular bu yüzden düzeltilmedi, 2. bölüme yazıldı.

**Sürüm.** Sürüm numarası artırılmadı, `dist/` yeniden üretilmedi. `dist/TektikUYAP-1.0.3.zip` bu düzeltmeleri içermez.

## 1. Düzeltilenler

"Chrome": eski sürümde hata, yeni sürümde düzelme Chrome'da görüldü. "İnceleme": kod okunarak ya da alt ajanın Node denemesiyle doğrulandı.

### Yanlış veya kayıp evrak

| Yer | Sorun | Kontrol |
|---|---|---|
| `content.js:184-236` | İndirme sürerken liste temizlenir ya da başka dosya açılırsa işlem yarıda kalıyor, düğme kilitleniyor, inenler kayboluyordu. Seçim artık baştan sabitleniyor. | Chrome |
| `content.js:202,231` | İndirme sırasında başka dosya açılırsa ZIP o dosyanın adını alıyordu. | Chrome (yeni sürüm), Node (eski sürüm) |
| `content.js:27,47-49` | İkinci dosyada ad kayboluyor ("UYAP Dosya …"), gönderen birimin adı dosya adının yerine geçebiliyordu. Adlar artık dosya kimliğine göre tutuluyor. | Chrome (tahmini yanıt biçimleriyle) |
| `content.js:19,195` | Danıştay dosyasından sonra açılan dosyanın evrakları Danıştay servisinden isteniyordu. | Chrome |
| `content.js:166` | `filename="100% rapor.pdf"` gibi bir başlıkta başarıyla inen evrak atılıyordu. | Chrome |
| `content.js:166` | `Rapor 21.11.2026` dosyası `.2026` uzantısı alıyordu; `.uyap` da artık uzantı sayılmıyor. | Chrome |
| `content.js:207-216` | Boş yanıt, JSON hata iletisi ve yorum/boşlukla başlayan HTML sayfası evrak diye kaydediliyordu. | Chrome |
| `content.js:58,101` | `id="evrakId" class="x"` gibi öğeler sahte evrak üretiyordu. | Chrome |
| `content.js:58-59` | Adreste kodlanmış kimlik (`abc%2Bdef%3D`) `%` işaretinde kesiliyordu. | Chrome |
| `content.js:59,104` | `{dosyaId: dosyaId}` yazımındaki değişken adı kimlik sanılıp liste siliniyordu. | İnceleme |
| `content.js:77-83` | Adında "Son 2 evrak…" geçen gerçek evrak, kopya klasör sanılıp atlanıyordu. | Chrome |
| `options.html:5`, `options.js` | Ayarlar, ağ sekmesindeki adresi olduğu gibi yapıştırmayı söylüyordu. Bu durumda her satır için aynı evrak iniyor, sonuç "Tamamlandı" görünüyordu. Artık `{evrakId}` içermeyen şablon kaydedilmiyor ve indirmede kullanılmıyor. | Chrome |
| `options.js:10` | Kaydet, varsayılan şablonları da saklıyordu. 1.0.0'da kaydedenler `yargiTuru` içermeyen eski adreste kalıyordu. Yalnız farklar saklanıyor, 1.0.0 varsayılanı tanınıp güncelleniyor. | Chrome |

### Performans

| Yer | Sorun | Kontrol |
|---|---|---|
| `content.js:131,242-247` | Sayaç güncellemesi gözlemciyi tetikliyor, sayfa boştayken bile 700 ms'de bir tam tarama yapılıyordu (6 saniyede 48 değişiklik, şimdi 0). 1,5 saniyelik düzenli tarama bilerek korundu. | Chrome |
| `content.js:38,135` | Liste, bulunan her evrak için baştan çiziliyordu. Artık tarama başına bir kez çiziliyor. | İnceleme |
| `content.js:220` | Son evraktan sonra gereksiz bekleme vardı. | İnceleme |
| `hook.js:20` | PDF, resim, ses, video, yazı tipi, CSS ve ZIP yanıtları boşuna metne çevriliyordu. | İnceleme |
| `hook.js:27` | Yeniden kullanılan XHR nesnesi aynı yanıtı birden çok kez gönderiyordu (3 istek için 6 ileti, şimdi 3). | Chrome |

### Arayüz ve ayarlar

| Yer | Sorun | Kontrol |
|---|---|---|
| `content.js:140` | "Tümü" kapalıyken listeyi temizleyince ilk evrak işaretli geliyordu. | Chrome |
| `options.js` | Boş bekleme süresi 0, eksi değer olduğu gibi saklanıyordu. | Chrome |
| `options.js` | Ayarlar yüklenmeden Kaydet'e basılırsa boş değerler saklanıyordu. | Eski hata Chrome'da görüldü; düğmeler artık yükleme bitene kadar kapalı |
| `options.js`, `options.html` | Sıfırlama ve kayıt hatası bildirilmiyordu, etiketler alanlara bağlı değildi. | Sıfırlama: Chrome; diğerleri: inceleme |
| `popup.html:8` | Düğme adı panelle aynı değildi. | İnceleme |

### Gereksiz kod, belgeler

- Ölü kod kaldırıldı: ad çakışması döngüsü (`content.js:191,214-215`), okunmayan `url`/`__tektikUrl` (`hook.js`), kullanılmayan `ImageFilter` (`make_assets.py`).
- `manifest.json`: pakete giren ama tanımlı olmayan `icon32.png` eklendi.
- `README.md`: `yargiTuru`, Danıştay/Yargıtay adresleri, PNG, hiç evrak inmezse ne olacağı ve arşivi açma adımı eklendi.
- `store/WEBSTORE.md`: "sizin hazırlamanız gerekenler" bölümü güncellendi. `zip` komutu temiz kopyada hata veriyor, eski dosyaları ve `.DS_Store`'u pakette bırakıyordu.
- `content.js` yorumlarındaki mahkeme adı ve esas numarası örnek adla değiştirildi (bkz. K1).

## 2. Sizin kararınızı bekleyenler

### Önce bakılması gerekenler

| No | Konu | Öneri |
|---|---|---|
| K1 | **Kişisel veri.** Eski kod yorumlarındaki dosya bilgisi git geçmişinden temizlendi. 1.0.3 paketi bu bilgiyi içerir. | Paket yenilenmeli, eski ZIP dağıtılmamalı. |
| K2 | **Ekran görüntüsü.** `screenshot-1.png` gerçek bir oturumdan düzenlenmiş gibi duruyor. Okunabilir ad ya da kimlik no bulunmadı; dosya satırları, roller, tarihler ve saatler gerçek kalmış olabilir. | Bu değerlerin kurgusal olduğunu doğrulayın. |
| K3 | **Mağaza veri beyanı.** `WEBSTORE.md:35` "hiçbir veri türü işaretlenmez" diyor. [Google'ın SSS'si](https://developer.chrome.com/docs/webstore/program-policies/user-data-faq) yerel işlemeyi de beyan kapsamında sayıyor. | Formdaki "web sitesi içeriği" türünü değerlendirin; aynı SSS bir "Limited Use" beyanı da istiyor. |
| K4 | **Gizlilik metni.** `PRIVACY.md:8` "saklanmaz, işlenmez" diyor, 11-12. satırlar işlendiğini anlatıyor. 13. satır `storage.sync` eşitlemesini anmıyor. `WEBSTORE.md:21` "hiçbir sunucuya" yerine "UYAP dışında hiçbir sunucuya" demeli. | Metni düzeltin ya da ayarları `storage.local`'e taşıyın. |

### UYAP'ın gerçek yanıtını görmeyi gerektirenler

| No | Yer | Konu |
|---|---|---|
| K5 | `content.js:27` | Yanıtta `dosyaId` yoksa yeni dosyanın evrakları eskisine karışır ve eski `dosyaId` ile istenir. |
| K6 | `content.js:27` | Başka dosyanın evrakını anan her yanıt açık listeyi siler. Ağaç yeniden taranınca işareti kaldırılmış kutular işaretli döner. |
| K7 | `content.js:63-97` | Evrak ağacı sayfalıysa yalnız gezilen sayfalar toplanır, kullanıcı uyarılmaz. |
| K8 | `content.js:84-86` | "Tüm Evraklar" var ama içi yüklenmemişse "Son 20" de atlanır, sayaç 0 kalır. |
| K9 | `content.js:65-70` | Sayfada iki ağaç varsa son betiğin `dosyaId`'si ve başlığı hepsine uygulanır. |
| K10 | `content.js:35` | "İndir" gibi bir bağlantı metni, yanıttan gelen düzgün evrak adını ezer. |
| K11 | `content.js:12-13,49` | Ad nesne ya da kod, tarih sayı olarak gelirse adda öyle görünür. Üst düzeydeki `yargiTuru` okunmaz. |
| K12 | `content.js:24` | JSON'daki `%` veya `:` içeren kimlikler sessizce atlanır. |
| K13 | `hook.js:11` | İçinde "evrak" geçmeyen yanıtlar elenir; yalnız dosya adını taşıyan yanıt bu yüzden kaçabilir. |
| K14 | `content.js:58` | Tek öznitelik içindeki sahte kimlikler sürüyor: `class="evrakId active"` → `active`, `{evrakId:this.id}` → `this.id`. Gizli `name="evrakId" value="55"` alanından ise kimlik alınmıyor (eskiden hatalı `value=55` alınıyordu). |
| K15 | `content.js:207-216` | `text/html` türündeki her yanıt reddedilsin mi? UYAP gerçek evrakı bu türle gönderiyorsa evrak kaybolur. |

### Mimari ve kapsam

| No | Yer | Konu |
|---|---|---|
| K16 | `hook-loader.js`, `manifest.json` | Sayfanın ilk yanıtları kaçabiliyor (Chrome'da görüldü). `"world": "MAIN"` denemede sorunu giderdi ve `hook-loader.js` ile `web_accessible_resources`'ı gereksiz kıldı. Yine de `content.js` geç yüklendiği için tam çözüm değil: ayrıca ara bellek ve `minimum_chrome_version: 111` gerekir. |
| K17 | `manifest.json:13-22` | Kanca tüm çerçevelerde çalışıyor ama alt çerçevede yakalanan veri kimseye ulaşmıyor. Kapatılmalı ya da üst çerçeveye iletilmeli. |
| K18 | `manifest.json:9-11` | `host_permissions` bugünkü kod için gereksiz görünüyor. Kaldırılırsa `WEBSTORE.md:32` de değişmeli. |
| K19 | `defaults.js:17` | Düğme her `*.uyap.gov.tr` adresinde çıkıyor, tanınmayan adres "avukat" sayılıyor. |
| K20 | `options.js` | Şablona başka bir sitenin adresi yazılabiliyor; kimlikler oraya gider. `*.uyap.gov.tr` ile sınırlansın mı? |
| K21 | `content.js:157` | "Listeyi temizle"den sonra ağaçtaki evraklar en geç 1,5 saniyede geri geliyor. |
| K22 | `content.js:184-236` | İptal, zaman aşımı ve yeniden deneme yok. Yanıt vermeyen istek indirmeyi süresiz bekletir. |
| K23 | `zip.js`, `content.js:169` | Tüm evraklar bellekte tutuluyor, 4 GB üstü desteklenmiyor. Adı bildirilmeyen `docx` `.udf` sayılıyor. |
| K24 | `hook.js:20` | Sayfanın iptal ettiği uzun `fetch` akışları arka planda sonuna kadar okunuyor. |

### Küçük işler

| No | Yer | Konu |
|---|---|---|
| K25 | `store/assets/logo-512.png` | Üreten betik dışında kullanan yok; silinebilir. |
| K26 | `WEBSTORE.md:11` | Kısa açıklama manifest'tekinden farklı. Mağaza büyük olasılıkla manifest'tekini gösteriyor. |
| K27 | `icons/icon128.png` | Google 96×96 çizim ve 16 piksel boşluk öneriyor, simge tüm alanı dolduruyor. |
| K28 | `make_assets.py` | Yalnız macOS yazı tipleriyle çalışıyor. |
| K29 | depo | Otomatik test yok. |
| K30 | sürüm | Yayın için `manifest.json` ve `WEBSTORE.md:3` 1.0.4 yapılıp paket yeniden üretilmeli. |

## 3. Yayından önce gerçek UYAP'ta denenecekler

1. Vatandaş: bir dosya açın; sayaç, evrak adları ve ZIP adı doğru mu?
2. Aynı sekmede ikinci bir dosya açıp indirin; ZIP ikinci dosyanın adını taşıyor mu, evraklar yalnız ona mı ait?
3. Avukat ve Bilirkişi: birer dosya indirin.
4. Bir Danıştay ya da Yargıtay dosyası, ardından normal bir mahkeme dosyası indirin.
