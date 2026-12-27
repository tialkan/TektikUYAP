# TektikUYAP

**Avukat, Bilirkişi ve Vatandaş UYAP** portallarında açtığınız dosyanın **seçtiğiniz evraklarını tek bir ZIP dosyası olarak** bilgisayarınıza indiren açık kaynaklı Chrome eklentisi. Resmî UYAP uygulaması değildir.

## Özellikler
- Avukat (beta dahil), Bilirkişi ve Vatandaş portallarında çalışır.
- Dosyayı açıp evrak listesini görüntülediğinizde evraklar otomatik bulunur; arayabilir, tek tek veya topluca seçebilirsiniz.
- Liste birden fazla sayfaysa ve bazılarını açmadıysanız uyarır; bu durum ZIP'in adında da yazar.
- Evraklar sırayla, en az 3 saniye arayla iner (100 evrak yaklaşık 5 dakika). UYAP erişimi sınırlarsa veya oturum kapanırsa hemen durur.
- İndirmeyi durdurabilirsiniz. İnen evraklar kaydedilir, eksik kalanları aynı numaralarla ayrı bir ZIP'te tamamlayabilirsiniz.
- Dosyalar sıra numarası, evrak türü ve tarihle adlandırılır; PDF, UDF, Office, TIFF, JPG, PNG türleri içerikten tanınır.
- Eksik veya kontrol edilmesi gereken evrak varsa ZIP'e `_RAPOR.txt` eklenir. Hiçbir evrak inmezse ZIP oluşturulmaz.
- **Gizlilik:** Geliştiriciye hiçbir veri gönderilmez. Eklenti UYAP sayfasını tarayıcınızda okur ve evrakları kendi oturumunuzla indirir. Siz onaylamadan sayfalar okunmaz; ayarlar yalnızca cihazınızda saklanır. Bağımlılık yoktur; tüm kod bu depodadır. Verilerin kullanımı Chrome Web Mağazası Kullanıcı Verileri Politikası'nın Sınırlı Kullanım (Limited Use) koşullarına uygundur; ayrıntılar [Gizlilik Politikası](PRIVACY.md)'nda.

## Kurulum (geliştirici modu)
Chrome 111 veya üstü gerekir.

1. Bu depoyu indirin: **Code → Download ZIP** ya da `git clone https://github.com/tialkan/TektikUYAP.git` (ZIP indirdiyseniz arşivi açın)
2. Chrome'da `chrome://extensions` adresini açın, sağ üstten **Geliştirici modu**nu açın.
3. **Paketlenmemiş öğe yükle** deyip depo klasörünü seçin.

## Kullanım
1. Avukat / Bilirkişi / Vatandaş UYAP'a giriş yapın.
2. İlk kullanımda köşedeki kırmızı **⬇ TektikUYAP** düğmesini açıp bilgilendirmeyi onaylayın.
3. İlgili mahkeme dosyasını açın ve evrak listesini (evrak ağacını) görüntüleyin.
4. **⬇** düğmesini açın, evrakları seçin ve **ZIP olarak indir**'e basın.

## Nasıl çalışır?
- `src/hook.js` UYAP sayfasının kendi AJAX yanıtlarını dinler; `src/tampon.js` onay yoksa bunu kapalı tutar. `src/toplayici.js` yanıtlardan ve sayfadaki evrak ağacından listeyi kurar.
- `src/motor.js` seçilen evrakları ayarlardaki adresle (varsayılan: `/download_document_brd.uyap?evrakId={evrakId}&dosyaId={dosyaId}&yargiTuru={yargiTuru}`; Danıştay ve Yargıtay evraklarında ilgili servis) kendi oturumunuzla sırayla ister; `src/yanit.js` gelenin gerçekten evrak olup olmadığını denetler, `src/zip.js` ZIP'i oluşturur.
- Arayüz `src/content.js` ve `src/stil.js` içindedir.

