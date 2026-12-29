# Chrome Web Store başvuru metinleri

Yükleme dosyası: `dist/TektikUYAP-1.1.0.zip` (oluşturmak için: `node scripts/paketle.mjs`)

> **Yayımlamadan önce (proje sahibi):** UYAP portallarının güncel sözleşmesi, otomatik veya yoğun kullanımda erişimi kısıtlama hakkı tanıyor olabilir. Mağazada yayımlamadan ve tanıtmadan önce bir hukukçuya danışın; sürümü gerçek UYAP'ta deneyin (REVIEW.md, canlı deneme listesi).

## Mağaza girişi
**Ad:** TektikUYAP
**Kategori:** Verimlilik (Productivity) → İş Akışı ve Planlama
**Dil:** Türkçe

**Kısa açıklama (≤132 karakter, `manifest.json` ile aynı):**
UYAP'ta açtığınız dosyanın seçtiğiniz evraklarını tek ZIP olarak indirin. Açık kaynak. Resmî UYAP uygulaması değildir.

**Ayrıntılı açıklama:**
TektikUYAP, Avukat, Bilirkişi ve Vatandaş UYAP portallarında açtığınız dosyanın evraklarını tek bir ZIP dosyasında toplar.

Bu eklenti bağımsız ve ücretsiz bir açık kaynak projesidir. UYAP veya T.C. Adalet Bakanlığı tarafından hazırlanmamış, onaylanmamış veya desteklenmemiştir.

Nasıl kullanılır?
• UYAP'a kendi hesabınızla giriş yapın. İlk kullanımda ⬇ düğmesini açıp bilgilendirmeyi onaylayın.
• Dosyayı açıp evrak listesini görüntüleyin.
• ⬇ düğmesini açın, istediğiniz evrakları seçin ve "ZIP olarak indir" düğmesine basın.

Dosyalar sıra numarası, evrak adı ve tarihle adlandırılır. Evraklar UYAP'ı yormamak için en az 3 saniye arayla, sırayla iner; 100 evrak yaklaşık 5 dakika sürer. İstediğiniz an durdurabilir, eksik kalanları sonra tamamlayabilirsiniz. Eksik evrak varsa ZIP'in adında ve içindeki raporda yazar.

Hangi verilere erişir?
Eklenti, UYAP sayfalarının içeriğini ve bu sayfaların aldığı yanıtları evrak listesini bulmak için okur. Seçtiğiniz evrakları kendi oturumunuzla UYAP'tan indirir. İşlem tarayıcınızda yapılır; geliştiriciye veri gönderilmez. Reklam ve izleme kodu yoktur. Siz onaylamadan sayfalar okunmaz. Ayarlarınız yalnızca cihazınızda saklanır.

Kullanmadan önce
• Yalnızca erişim ve örnek alma yetkiniz olan dosyalarda kullanın.
• UYAP, otomatik veya yoğun işlem yapan hesapların erişimini kısıtlayabilir. Portalın güncel kullanım koşullarını ve duyurularını okuyun.
• İnen ZIP şifreli değildir ve kişisel veri içerebilir. Ortak bilgisayarda kullanmayın.

Kaynak kod (MIT): https://github.com/tialkan/TektikUYAP

## Gizlilik sekmesi
**Tek amaç (Single purpose):**
Kullanıcının UYAP portalında açtığı dosyadan seçtiği evrakları tek bir ZIP dosyası olarak bilgisayarına indirmek.

**İzin gerekçeleri:**
- `storage`: Kullanıcının Ayarlar sayfasında belirlediği indirme adresi şablonlarını ve istekler arası bekleme süresini, bilgilendirme onayını ve düğmenin ekrandaki yerini saklamak için. Ayarlar cihazda tutulur; 1.0 sürümünün eşitlenen ayarları yalnızca taşımak ve sıfırlamak için okunur veya silinir. Evrak veya dosya içeriği saklanmaz.
- İçerik betikleri (`avukat`, `avukatbeta`, `bilirkisi` ve `vatandas.uyap.gov.tr`): Düğmeyi UYAP sayfasında göstermek, sayfadaki ve sayfanın aldığı yanıtlardaki evrak listesini okumak ve seçilen evrakları kullanıcının oturumuyla indirmek için. Eklenti başka sitelerde çalışmaz.
- Uzaktan kod (Remote code): **Hayır.** Tüm JavaScript paketin içindedir; dışarıdan kod yüklenmez.

