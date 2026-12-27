# TektikUYAP inceleme raporu

Tarih: 27 Aralık 2026 · Sürüm: 1.1.0 (yayımlanmadı). 1.0.3 incelemesinin tam metni bu dosyanın git geçmişindedir.

**Yöntem.** Sekiz uzman ajan (UYAP protokolü, güvenlik, Chrome eklenti mimarisi, indirme, UX, erişilebilirlik, hukuk/gizlilik, test) araştırma yapıp prototip hazırladı. Dördü ortak tasarımı tartıştı. Bitmiş kodu üç uzman ve projeyi ilk kez gören bir incelemeci denetledi; tekrarladıkları hatalar düzeltildi ve çoğuna kalıcı test yazıldı.

**Sınır.** Hiçbir şey gerçek UYAP'ta denenmedi. UYAP'ın yanıt biçimleri herkese açık projelerden derlendi. Testler yerel, sahte bir sunucu kullanır. Ekran okuyucuyla deneme yapılmadı, GitHub iş akışı henüz çalıştırılmadı.

## 1. 1.1.0'da değişenler

| Alan | Değişiklik |
|---|---|
| Onay | İlk kullanımda bilgilendirme gösterilir. Kabul edilmeden yanıt okunmaz, sayfa taranmaz. Ayarlar'dan geri alınabilir; süren indirme durur. |
| Liste | Avukat listesi sayfa sayfa tutulur, ekler ve bağlı dosyalar korunur. Açılmamış sayfa varsa panelde, ZIP adında ve raporda uyarılır. |
| İndirme | İstekler sıralı ve en az 3 saniye arayla (eskiden 0,4), aynı portalda tek sekmeden. Engel, oturum kapanması ve art arda hatada durur. |
| Yarım kalan iş | Durdur düğmesi var. İnenler kaydedilir, eksikler özgün numaralarıyla ayrı ZIP'te tamamlanır. |
| Dosyalar | Tür içerikten tanınır. HTML yanıtlar `.html.txt`, çalışabilir türler `.bin` olarak kaydedilir ve UYAP sayfası olabilecekler raporda belirtilir. |
| Arayüz | Shadow DOM, arama, üç durumlu "Tümünü seç", ilerleme ve süre, klavye ve ekran okuyucu desteği, 320 piksel genişlik. |
| Güvenlik | `host_permissions` ve `web_accessible_resources` kaldırıldı. Kimlikler yalnız açık portala gönderilir. Onay ve indirme gerçek tıklama ister. |
| Ayarlar | `storage.sync` yerine `storage.local`; eski ayarlar bir kez taşınır. |
| Depo | Birim ve Chrome testleri, GitHub iş akışı, kişisel veri taraması, yinelenebilir paketleme. |

## 2. Eski maddelerin durumu

- **Çözüldü:** K3, K4, K6, K7, K8, K10, K11, K12, K14, K16, K17, K18, K19, K20, K21, K22, K26, K29, K30.
- **Kısmen:** K5 (dosya kimliği hiç gelmeyen yanıtlar karışabilir), K9 (yalnız bilinen UYAP penceresi ayrılıyor), K15 (tanınmayan HTML kaydedilip işaretleniyor), K23 (ZIP başına yaklaşık 1 GB sınırı var, ZIP64 yok), K24 (JSON görünen iptal edilmiş akışlar hâlâ sonuna kadar okunuyor).
- **Bırakıldı:** K13 (yalnız dosya adını taşıyan yanıt), K25, K27, K28.
- **Proje sahibinde:** K1 (eski 1.0.3 paketini dağıtmayın), K2 (mağazadaki eski görselleri değiştirin).

## 3. Sizin kararınızı bekleyenler

1. **UYAP kullanım koşulları.** Basın haberlerine göre avukat portalı sözleşmesi, otomatik veya yoğun kullanımda erişimin kısıtlanmasına izin veriyor. Yayımlamadan önce bir hukukçuya danışın. 3 saniyelik ara bir tahmindir, güvenli olduğunun kanıtı değildir.
2. **Mağaza veri beyanı.** Evraklar kimlik, sağlık ve mali bilgi içerebilir. Bu türlerin işaretlenip işaretlenmeyeceği sizin kararınızdır (`store/WEBSTORE.md`).
3. **Dört portal.** Eklenti artık yalnız `avukat`, `avukatbeta`, `bilirkisi` ve `vatandas` adreslerinde çalışır. Sonradan adres eklemek, kullanıcılardan yeniden izin istenmesine yol açabilir.

## 4. Bilinen riskler

- Avukat portalında evrak listesi açıkken başka biçimde yanıt veren bir dosya türü açılırsa eski liste ekranda kalır. Panelde dosya adı yazar; sayfayı yenilemek düzeltir.
- Dosya kimliği her istekte değişiyorsa ikinci sayfa yeni dosya sanılır ve ilk sayfa listeden düşer. Bu durumda "liste eksik" uyarısı çıkar.
- Sayfa göstergesi tanınmayan bir evrak ağacında açılmamış sayfalar için uyarı çıkmaz.
- Dosya adı bulunamazsa ZIP adı "UYAP Dosya …" olur; başka bir dosyanın adı tahminen kullanılmaz.

## 5. Yayından önce gerçek UYAP'ta denenecekler

1. Her portalda bir dosya açın. Sayaç, evrak adları ve ZIP adı doğru mu?
2. Çok sayfalı bir dosyada sayfaları tek tek açın. Sayaç artıyor, uyarı son sayfada kayboluyor mu?
3. Listeyi yenileyin. Evraklar yineleniyor mu?
4. Aynı sekmede ikinci dosyayı açın. Liste ve ZIP adı ona geçiyor mu?
5. Bağlı dosyası, ekleri ve makbuzu olan bir dosya indirin. Hepsi açılıyor mu?
6. Bir Danıştay ya da Yargıtay dosyası, ardından normal bir mahkeme dosyası indirin.
7. İndirmeyi durdurup eksikleri tamamlayın. İkinci ZIP kalanları içeriyor mu?
8. Bir UYAP penceresi açıkken panelde arama kutusuna yazın.