## Sorun giderme
UYAP indirme adresleri zaman zaman değişebilir. Evraklar indirilemiyorsa:
1. Portalda bir evrakı normal yoldan indirin, Geliştirici Araçları (F12) → **Ağ** sekmesinde indirme isteğinin adresine bakın.
2. Eklenti **Ayarlar** sayfasında, **Gelişmiş** bölümündeki ilgili portalın şablonunu bu adrese göre güncelleyin (gerçek kimliklerin yerine `{evrakId}`, `{dosyaId}` ve `{yargiTuru}` yer tutucularını koyarak).
3. Çalışan şablonu bir *issue* veya *pull request* ile paylaşın. Paylaşmadan önce gerçek evrak ve dosya kimliklerini yer tutucularla değiştirin; dosya numarası, evrak veya ekran görüntüsü eklemeyin.

## Katkı
Pull request'ler memnuniyetle karşılanır. Özellikle portal güncellemelerine uyum için katkılarınızı bekliyoruz.

## Geliştirme
Bağımlılık yoktur; Node 24 ve Chrome yeterlidir. Testler gerçek UYAP'a bağlanmaz, yerel sahte bir sunucu kullanır.

```bash
node --test "tests/birim/*.test.mjs"
node --test "tests/e2e/*.test.mjs"
node scripts/kisisel-veri.mjs
node scripts/paketle.mjs
```

Örneklerde ve testlerde gerçek dosya bilgisi kullanmayın; `kisisel-veri.mjs` bunu denetler.

## Kullanmadan önce
- **Yetki:** Yalnızca erişmeye ve örnek almaya yetkili olduğunuz dosyalarda kullanın. Bir evrakın ekranda görünmesi, örneğini alabileceğiniz anlamına gelmeyebilir; örneğin avukatların örnek alabilmesi için kural olarak vekâletname gerekir.
- **UYAP kuralları:** UYAP, otomatik veya yoğun işlem yapan hesapların erişimini kısıtlayabilir. Bu eklenti evrakları art arda otomatik olarak ister; kurallara uygun sayılacağının güvencesi yoktur. Portalın güncel sözleşmesini ve duyurularını okuyun. Yalnızca ihtiyacınız olan evrakları seçin. Uyarı alırsanız kullanmayı bırakın.
- **Gizlilik ve sır saklama:** Evraklar başkalarının kişisel verilerini, sağlık ve ceza mahkûmiyeti bilgilerini içerebilir. Avukatların sır saklama yükümlülüğü (Avukatlık Kanunu m. 36) ve KVKK'dan doğan yükümlülükler indirilen kopyalar için de geçerli olabilir.
- **Ortak bilgisayar:** Adliye, baro odası, kütüphane veya internet kafe gibi yerlerdeki bilgisayarlarda kullanmayın. ZIP şifresiz olarak İndirilenler klasörüne kaydedilir; adı dosya numarasını ve mahkemeyi gösterebilir.
- **Saklama:** ZIP'i şifreli bir diskte tutun, işiniz bitince silin ve çöp kutusunu boşaltın. İndirilenler klasörünüzün bir bulut hizmetiyle eşitlenip eşitlenmediğini kontrol edin.

## Yasal uyarı
TektikUYAP bağımsız bir açık kaynak projesidir. UYAP veya T.C. Adalet Bakanlığı tarafından hazırlanmamış, onaylanmamış veya desteklenmemiştir. "UYAP" adı yalnızca eklentinin hangi sistemle çalıştığını belirtmek için kullanılır. Eklenti yetki vermez ve giriş adımını atlamaz; evrakları yalnızca sizin açık oturumunuzla ister, hangi evrakın verileceğine UYAP karar verir. Yazılım [MIT Lisansı](LICENSE) kapsamında, garanti verilmeksizin sunulur. Bu metin hukuki danışmanlık değildir.

## Lisans
[MIT](LICENSE) · [Gizlilik Politikası](PRIVACY.md)