**Veri kullanımı beyanı:**
Google, yalnızca cihazda işlenen verinin de beyan edilmesini ister. Bu yüzden "hiçbiri" seçilmez.

| Tür | İşaret | Gerekçe |
|---|---|---|
| Website content (web sitesi içeriği) | **Evet** | Sayfa metni, evrak listesi ve evrak içerikleri okunur. |
| User activity (kullanıcı etkinliği) | **Evet** (temkinli) | Form bu türe ağ izlemeyi örnek veriyor; `hook.js` sayfanın fetch/XHR yanıtlarını ve evrak listesi isteğinin dosya kimliği, sayfa numarası ve alan adlarını okur. Tıklama veya tuş kaydı yapılmaz. |
| Personally identifiable information, Health, Financial, Personal communications | **Açık karar** (öneri: Hayır, düşük güven) | Evraklar bunları içerebilir, ancak eklenti bunları ayrı veri türü olarak aramaz veya ayıklamaz. Bu durum gizlilik metninde ve inceleme notunda açıkça yazılıdır. İncelemeci aksini isterse işaretlenir. |
| Authentication information | Hayır | Parola, PIN veya çerez değeri okunmaz. |
| Location, Web history | Hayır | Okunmaz. |

Üç onay kutusunun üçü de işaretlenir: veriler satılmaz; tek amaç dışında kullanılmaz veya aktarılmaz; kredi değerlendirmesi için kullanılmaz.

Tür adları Google'ın yardım sayfasındaki ekran görüntüsünden alınmıştır. Göndermeden önce canlı formla karşılaştırın.

**Gizlilik politikası URL'si:**
https://github.com/tialkan/TektikUYAP/blob/main/PRIVACY.md

## Görseller (`store/assets/`)
- Mağaza simgesi 128×128: `icons/icon128.png`
- Ekran görüntüleri 1280×800 (tüm veriler kurgusal): `screenshot-1.png`, `screenshot-2.png`
- Küçük tanıtım görseli 440×280 (isteğe bağlı): `promo-440x280.png`
- Büyük tanıtım görseli 1400×560 (isteğe bağlı): `marquee-1400x560.png`
- Simgeleri ve tanıtım görsellerini yeniden üretmek için: `python3 store/make_assets.py` (macOS ve Pillow gerekir; ekran görüntülerini üretmez)

- Tanıtım görsellerindeki "Geliştiriciye veri göndermez" ibaresi, veri beyanıyla uyumludur; "veri toplamaz" yazmayın.

⚠ Yeni ekran görüntülerinde gerçek taraf adı, T.C. kimlik no, dosya no gibi kişisel verileri değiştirin.

## İnceleme notu (Reviewer notes)
Test hesabı sağlanamıyor: UYAP portallarına giriş, gerçek kişiye ait e-imza veya e-Devlet kimliği gerektirir ve portal gerçek dava verisi içerir. Eklenti yalnızca avukat, avukatbeta, bilirkisi ve vatandas.uyap.gov.tr üzerinde çalışır. Kullanıcı ilk açılıştaki bilgilendirmeyi onaylamadan sayfa ve yanıtlar okunmaz. Evrak listesini bulmak için sayfa içeriğini ve sayfanın fetch/XHR yanıtlarını tarayıcı içinde okur; geliştiriciye veri göndermez. İndirilen evraklar kişisel veri içerebilir; eklenti bunları ayıklamaz. Kaynak kod: https://github.com/tialkan/TektikUYAP
